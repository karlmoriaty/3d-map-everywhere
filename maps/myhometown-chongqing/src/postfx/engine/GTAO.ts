// @ts-nocheck
import * as THREE from 'three';
import { FullscreenQuad, rawPass } from './fullscreen';

// Ground-truth ambient occlusion adapted from Photon Shaders
// (https://github.com/djefrey/photon, shaders/include/lighting/ao/gtao.glsl,
// Copyright © 2021-2025 Benjamin Stott "SixthSurge"; licence in
// src/ultra/PHOTON_LICENSE.txt — a non-MIT licence, see THIRD_PARTY_NOTICES.md).
// Depth-only variant for the Atlantis pipeline: there is no G-buffer, so the view
// normal is rebuilt from the depth derivatives, the horizon search runs at half
// resolution (2 slices x 3 steps, IGN-dithered) and PostFX multiplies the result
// into the HDR frame before bloom/glow.

const FRAG = /* glsl */`
precision highp float;
precision highp int;
uniform highp sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uInvProj;
uniform vec2 uFullSize;
uniform float uRadius;
uniform float uStrength;
uniform float uFrame;
in vec2 vUv;
out vec4 outColor;

const int SLICES = 2;
const int STEPS = 3;
const float PI = 3.14159265359;

vec3 viewPos(vec2 uv, float depth) {
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}
vec2 project(vec3 p) {
  vec4 c = uProj * vec4(p, 1.0);
  return c.xy / c.w * 0.5 + 0.5;
}
float depthAt(vec2 uv) {
  ivec2 t = ivec2(clamp(uv, 0.0, 1.0) * uFullSize);
  return texelFetch(tDepth, min(t, ivec2(uFullSize) - 1), 0).x;
}
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float maximumHorizon(vec3 viewSliceDir, vec3 viewerDir, vec2 screenPos, vec3 viewP, float radius, float dither, vec2 texel) {
  float stepSize = radius / float(STEPS);
  vec2 rayStep = project(viewP + viewSliceDir * stepSize) - screenPos;
  vec2 rayPos = screenPos + rayStep * (dither + min(texel.x, texel.y) / max(length(rayStep), 1e-6));
  float maxCos = -1.0;
  for (int i = 0; i < STEPS; i++) {
    vec2 uv = clamp(rayPos, 0.001, 0.999);
    float d = depthAt(uv);
    if (d < 0.999999) {
      vec3 offset = viewPos(uv, d) - viewP;
      float len2 = dot(offset, offset);
      float invLen = inversesqrt(max(len2, 1e-8));
      float dist = len2 * invLen;
      float falloff = smoothstep(radius * 0.72, radius, dist);
      float cosT = dot(viewerDir, offset) * invLen;
      cosT = mix(cosT, -1.0, falloff);
      maxCos = max(maxCos, cosT);
    }
    rayPos += rayStep;
  }
  return acos(clamp(maxCos, -1.0, 1.0));
}

float integrateArc(vec2 h, float n, float cosN) {
  vec2 tmp = cosN + 2.0 * h * sin(n) - cos(2.0 * h - n);
  return 0.25 * (tmp.x + tmp.y);
}

void main() {
  float d = depthAt(vUv);
  if (d >= 0.999999) { outColor = vec4(1.0); return; }

  vec3 P = viewPos(vUv, d);
  vec3 viewerDir = normalize(-P);
  vec3 N = cross(dFdx(P), dFdy(P));
  float nl = length(N);
  N = nl > 1e-9 ? N / nl : viewerDir;
  if (dot(N, viewerDir) < 0.0) N = -N;

  float radius = uRadius * clamp(length(P) * 0.05, 1.0, 4.0);
  vec2 texel = 1.0 / uFullSize;
  float noise = ign(gl_FragCoord.xy + uFrame);
  float jitter = ign(gl_FragCoord.yx * 1.37 + uFrame * 1.7);

  vec3 viewerRight = normalize(cross(vec3(0.0, 1.0, 0.0), viewerDir));
  vec3 viewerUp = cross(viewerDir, viewerRight);
  mat3 localToView = mat3(viewerRight, viewerUp, viewerDir);

  float ao = 0.0;
  for (int i = 0; i < SLICES; i++) {
    float sliceAngle = (float(i) + noise) * (PI / float(SLICES));
    vec3 sliceDir = vec3(cos(sliceAngle), sin(sliceAngle), 0.0);
    vec3 viewSliceDir = localToView * sliceDir;
    vec3 orthoDir = sliceDir - dot(sliceDir, viewerDir) * viewerDir;
    vec3 axis = cross(sliceDir, viewerDir);
    vec3 projN = N - axis * dot(N, axis);
    float len2 = dot(projN, projN);
    float invLen = inversesqrt(max(len2, 1e-8));
    float sgnGamma = sign(dot(orthoDir, projN));
    float cosGamma = clamp(dot(projN, viewerDir) * invLen, 0.0, 1.0);
    float gamma = sgnGamma * acos(cosGamma);

    vec2 h;
    h.x = maximumHorizon(-viewSliceDir, viewerDir, vUv, P, radius, jitter, texel);
    h.y = maximumHorizon(viewSliceDir, viewerDir, vUv, P, radius, jitter, texel);
    h = gamma + clamp(vec2(-1.0, 1.0) * h - gamma, -PI * 0.5, PI * 0.5);
    ao += integrateArc(h, gamma, cosGamma) * sqrt(len2);
  }
  ao /= float(SLICES);
  const float albedo = 0.2;
  ao /= albedo * ao + (1.0 - albedo);
  ao = pow(clamp(ao, 0.0, 1.0), uStrength);
  outColor = vec4(ao, ao, ao, 1.0);
}`;

export class GTAO {
  constructor(renderer) {
    this.renderer = renderer;
    this.params = { radius: 1.2, strength: 1.2 };
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, generateMipmaps: false,
    });
    this.material = rawPass(FRAG, {
      tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() },
      uFullSize: { value: new THREE.Vector2(1, 1) }, uRadius: { value: 1.2 }, uStrength: { value: 1.2 }, uFrame: { value: 0 },
    });
    this.quad = new FullscreenQuad(this.material);
    this.frame = 0;
  }

  setSize(width, height) {
    this.target.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
  }

  render(renderer, camera, depthTexture, size) {
    const u = this.material.uniforms;
    u.tDepth.value = depthTexture;
    u.uProj.value.copy(camera.projectionMatrix);
    u.uInvProj.value.copy(camera.projectionMatrixInverse);
    u.uFullSize.value.set(size.x, size.y);
    u.uRadius.value = this.params.radius;
    u.uStrength.value = this.params.strength;
    u.uFrame.value = (this.frame = (this.frame + 1) % 64);
    this.quad.render(renderer, this.target);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
  }
}
