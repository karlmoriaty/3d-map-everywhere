import * as THREE from 'three';
import { PostFX } from './engine/PostFX.js';
import { GTAO } from './engine/GTAO.js';
import { DOF } from './engine/DOF.js';
import { SkySystem } from './scene/sky.js';

// Realistic render path for the alley district:
//   scene -> HDR MSAA target -> GTAO (Photon) -> DOF (Orion) -> PostFX (AgX + bloom + auto exposure)
// with a baked Hillaire sky cube driving background, fog colour and image-based lighting.

export class RealismPipeline {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;

    const sky = this.sky = new SkySystem(renderer);
    scene.add(sky.background);
    scene.background = null;
    scene.environment = sky.cube;
    scene.environmentIntensity = 0.55;

    const post = this.post = new PostFX(renderer);
    Object.assign(post.params, {
      autoExposure: false,
      exposure: 1.0,
      bloomStrength: 0.07,
      bloomThreshold: 1.25,
      bloomClamp: 24,
      contrast: 1.18,
      saturation: 1.06,
    });

    const ao = this.ao = new GTAO(renderer);
    ao.params.radius = 1.6;
    ao.params.strength = 1.35;

    const dof = this.dof = new DOF(renderer);
    dof.params.strength = 0.55;
    dof.params.radius = 2.0;

    this.black = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    this.black.needsUpdate = true;
    this.size = new THREE.Vector2();
    this.samples = 4;
    this.hdrRT = null;
    this.night = false;
    this.setSize();
    this.setNight(false);
  }

  setNight(night) {
    this.night = night;
    const sky = this.sky;
    if (!night) {
      // Warm late-afternoon sun: lower elevation gives longer, readable shadows
      // and a golden cast on the lime-washed walls instead of flat noon light.
      Object.assign(sky.params, { elevation: 40, azimuth: 302, turbidity: 2.0, rayleigh: 1.2, cloudCoverage: 0.35, sunIntensity: 9 });
      sky.stars = 0;
      sky.moonColor.set(0, 0, 0);
      Object.assign(this.post.params, { autoExposure: false, exposure: 1.0, bloomStrength: 0.06, bloomThreshold: 1.3, contrast: 1.2, saturation: 1.07 });
      this.scene.environmentIntensity = 0.52;
      this.scene.fog.color.set('#c6d2d4');
      this.scene.fog.density = 0.00011;
    } else {
      Object.assign(sky.params, { elevation: -7, azimuth: 120, turbidity: 2.2, rayleigh: 1.0, cloudCoverage: 0.28, sunIntensity: 3.4 });
      sky.stars = 1;
      sky.moonColor.set(0.62, 0.74, 0.95);
      // Night exposure is distance-compensated in render(): the far overview sees the district as a
      // small bright-lit model, close street views keep the dark moonlit mood.
      Object.assign(this.post.params, {
        autoExposure: false, exposure: 1.7, bloomStrength: 0.4, bloomThreshold: 0.72,
      });
      this.scene.environmentIntensity = 1.0;
      this.scene.fog.color.set('#1a2e46');
      this.scene.fog.density = 0.00014;
    }
    sky.update();
  }

  setSamples(samples) {
    if (this.samples === samples) return;
    this.samples = samples;
    this.hdrRT?.dispose();
    this.hdrRT = null;
  }

  setSize() {
    const r = this.renderer;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    if (this.hdrRT && this.hdrRT.width === size.x && this.hdrRT.height === size.y) return;
    this.size.copy(size);
    this.hdrRT?.dispose();
    this.hdrRT = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: this.samples,
      generateMipmaps: false,
      depthTexture: new THREE.DepthTexture(size.x, size.y, THREE.FloatType),
    });
    this.post.setSize(size.x, size.y);
    this.ao.setSize(size.x, size.y);
    this.dof.setSize(size.x, size.y);
  }

  render(scene, camera, dt) {
    const r = this.renderer;
    this.setSize();
    if (this.night) {
      const dist = this.viewDistance ?? camera.position.length();
      const t = Math.min(1, Math.max(0, (dist - 400) / 1700));
      this.post.params.exposure = 1.7 + Math.pow(t, 1.3) * 9.5;
    }
    r.setRenderTarget(this.hdrRT);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, false);
    r.render(scene, camera);

    const u = this.post.matComp.uniforms;
    u.tGlow.value = this.black;
    u.tGlowWide.value = this.black;
    u.uGlow.value = 0;
    u.uGlowWide.value = 0;

    if (this.ao.params.strength > 0.001) {
      this.ao.render(r, camera, this.hdrRT.depthTexture, this.size);
      u.tAo.value = this.ao.target.texture;
      u.uAo.value = 1;
    } else u.uAo.value = 0;

    let frame = this.hdrRT.texture;
    if (this.dof.params.strength > 0.001) {
      frame = this.dof.render(r, camera, frame, this.hdrRT.depthTexture, this.size);
    }
    this.post.render(frame, dt, null);
  }
}
