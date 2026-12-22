// Ocean renderer for the sunken city: a trimmed port of Ultra-Water
// (https://github.com/IanCadle/Ultra-Water, MIT, Copyright (c) 2026 Humpalumps;
// see src/ultra/LICENSE and THIRD_PARTY_NOTICES.md) driven by the `ultraWater` config.
import * as THREE from 'three';
import { OceanSim, defaultOceanParams } from './ultra/water/OceanSim.js';
import { OceanSurface } from './ultra/water/OceanSurface.js';
import { bakeShoreMap } from './ultra/water/shoreMap.js';
import { bakeWaterTextures } from './ultra/water/bakeTextures.js';
import { WaveCaustics } from './ultra/water/Caustics.js';
import { UnderwaterPass } from './ultra/water/UnderwaterPass.js';
import { MarineSnow } from './ultra/water/MarineSnow.js';
import { SkySystem } from './ultra/scene/sky.js';
import { FloaterShadow } from './ultra/scene/floaterShadow.js';
import { PlanarReflection } from './ultra/engine/PlanarReflection.js';
import { PostFX } from './ultra/engine/PostFX.js';
import { GTAO } from './ultra/engine/GTAO.js';
import { DOF } from './ultra/engine/DOF.js';
import { ultraWater as config, grading } from './config/stage5.json';

const { seaLevel } = config;
// Bathymetry relative to the water surface. Atlantis is a deep, mostly flat basin;
// no coastline means no shore breakers, which is correct for this scene.
const atlantisHeight = (x: number, z: number) =>
  -seaLevel + 2.6 * Math.sin(x * 0.0062) * Math.cos(z * 0.0051) + 1.4 * Math.sin((x + z) * 0.0027);

const gradeVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// Abyssal town grade: the same tonemapped-domain look the undersea renderer applied
// (desaturate, contrast about 0.16, amber/teal/copper accents, abyss shading, cold
// tint, vignette), now applied after the Ultra-Water tonemap.
const gradeFragment = `
  varying vec2 vUv;
  uniform sampler2D tFrame;
  uniform float saturation;
  uniform float contrast;
  vec3 toLinear(vec3 c) {
    return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045))));
  }
  vec3 toSRGB(vec3 c) {
    return mix(pow(max(c, 0.), vec3(1. / 2.4)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
  }
  void main() {
    vec3 c = toLinear(texture2D(tFrame, vUv).rgb);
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
    gl_FragColor = vec4(clamp(toSRGB(clamp(c, 0., 1.)), 0., 1.), 1.);
  }
`;

export class UltraWater {
  [key: string]: any;

  constructor(renderer, scene, camera, bloom, sun, roamingSun) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.bloom = bloom;
    this.elapsed = 0;
    this.reflectionEnabled = true;

    renderer.capabilities.maxTextures = renderer.getContext().getParameter(
      (globalThis as any).WebGL2RenderingContext.MAX_COMBINED_TEXTURE_IMAGE_UNITS,
    );
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const sky = this.sky = new SkySystem(renderer);
    Object.assign(sky.params, {
      elevation: config.skyElevation,
      azimuth: config.skyAzimuth,
      sunIntensity: config.sunIntensity,
      cloudCoverage: config.cloudCoverage,
      turbidity: config.turbidity,
    });
    sky.update();
    scene.add(sky.background);
    scene.background = null;
    scene.environment = sky.cube;
    scene.environmentIntensity = 0.10;
    const panoramaScreen = scene.getObjectByName('OCEAN_PANORAMA');
    if (panoramaScreen) panoramaScreen.visible = false;

    const sunTint = new THREE.Color(config.sunTint);
    sunTint.multiplyScalar(1 / Math.max(sunTint.r, sunTint.g, sunTint.b, 1e-4));
    const alignSun = (light, share = 1) => {
      light.position.copy(sky.sunDir).multiplyScalar(240);
      light.target.position.set(0, 0, 0);
      light.color.setRGB(sky.sunColor.x, sky.sunColor.y, sky.sunColor.z)
        .multiplyScalar(1 / Math.max(sky.sunColor.x, 1e-4)).multiply(sunTint);
      light.intensity = Math.PI * Math.max(sky.sunColor.x, 1e-4) * share;
    };
    alignSun(sun);
    alignSun(roamingSun, 0.21);

    const shore = bakeShoreMap(atlantisHeight, 900, 512, () => -Infinity);
    const textures = bakeWaterTextures(renderer);
    const params = defaultOceanParams();
    params.waveScale = config.waveScale;
    params.swellScale = config.swellScale;
    params.timeScale = config.timeScale;
    params.choppiness = 0.62;
    const ocean = this.ocean = new OceanSim(renderer, params);
    const caustics = this.caustics = new WaveCaustics(renderer, ocean);
    const floatShadow = this.floatShadow = new FloaterShadow();
    floatShadow.clear(renderer);
    const surface = this.surface = new OceanSurface(ocean, shore, sky, floatShadow.uniforms);
    surface.uniforms.uSeaLevel.value = seaLevel;
    surface.uniforms.uFoamTex.value = textures.foam;
    surface.uniforms.uAbsorption.value.set(...config.absorption);
    surface.uniforms.uScatterColor.value.setRGB(...config.scatterColor);
    surface.uniforms.uFoamTint.value.setRGB(0.09, 0.17, 0.21);
    surface.uniforms.uSSS.value.set(0.7, 0.03, 0.04, 0);
    surface.uniforms.uShoreWave.value.set(0, 30, 1, 1);
    surface.uniforms.uOptics.value.set(0.055, 0.045, 0.035, 1 / 12000);
    surface.uniforms.uGlint.value = 0.32;
    surface.uniforms.uShadowMatrix.value = sun.shadow.matrix;
    surface.uniforms.uShadowBias.value = 0.05 / (sun.shadow.camera.far - sun.shadow.camera.near);

    const underwater = this.underwater = new UnderwaterPass(surface, camera, caustics.uniforms);
    Object.assign(underwater.params, {
      scattering: config.scattering,
      shafts: config.shafts,
      shaftRange: config.shaftRange,
      meniscus: 0.35,
    });
    const snow = this.snow = new MarineSnow(surface, 2600);

    const reflection = this.reflection = new PlanarReflection(1);
    reflection.planeY = seaLevel;
    surface.uniforms.uReflMatrix.value = reflection.textureMatrix;
    const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    empty.needsUpdate = true;
    this.emptyReflection = empty;
    surface.uniforms.uReflection.value = empty;

    const waterScene = this.waterScene = new THREE.Scene();
    waterScene.add(surface.mesh, snow.mesh);

    const post = this.post = new PostFX(renderer);
    Object.assign(post.params, {
      autoExposure: config.autoExposure,
      keyValue: config.keyValue,
      minExposure: 0.03,
      maxExposure: 6,
      bloomStrength: config.bloomStrength,
      bloomThreshold: config.bloomThreshold,
      bloomClamp: 32,
      contrast: config.contrast,
      saturation: config.saturation,
      exposure: config.exposure,
    });

    const ao = this.ao = new GTAO(renderer);
    ao.params.radius = config.aoRadius;
    ao.params.strength = config.aoStrength;

    const dof = this.dof = new DOF(renderer);
    dof.params.strength = config.dofStrength;
    dof.params.radius = config.dofRadius;

    this.grade = new THREE.ShaderMaterial({
      vertexShader: gradeVertex,
      fragmentShader: gradeFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tFrame: { value: null },
        saturation: { value: grading.saturation },
        contrast: { value: grading.contrast },
      },
    });
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.gradeMesh = new THREE.Mesh(triangle, this.grade);
    this.gradeMesh.frustumCulled = false;
    this.gradeCamera = new THREE.Camera();

    this.hdrRT = null;
    this.gradeRT = null;
    this.size = new THREE.Vector2(1, 1);
  }

  setSize() {
    const renderer = this.renderer;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.size.copy(size);
    this.hdrRT?.dispose();
    // Keep 4x MSAA on small targets; big ones drop to 2x so the resolve stays cheap on integrated GPUs.
    const samples = size.x * size.y > 2.2e6 ? 2 : 4;
    this.hdrRT = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples,
      generateMipmaps: false,
      depthTexture: new THREE.DepthTexture(size.x, size.y, THREE.FloatType),
    });
    this.surface.uniforms.uSceneColor.value = this.hdrRT.texture;
    this.surface.uniforms.uSceneDepth.value = this.hdrRT.depthTexture;
    this.surface.uniforms.uResolution.value.copy(size);
    this.reflection.setSize(size.x, size.y);
    this.post.setSize(size.x, size.y);
    this.underwater.setSize(size.x, size.y);
    this.ao.setSize(size.x, size.y);
    this.dof.setSize(size.x, size.y);
    this.gradeRT?.dispose();
    this.gradeRT = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      generateMipmaps: false,
    });
  }

  render(scene, camera, dt, time, sun) {
    if (!this.hdrRT || this.hdrRT.width !== this.size.x || this.hdrRT.height !== this.size.y) this.setSize();
    const renderer = this.renderer;
    const surface = this.surface;
    this.elapsed += dt;
    this.underwater.uniforms.uInvProj.value = camera.projectionMatrixInverse;
    this.underwater.uniforms.uCamWorld.value = camera.matrixWorld;
    this.ocean.update(dt);
    this.caustics.update(this.sky.sunDir);
    surface.update(camera, this.elapsed % 3600);
    surface.uniforms.uShadowMap.value = sun.shadow.map?.depthTexture ?? null;

    const depth = seaLevel - camera.position.y;
    const submerged = depth > 0.3;
    const nearSurface = depth > -1.2;
    surface.uniforms.uCamSide.value = camera.position.y > seaLevel + 0.5 ? -1 : camera.position.y < seaLevel - 0.5 ? 1 : 0;
    this.snow.update(camera, this.hdrRT.height, nearSurface);

    if (this.reflectionEnabled && !submerged) {
      this.reflection.render(renderer, scene, camera);
      surface.uniforms.uReflection.value = this.reflection.target.texture;
    } else surface.uniforms.uReflection.value = this.emptyReflection;

    this.bloom.panorama?.prepare(camera, this.hdrRT.width, this.hdrRT.height);
    renderer.setRenderTarget(this.hdrRT);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    this.bloom.setExternalDepth(this.hdrRT.depthTexture, this.hdrRT.width, this.hdrRT.height);
    this.bloom.renderGlow(camera);

    renderer.setRenderTarget(this.hdrRT);
    this.hdrRT.resolveDepthBuffer = nearSurface;
    renderer.render(this.waterScene, camera);
    this.hdrRT.resolveDepthBuffer = true;

    let frame = this.hdrRT.texture;
    if (nearSurface) frame = this.underwater.render(renderer, this.hdrRT, submerged);

    const u = this.post.matComp.uniforms;
    u.tGlow.value = this.bloom.halo.texture;
    u.tGlowWide.value = this.bloom.wide.texture;
    u.uGlow.value = 0.16;
    u.uGlowWide.value = 0.19;
    if (this.ao.params.strength > 0.001) {
      this.ao.render(renderer, camera, this.hdrRT.depthTexture, this.size);
      u.tAo.value = this.ao.target.texture;
      u.uAo.value = 1;
    } else u.uAo.value = 0;
    if (this.dof.params.strength > 0.001) {
      frame = this.dof.render(renderer, camera, frame, this.hdrRT.depthTexture, this.size);
    }
    this.post.render(frame, dt, this.gradeRT);
    this.grade.uniforms.tFrame.value = this.gradeRT.texture;
    renderer.setRenderTarget(null);
    renderer.render(this.gradeMesh, this.gradeCamera);
    void time;
  }
}
