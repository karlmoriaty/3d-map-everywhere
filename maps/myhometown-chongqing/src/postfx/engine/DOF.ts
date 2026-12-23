// @ts-nocheck
import * as THREE from 'three';
import { FullscreenQuad, rawPass } from './fullscreen';

// Depth of field adapted from Orion Shaders (https://github.com/Oreek/Orion,
// final.fsh getDoF: depth-difference circle of confusion + 16-tap golden-angle
// disc, luminance-weighted; MIT, Copyright (c) 2026 Orion Shaders, licence in
// src/ultra/ORION_LICENSE.txt). Half-res blur pass + full-res compose pass; the
// focus distance is the median view depth around the frame centre, like Orion's
// hand focus but automatic.

const TAPS = 16;

const COMMON = /* glsl */`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform highp sampler2D tDepth;
uniform mat4 uInvProj;
uniform vec2 uFullSize;
uniform float uStrength;
uniform float uDead;

float depthAt(vec2 uv) {
  ivec2 t = ivec2(clamp(uv, 0.0, 1.0) * uFullSize);
  return texelFetch(tDepth, min(t, ivec2(uFullSize) - 1), 0).x;
}

float linearDepth(vec2 uv) {
  float d = depthAt(uv);
  if (d >= 0.999999) return 150.0;
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return clamp(-v.z / max(v.w, 1e-6), 0.4, 150.0);
}

float focusDistance() {
  float a = linearDepth(vec2(0.5, 0.5));
  float b = linearDepth(vec2(0.525, 0.5));
  float c = linearDepth(vec2(0.475, 0.5));
  float d = linearDepth(vec2(0.5, 0.525));
  float e = linearDepth(vec2(0.5, 0.475));
  // median of five
  float t;
  if (a > b) { t = a; a = b; b = t; }
  if (d > e) { t = d; d = e; e = t; }
  if (c > e) { t = c; c = e; e = t; }
  if (c > d) { t = c; c = d; d = t; }
  if (b > e) { t = b; b = e; e = t; }
  if (a > d) { t = a; a = d; d = t; }
  if (a > c) { t = a; a = c; c = t; }
  if (b > d) { t = b; b = d; d = t; }
  if (b > c) { t = b; b = c; c = t; }
  return c;
}

// Circle of confusion with a dead zone around the focus plane, so whatever is
// near the focal distance stays pixel-sharp and only foreground/background softens.
float cocAt(vec2 uv) {
  float focus = focusDistance();
  float rel = abs(linearDepth(uv) - focus) / max(focus, 0.001);
  return clamp((rel - uDead) * uStrength, 0.0, 1.0);
}
`;

const BLUR = COMMON + /* glsl */`
uniform sampler2D tSrc;
uniform float uRadius;
in vec2 vUv;
out vec4 outColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  float coc = cocAt(vUv);
  vec3 center = texture(tSrc, vUv).rgb;
  if (coc < 0.02) { outColor = vec4(center, 1.0); return; }
  vec2 texel = 1.0 / uFullSize; // full-res texel; this pass runs at half resolution
  float radius = coc * uRadius;
  vec3 sum = center;
  float wsum = 1.0;
  const float GOLDEN = 2.39996323;
  for (int i = 0; i < ${TAPS}; i++) {
    float f = (float(i) + 0.5) / ${TAPS.toFixed(1)};
    float a = float(i) * GOLDEN;
    float r = sqrt(f) * radius;
    vec3 s = texture(tSrc, vUv + vec2(cos(a), sin(a)) * r * texel).rgb;
    float w = 1.0 / (1.0 + luma(s));
    sum += s * w;
    wsum += w;
  }
  outColor = vec4(sum / wsum, 1.0);
}`;

const COMPOSE = COMMON + /* glsl */`
uniform sampler2D tSrc;
uniform sampler2D tBlur;
uniform sampler2D tAo;
uniform float uAoMix;
in vec2 vUv;
out vec4 outColor;

void main() {
  vec3 sharp = texture(tSrc, vUv).rgb;
  vec3 blur = texture(tBlur, vUv).rgb;
  float coc = cocAt(vUv);
  vec3 col = mix(sharp, blur, smoothstep(0.06, 0.70, coc));
  // optional ambient-occlusion multiply (Photon GTAO texture) for composite pipelines
  col *= mix(1.0, texture(tAo, vUv).r, uAoMix);
  outColor = vec4(col, 1.0);
}`;

export class DOF {
  constructor(renderer) {
    this.renderer = renderer;
    this.params = { strength: 1.5, radius: 2.5, dead: 0.28 };
    const rt = (type) => new THREE.WebGLRenderTarget(1, 1, {
      type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
    });
    this.blurTarget = rt(THREE.HalfFloatType);
    this.target = rt(THREE.HalfFloatType);
    const common = () => ({
      tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uFullSize: { value: new THREE.Vector2(1, 1) },
      uStrength: { value: 1.5 }, uDead: { value: 0.28 },
    });
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
    this.blurMat = rawPass(BLUR, { ...common(), tSrc: { value: null }, uRadius: { value: 2.5 } });
    this.composeMat = rawPass(COMPOSE, {
      ...common(), tSrc: { value: null }, tBlur: { value: null },
      tAo: { value: this.white }, uAoMix: { value: 0 },
    });
    this.blurQuad = new FullscreenQuad(this.blurMat);
    this.composeQuad = new FullscreenQuad(this.composeMat);
  }

  setSize(width, height) {
    this.blurTarget.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
    this.target.setSize(Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
  }

  render(renderer, camera, src, depthTexture, size, outTarget = null, aoTex = null, aoMix = 0) {
    const p = this.params;
    for (const mat of [this.blurMat, this.composeMat]) {
      const u = mat.uniforms;
      u.tDepth.value = depthTexture;
      u.uInvProj.value.copy(camera.projectionMatrixInverse);
      u.uFullSize.value.set(size.x, size.y);
      u.uStrength.value = p.strength;
      u.uDead.value = p.dead ?? 0.28;
    }
    this.blurMat.uniforms.tSrc.value = src;
    this.blurMat.uniforms.uRadius.value = p.radius;
    this.blurQuad.render(renderer, this.blurTarget);
    this.composeMat.uniforms.tSrc.value = src;
    this.composeMat.uniforms.tBlur.value = this.blurTarget.texture;
    this.composeMat.uniforms.tAo.value = aoTex ?? this.white;
    this.composeMat.uniforms.uAoMix.value = aoTex ? aoMix : 0;
    this.composeQuad.render(renderer, outTarget ?? this.target);
    return (outTarget ?? this.target).texture;
  }

  dispose() {
    this.blurTarget.dispose();
    this.target.dispose();
    this.white.dispose();
    this.blurMat.dispose();
    this.composeMat.dispose();
  }
}
