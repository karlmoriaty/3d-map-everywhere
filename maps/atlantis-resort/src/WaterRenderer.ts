import { Color, DoubleSide, Mesh, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, HalfFloatType } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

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

// Emissive glow sources (lanterns, windows, runes, jellies) rendered as depth-tested
// masks and blurred into a halo + wide map; UltraWater adds both in its composite.
export class WaterRenderer {
  [key: string]: any;
  constructor(renderer) {
    this.renderer = renderer;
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
    this.blur = new ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: blurFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: { map: { value: null }, stepSize: { value: new Vector2() } },
    });
    this.quad = new FullScreenQuad();
  }

  addSource(source, color, strength, jelly = false) {
    const proxy = new Mesh(source.geometry, new ShaderMaterial({
      side: jelly ? DoubleSide : source.material.side,
      vertexShader: bloomVertex,
      fragmentShader: bloomFragment,
      uniforms: {
        sceneDepth: { value: null },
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
    const maskWidth = Math.max(1, Math.round(realWidth / 3));
    const maskHeight = Math.max(1, Math.round(realHeight / 3));
    this.resolution.set(maskWidth, maskHeight);
    for (const target of [this.glow, this.scratch, this.halo]) target.setSize(maskWidth, maskHeight);
    this.wide.setSize(Math.max(1, maskWidth >> 1), Math.max(1, maskHeight >> 1));
    this.wideWork.setSize(this.wide.width, this.wide.height);
  }

  setExternalDepth(depthTexture, width, height) {
    this.resolution.set(Math.max(1, Math.round(width / 3)), Math.max(1, Math.round(height / 3)));
    this.cameraRange.set(0.025, 800);
    for (const { proxy } of this.sources) {
      proxy.material.uniforms.sceneDepth.value = depthTexture;
      proxy.material.uniforms.cameraRange.value = this.cameraRange;
    }
  }

  renderGlow(camera) {
    const renderer = this.renderer;
    this.cameraRange.set(camera.near, camera.far);
    for (const { source, proxy } of this.sources) {
      proxy.matrix.copy(source.matrixWorld);
      proxy.matrixWorldNeedsUpdate = true;
      let visible = true;
      for (let node = source; node && visible; node = node.parent) visible = node.visible;
      proxy.visible = visible;
    }
    renderer.setRenderTarget(this.glow);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, true, false);
    renderer.render(this.mask, camera);
    this.blurPass(this.glow, this.scratch, 1.28, 0);
    this.blurPass(this.scratch, this.halo, 0, 1.28);
    this.blurPass(this.halo, this.wideWork, 2.5, 0);
    this.blurPass(this.wideWork, this.wide, 0, 1.4);
  }

  blurPass(source, target, x, y) {
    this.blur.uniforms.map.value = source.texture;
    this.blur.uniforms.stepSize.value.set(x / source.width, y / source.height);
    this.renderer.setRenderTarget(target);
    this.quad.material = this.blur;
    this.quad.render(this.renderer);
  }
}
