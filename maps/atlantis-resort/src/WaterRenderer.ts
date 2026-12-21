import {
  Color, DepthTexture, DoubleSide, HalfFloatType, Mesh, Scene, ShaderMaterial, UnsignedIntType,
  Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { grading, underwater } from './config/stage5.json';

const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const bloomVertex = `
  varying vec3 vNormal;
  varying vec3 vEye;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.);
    vEye = -p.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * p;
  }
`;

const bloomFragment = `
  #include <packing>
  uniform sampler2D sceneDepth;
  uniform vec2 resolution;
  uniform vec2 cameraRange;
  uniform vec3 color;
  uniform float jelly;
  varying vec3 vNormal;
  varying vec3 vEye;
  void main() {
    float z = texture2D(sceneDepth, gl_FragCoord.xy / resolution).x;
    float opaqueZ = isOrthographic
      ? orthographicDepthToViewZ(z, cameraRange.x, cameraRange.y)
      : perspectiveDepthToViewZ(z, cameraRange.x, cameraRange.y);
    if (vEye.z > -opaqueZ + 0.115) discard;
    vec3 eye = isOrthographic ? vec3(0., 0., 1.) : normalize(vEye);
    float rim = pow(1. - abs(dot(normalize(vNormal), eye)), 2.2);
    gl_FragColor = vec4(color * mix(1., 0.19 + 0.57 * rim, jelly), 1.);
  }
`;

const blurFragment = `
  varying vec2 vUv;
  uniform sampler2D map;
  uniform vec2 stepSize;
  void main() {
    vec3 c = texture2D(map, vUv).rgb * 0.227027;
    c += (texture2D(map, vUv + stepSize * 1.3846).rgb
        + texture2D(map, vUv - stepSize * 1.3846).rgb) * 0.316216;
    c += (texture2D(map, vUv + stepSize * 3.2308).rgb
        + texture2D(map, vUv - stepSize * 3.2308).rgb) * 0.070270;
    gl_FragColor = vec4(c, 1.);
  }
`;

const outputFragment = `
  #include <packing>
  varying vec2 vUv;
  uniform sampler2D mainMap;
  uniform sampler2D haloMap;
  uniform sampler2D wideMap;
  uniform sampler2D sceneDepth;
  uniform vec2 mainPixel;
  uniform vec2 cameraRange;
  uniform vec3 cameraForward;
  uniform vec3 absorption;
  uniform vec3 scatterColor;
  uniform float extinction;
  uniform float surfaceLight;
  uniform float time;
  uniform float saturation;
  uniform float contrast;
  float visibleLuma(vec3 rgb) {
    float y = max(0., dot(rgb, vec3(0.2126, 0.7152, 0.0722)));
    return sqrt(y / (1. + y));
  }
  vec3 antialiasedColor(vec2 uv) {
    vec3 center = texture2D(mainMap, uv).rgb;
    float a = visibleLuma(texture2D(mainMap, uv + vec2(-1., 1.) * mainPixel).rgb);
    float b = visibleLuma(texture2D(mainMap, uv + mainPixel).rgb);
    float d = visibleLuma(texture2D(mainMap, uv - mainPixel).rgb);
    float e = visibleLuma(texture2D(mainMap, uv + vec2(1., -1.) * mainPixel).rgb);
    float current = visibleLuma(center);
    float lo = min(current, min(min(a, b), min(d, e)));
    float hi = max(current, max(max(a, b), max(d, e)));
    if (hi - lo < max(0.028, hi * 0.12)) return center;
    vec2 heading = vec2(d + e - a - b, a + d - b - e);
    float reduction = max((a + b + d + e) * 0.033, 0.009);
    heading = clamp(heading / (min(abs(heading.x), abs(heading.y)) + reduction), -5., 5.) * mainPixel;
    vec3 inner = 0.5 * (texture2D(mainMap, uv - heading / 6.).rgb + texture2D(mainMap, uv + heading / 6.).rgb);
    vec3 outer = inner * 0.5 + 0.25 * (texture2D(mainMap, uv - heading * 0.5).rgb
      + texture2D(mainMap, uv + heading * 0.5).rgb);
    float sampleY = visibleLuma(outer);
    return sampleY < lo || sampleY > hi ? inner : outer;
  }
  void main() {
    vec3 c = antialiasedColor(vUv);
    c += texture2D(haloMap, vUv).rgb * 0.16;
    c += texture2D(wideMap, vUv).rgb * 0.21;
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    c = gl_FragColor.rgb;
    // Beer-Lambert water column, adapted from the underwater optics in Ultra-Water.
    // Source: https://github.com/IanCadle/Ultra-Water — MIT, Copyright (c) 2026 Humpalumps.
    // Foreground geometry keeps its contrast; the distant scene and panorama fall
    // towards cold in-scatter, with a faint upward Snell-window lift.
    float rawDepth = texture2D(sceneDepth, vUv).x;
    float viewZ = isOrthographic
      ? orthographicDepthToViewZ(rawDepth, cameraRange.x, cameraRange.y)
      : perspectiveDepthToViewZ(rawDepth, cameraRange.x, cameraRange.y);
    float waterDistance = clamp(-viewZ, 0., 900.);
    vec3 transmittance = exp(-absorption * waterDistance * extinction);
    float solid = 1.0 - smoothstep(0.9990, 0.9999, rawDepth);
    float rangeGate = smoothstep(12.0, 96.0, waterDistance);
    float up = smoothstep(0.02, 0.78, cameraForward.y) * smoothstep(0.42, 0.96, vUv.y);
    vec3 inScatter = scatterColor * (0.72 + 0.55 * up);
    vec3 fogAmount = clamp(vec3(1.) - transmittance, 0., 0.92) * mix(0.24, 1.0, solid) * rangeGate;
    c = mix(c, inScatter, fogAmount);
    float ripple = 0.72 + 0.28 * sin(vUv.x * 47. + time * 0.43) * sin(vUv.y * 31. - time * 0.27);
    c += inScatter * up * surfaceLight * ripple * solid;
    float luminance = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(luminance), c, saturation);
    c = mix(vec3(luminance), c, min(1., luminance / max(0.0001, luminance - min(c.r, min(c.g, c.b)))));
    c = mix(vec3(0.16), c, contrast);
    float amber = smoothstep(0.20, 0.87, luminance) * smoothstep(0.025, 0.24, c.r - c.b);
    float teal = (1. - smoothstep(0.04, 0.55, luminance)) * smoothstep(0.04, 0.24, c.b - c.r);
    float copperShade = smoothstep(0.028, 0.16, c.r - c.b) * (1. - smoothstep(.07, .39, luminance));
    c += amber * vec3(0.020, 0.005, -0.016) + teal * vec3(-0.010, 0.010, 0.019)
      + copperShade * vec3(0.016, 0.007, 0.004);
    float abyss = 1. - smoothstep(0.0, 0.44, luminance);
    c *= mix(1.0, 0.66, abyss);
    c += abyss * vec3(-0.010, 0.013, 0.020);
    c = pow(max(c, 0.), vec3(1.05)) * vec3(0.94, 1.0, 1.04);
    float vig = smoothstep(1.06, 0.30, distance(vUv, vec2(0.5)));
    c *= mix(0.60, 1.0, vig);
    gl_FragColor.rgb = clamp(c, 0., 1.);
    #include <colorspace_fragment>
  }
`;

export class WaterRenderer {
  [key: string]: any;
  constructor(renderer) {
    this.renderer = renderer;
    this.base = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      depthTexture: new DepthTexture(1, 1, UnsignedIntType),
    });
    this.glow = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.halo = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.wideWork = this.halo.clone();
    this.wide = this.halo.clone();
    this.scratch = this.halo.clone();
    this.sources = [];
    this.mask = new Scene();
    this.mask.background = new Color(0);
    this.resolution = new Vector2(1, 1);
    this.cameraRange = new Vector2();
    this.cameraForward = new Vector3(0, 0, -1);
    this.blur = new ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: blurFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: { map: { value: null }, stepSize: { value: new Vector2() } },
    });
    this.grade = new ShaderPass(new ShaderMaterial({
      name: 'Undersea and amber town color grading',
      vertexShader: screenVertex,
      fragmentShader: outputFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        mainMap: { value: this.base.texture },
        haloMap: { value: this.halo.texture },
        wideMap: { value: this.wide.texture },
        sceneDepth: { value: this.base.depthTexture },
        mainPixel: { value: new Vector2(1, 1) },
        cameraRange: { value: this.cameraRange },
        cameraForward: { value: this.cameraForward },
        absorption: { value: new Vector3(
          underwater.absorption[0], underwater.absorption[1], underwater.absorption[2],
        ) },
        scatterColor: { value: new Color(underwater.scatterColor) },
        extinction: { value: underwater.extinction },
        surfaceLight: { value: underwater.surfaceLight },
        time: { value: 0 },
        saturation: { value: grading.saturation },
        contrast: { value: grading.contrast },
      },
    }), 'mainMap');
    this.grade.renderToScreen = true;
    this.quad = new FullScreenQuad();
  }

  addSource(source, color, strength, jelly = false) {
    const proxy = new Mesh(source.geometry, new ShaderMaterial({
      side: jelly ? DoubleSide : source.material.side,
      vertexShader: bloomVertex,
      fragmentShader: bloomFragment,
      uniforms: {
        sceneDepth: { value: this.base.depthTexture },
        resolution: { value: this.resolution },
        cameraRange: { value: this.cameraRange },
        color: { value: new Color(color).multiplyScalar(strength) },
        jelly: { value: Number(jelly) },
      },
    }));
    proxy.matrixAutoUpdate = false;
    this.mask.add(proxy);
    this.sources.push({ source, proxy });
  }

  setSize(width, height, scale = 1) {
    this.bufferScale = scale;
    const ratio = this.renderer.getPixelRatio() * scale;
    const realWidth = Math.max(1, Math.floor(width * ratio));
    const realHeight = Math.max(1, Math.floor(height * ratio));
    this.base.setSize(realWidth, realHeight);
    this.grade.uniforms.mainPixel.value.set(1 / realWidth, 1 / realHeight);
    const maskWidth = Math.max(1, Math.round(realWidth / 3));
    const maskHeight = Math.max(1, Math.round(realHeight / 3));
    this.resolution.set(maskWidth, maskHeight);
    for (const target of [this.glow, this.scratch, this.halo]) target.setSize(maskWidth, maskHeight);
    this.wide.setSize(Math.max(1, maskWidth >> 1), Math.max(1, maskHeight >> 1));
    this.wideWork.setSize(this.wide.width, this.wide.height);
  }

  blurPass(source, target, x, y) {
    this.blur.uniforms.map.value = source.texture;
    this.blur.uniforms.stepSize.value.set(x / source.width, y / source.height);
    this.renderer.setRenderTarget(target);
    this.quad.material = this.blur;
    this.quad.render(this.renderer);
  }

  render(scene, camera, time = 0) {
    const renderer = this.renderer;
    renderer.setRenderTarget(this.base);
    if (this.panorama && scene.background?.isTexture) {
      this.panorama.prepare(camera, this.base.width, this.base.height);
      const background = scene.background;
      scene.background = null;
      try {
        renderer.render(scene, camera);
      } finally {
        scene.background = background;
      }
    } else {
      renderer.render(scene, camera);
    }
    this.mainDrawCalls = renderer.info.render.calls;
    this.cameraRange.set(camera.near, camera.far);
    camera.getWorldDirection(this.cameraForward);
    this.grade.uniforms.time.value = time;
    for (const { source, proxy } of this.sources) {
      proxy.matrix.copy(source.matrixWorld);
      proxy.matrixWorldNeedsUpdate = true;
      let visible = true;
      for (let node = source; node && visible; node = node.parent) visible = node.visible;
      proxy.visible = visible;
    }
    renderer.setRenderTarget(this.glow);
    renderer.render(this.mask, camera);
    this.blurPass(this.glow, this.scratch, 1.28, 0);
    this.blurPass(this.scratch, this.halo, 0, 1.28);
    this.blurPass(this.halo, this.wideWork, 2.5, 0);
    this.blurPass(this.wideWork, this.wide, 0, 1.4);
    this.grade.render(renderer, null, this.base);
  }
}
