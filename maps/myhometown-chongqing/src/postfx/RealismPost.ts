// @ts-nocheck
import * as THREE from 'three';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { GTAO } from './engine/GTAO';
import { DOF } from './engine/DOF';
import { FullscreenQuad, rawPass } from './engine/fullscreen';

const COPY_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
uniform sampler2D tColor;
in vec2 vUv;
out vec4 outColor;
void main() { outColor = vec4(texture(tColor, vUv).rgb, 1.0); }`;

/**
 * Single composer pass combining the two Minecraft-shader ports:
 *  1. Photon GTAO (depth-only, half-res) from the scene depth attachment
 *  2. Orion DOF (depth-driven CoC + 16-tap golden-angle disc) with the AO
 *     multiplied into the composed colour before bloom.
 * Keeping both in one pass means they read the same scene depth buffer and the
 * frame only ping-pongs once before UnrealBloomPass.
 */
export class RealismPass extends Pass {
  camera: THREE.Camera;
  ao: { radius: number; strength: number; mix: number };
  dof: { strength: number; radius: number; dead: number };
  gtao: any;
  dofImpl: any;
  copyMat: any;
  copyQuad: any;

  constructor(camera: THREE.Camera) {
    super();
    this.camera = camera;
    this.needsSwap = true;
    this.ao = { radius: 0.8, strength: 1.2, mix: 0.9 };
    this.dof = { strength: 0.55, radius: 2.2, dead: 0.28 };
    this.gtao = null;
    this.dofImpl = null;
    this.copyMat = rawPass(COPY_FRAG, { tColor: { value: null } });
    this.copyQuad = new FullscreenQuad(this.copyMat);
  }

  setSize(width: number, height: number) {
    if (this.gtao) this.gtao.setSize(width, height);
    if (this.dofImpl) this.dofImpl.setSize(width, height);
  }

  render(renderer, writeBuffer, readBuffer) {
    const depth = readBuffer.depthTexture;
    const w = readBuffer.width;
    const h = readBuffer.height;
    const size = new THREE.Vector2(w, h);
    const wantAo = this.ao.mix > 0.001 && this.ao.strength > 0.001 && !!depth;
    const wantDof = this.dof.strength > 0.001 && !!depth;

    if (!wantAo && !wantDof) {
      this.copyMat.uniforms.tColor.value = readBuffer.texture;
      this.copyQuad.render(renderer, writeBuffer);
      return;
    }

    let aoTex = null;
    if (wantAo) {
      if (!this.gtao) {
        this.gtao = new GTAO(renderer);
        this.gtao.setSize(w, h);
      }
      if (this.gtao.target.width !== Math.max(1, Math.floor(w * 0.5))) this.gtao.setSize(w, h);
      this.gtao.params.radius = this.ao.radius;
      this.gtao.params.strength = this.ao.strength;
      this.gtao.render(renderer, this.camera, depth, size);
      aoTex = this.gtao.target.texture;
    }

    if (wantDof) {
      if (!this.dofImpl) {
        this.dofImpl = new DOF(renderer);
        this.dofImpl.setSize(w, h);
      }
      this.dofImpl.params.strength = this.dof.strength;
      this.dofImpl.params.radius = this.dof.radius;
      this.dofImpl.params.dead = this.dof.dead;
      this.dofImpl.render(renderer, this.camera, readBuffer.texture, depth, size, writeBuffer, aoTex, wantAo ? this.ao.mix : 0);
      return;
    }

    // AO only: let the DOF compose shader run with strength 0 (passes the sharp frame through
    // while still applying the AO multiply).
    if (!this.dofImpl) {
      this.dofImpl = new DOF(renderer);
      this.dofImpl.setSize(w, h);
    }
    this.dofImpl.params.strength = 0;
    this.dofImpl.render(renderer, this.camera, readBuffer.texture, depth, size, writeBuffer, aoTex, this.ao.mix);
  }

  dispose() {
    this.gtao?.dispose();
    this.dofImpl?.dispose();
    this.copyMat.dispose();
  }
}
