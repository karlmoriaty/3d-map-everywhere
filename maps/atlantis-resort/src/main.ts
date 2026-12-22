import * as THREE from 'three';

declare global {
  interface Window { __qaMoveCamera?: (position: any, target: any, options?: any) => void; }
}
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mountBakedTown } from './BakedTown';
import { CharacterController } from './CharacterController';
import { growCanyon } from './CoralCanyon';
import { ExternalAssetLoader } from './ExternalAssetLoader';
import { OceanLife } from './OceanLife';
import { OceanWonders } from './OceanWonders';
import { loadOceanPanorama } from './OceanPanorama';
import { inspectSceneCamera, SceneCameras } from './SceneCameras';
import { views } from './StageFiveLayout';
import { lightSeabed } from './Seabed';
import { TownFixtures } from './TownFixtures';
import { WalkableWorld } from './WalkableWorld';
import { batchStaticTown, prepareGardenDetail } from './staticTown';
import { makeWaterColumn } from './WaterColumn';
import { WaterRenderer } from './WaterRenderer';
import { UltraWater } from './UltraWater';
import { applyPreviewGlass } from './previewGlass';
import { buildAbyssalCity, buildSentinelAvatar, buildTridentAltar } from './AbyssalCity';
import { refineWallVines } from './WallVines';
import stage5 from './config/stage5.json';
import './style.css';

const preview = document.querySelector('#preview') as HTMLElement;
const canvas = document.querySelector('#viewport') as HTMLCanvasElement;
const status = document.querySelector('#status') as HTMLElement;
const description = document.querySelector('#view-description');
const hint = document.querySelector('#interaction-hint') as HTMLElement;
const qualitySelect = document.querySelector('#render-quality') as HTMLSelectElement;
const buttons = [...document.querySelectorAll('[data-view]')] as HTMLElement[];
const { grading, lighting } = stage5;
const waterColor = grading.waterColor;
const staticCaster = 1;
const playerCaster = 2;
const doorCaster = 3;
const minimumBufferScale = 0.50;
const qualityPresets = { auto: null, high: 1, balanced: 0.85, smooth: minimumBufferScale };
const qualityPreferenceKey = 'atlantis-render-quality';

function readQualityPreference() {
  try {
    const saved = localStorage.getItem(qualityPreferenceKey);
    if (Object.hasOwn(qualityPresets, saved)) return saved;
  } catch {
    // The setting still works when the browser blocks storage.
  }
  return 'auto';
}

function addSun(scene, intensity, layer, half, size, radius) {
  const key = lighting.sun;
  const sun = new THREE.DirectionalLight(key.color, intensity);
  sun.name = layer === staticCaster ? 'Town sunlight' : 'Local roaming sunlight';
  sun.position.fromArray(key.position);
  sun.target.position.fromArray(key.target);
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.camera = new THREE.OrthographicCamera(-half, half, half, -half, 1, 192);
  shadow.camera.layers.enable(layer);
  shadow.camera.layers.disable(0);
  if (layer === playerCaster) shadow.camera.layers.enable(doorCaster);
  shadow.mapSize.set(size, size);
  shadow.bias = layer === staticCaster ? -0.00013 : -0.00024;
  shadow.normalBias = layer === staticCaster ? 0.019 : 0.010;
  shadow.radius = radius;
  shadow.intensity = 0.90;
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;
  scene.add(sun, sun.target);
  return sun;
}

function townScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(waterColor);
  scene.fog = new THREE.FogExp2(waterColor, grading.fogOverview);
  scene.add(new THREE.HemisphereLight('#c7e5ea', '#ce935d', 0.53));
  const key = lighting.sun;
  const localPower = key.intensity * 0.21;
  const sun = addSun(scene, key.intensity - localPower, staticCaster, 64, 2048, 2.9);
  const roamingSun = addSun(scene, localPower, playerCaster, 2.57, 512, 2.65);
  return { scene, sun, roamingSun };
}

function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

function configureStage(stage, scene, bloom, time, panorama) {
  const lights = new Map();
  const tintedMaterials = new Set();
  stage.updateMatrixWorld(true);
  stage.traverse((node) => {
    const name = node.userData.name ?? node.name;
    if (node.name === 'COLLIDERS' || node.userData.colliderKind) node.visible = false;
    if (/FALLBACK_SEAHORSE|Ceramic_seahorse_silhouette/.test(node.name ?? '')) node.visible = false;
    if (node.isMesh) {
      const { material } = node;
      node.castShadow = node.userData.bakedTown ? node.userData.castShadow : !material.transparent
        && !node.userData.colliderKind && !/dunes|cobbles|paving|blossoms|branching stems|curved petals|sculpted leaves|cable|hemp rope|trim pin/i.test(name);
      node.receiveShadow = !node.userData.colliderKind;
      if (!tintedMaterials.has(material)) {
        tintedMaterials.add(material);
        if (/^lamp(?:\.\d+)?$/.test(material.name)) {
          material.emissive.set('#ffb759');
          material.emissiveIntensity *= 1.27;
        } else if (/^window(?:\.\d+)?$/.test(material.name)) {
          material.emissive.set('#ffbb5c');
          material.emissiveIntensity *= 1.34;
        }
        const metal = /^(?:Aged brass|Polished brass edge|Cast bronze)(?:\.\d+)?$/.test(material.name);
        const muted = {
          Sage: '#3d5a58', Seagreen: '#2f4d52', Jade: '#325457', Mint: '#3a5f60',
          Awning: '#3a2b2a', Saddle: '#3a2f2a', Ivory: '#8c9a9c', Pearl: '#7f9298', Oat: '#6e7f82', Peach: '#6a5a54',
          Cream_Scoop: '#5e6e72', Pink_Scoop: '#6a3f52', Mint_Scoop: '#3f6468',
          Shell: '#7c8a8c', Shell_Rose: '#6d5560', 'Mint bubble glass': '#2b5a66',
          Flower: '#3fc2d2', Flower_Lite: '#63d8e2', Leaf: '#1d4a44', Leaf_Tips: '#58b89e',
          Roof_Light: '#2a4a4e', Roof_Glaze: '#24464a', Roof_Dark: '#1c363a', Brick: '#4a4f52',
          'Turquoise basin water': '#164c5a', Goldfish: '#d08a4a', Bluefish: '#3a8fa8',
          'Mediterranean blue painted wood': '#2f5058', 'Hill apricot plaster': '#5b6668',
          'Velvet petals and pollen': '#4fb8c8', 'Hand-painted leaf tissue': '#1a4640',
          'Hand-turned vermilion clay': '#3c4448', 'Worn terracotta lip': '#4e5a5c', 'Warm potting grit': '#2c3a3c',
          'Plant stems and young wood': '#27423c', 'Sea glass shell': '#3d6a70', 'Bottle glass': '#274c52',
          'Cone': '#4a5a5c', 'Cone_Lite': '#5a6a6c', 'Sand': '#33464a', 'Terracotta': '#4a4442',
          Pave_Pink: '#3d4c50', Pave_Sand: '#3a474a', Pave_Light: '#425458', Paving: '#3a4a4e', Pave_White: '#46585c'
        };
        const mutedHex = muted[material.name.replace(/\.\d+$/, '')];
        if (mutedHex) material.color.set(mutedHex);
        if (metal || /^Bridge and Platform Bases/.test(material.name)) {
          material.envMap = scene.environment;
          material.envMapRotation.copy(scene.environmentRotation);
          material.envMapIntensity = metal ? 0.91 : 1.04;
          if (metal) {
            material.emissive.set('#5a3a22');
            material.emissiveIntensity = 0.045;
            material.color.lerp(new THREE.Color('#3a6c62'), 0.5).multiplyScalar(0.66);
          }
        }
      }
      if (/^lamp(?:\.\d+)?$/.test(material.name) && /lantern|pendant|festoon|sconce|fairy light/i.test(
        `${name} ${node.parent?.userData.name ?? node.parent?.name}`)) {
        bloom.addSource(node, '#ffb65c', 3.30);
      }
      if (/^window(?:\.\d+)?$/.test(material.name) && /honey glass pane|amber fanlight/i.test(name)) {
        bloom.addSource(node, '#ffb359', 1.12);
      }
      if (/^(?:bottle_glow|jelly_glow)$/.test(material.name) && /bottle/i.test(node.parent?.name)) {
        bloom.addSource(node, material.emissive, 2.0);
      }
    }
    if (node.userData.warmPreview) {
      const shop = /Gelateria|Post office/i.test(name);
      const bridge = /Bridge/.test(name);
      const square = name === 'PREVIEW_Hill festoon amber pool';
      if (!shop && !bridge && !square) return;
      const light = new THREE.PointLight(shop ? '#ffb25d' : '#ffb46a',
        node.userData.warmPreview * (shop ? 1.23 : bridge ? 1.90 : 2.54), node.userData.warmRadius || 8.88);
      node.getWorldPosition(light.position);
      lights.set(name, light);
      scene.add(light);
    }
  });
  applyPreviewGlass(stage, time, panorama.reflection);
  return lights;
}

const directions = new Map([
  ['KeyW', [0, 1]], ['ArrowUp', [0, 1]], ['KeyS', [0, -1]], ['ArrowDown', [0, -1]],
  ['KeyA', [-1, 0]], ['ArrowLeft', [-1, 0]], ['KeyD', [1, 0]], ['ArrowRight', [1, 0]],
]);
const modifiers = new Set(['ShiftLeft', 'ShiftRight', 'Space', 'KeyE']);

function bindInput(cameras) {
  const keys = new Set<string>();
  const input = { x: 0, z: 0, run: false, jump: false, interact: false };
  window.addEventListener('keydown', (event) => {
    const adjustingQuality = event.target === qualitySelect;
    const editing = !adjustingQuality && ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName);
    if (event.ctrlKey || event.altKey || event.metaKey || (event.target as HTMLElement)?.isContentEditable || editing) return;
    if (!event.repeat && /^Digit[1-5]$/.test(event.code)) {
      if (adjustingQuality) qualitySelect.blur();
      cameras.setView(buttons[Number(event.code.slice(-1)) - 1].dataset.view);
    }
    if (!event.repeat && event.code === 'KeyH') preview.classList.toggle('recording');
    if (adjustingQuality && (event.code.startsWith('Arrow') || event.code === 'Space')) return;
    if (!cameras.roaming || (!directions.has(event.code) && !modifiers.has(event.code))) return;
    if (adjustingQuality && directions.has(event.code)) qualitySelect.blur();
    event.preventDefault();
    keys.add(event.code);
    if (!event.repeat && event.code === 'Space') input.jump = true;
    if (!event.repeat && event.code === 'KeyE') input.interact = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    input.jump = input.interact = false;
  });
  return {
    read() {
      input.x = input.z = 0;
      if (cameras.roaming) {
        for (const key of keys) {
          const dir = directions.get(key) as any;
          if (dir) {
            input.x += dir[0];
            input.z += dir[1];
          }
        }
      }
      input.x = Math.sign(input.x);
      input.z = Math.sign(input.z);
      input.run = cameras.roaming && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
      return input;
    },
    clearActions() {
      input.jump = input.interact = false;
    },
  };
}

function gltfLoader() {
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  return new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
}

async function start() {
  const { scene, sun, roamingSun } = townScene();
  const renderer = makeRenderer();
  const bloom = new WaterRenderer(renderer);
  const time = { value: 0 };
  const rootUrl = new URL(import.meta.env.BASE_URL, location.href);
  const loader = gltfLoader();
  const [{ scene: stage }, { scene: baked }, panorama] = await Promise.all([
    loader.loadAsync(new URL('assets/atlantis_polis.glb', rootUrl).href),
    loader.loadAsync(new URL('assets/atlantis_polis_baked.glb', rootUrl).href),
    loadOceanPanorama(renderer, scene, new URL('assets/textures/undersea_skybox_2k.jpg', rootUrl).href, lighting.oceanYaw),
  ]);
  bloom.panorama = panorama;
  const townBake = mountBakedTown(stage, baked);
  scene.add(stage);
  const vineDetails = refineWallVines(stage);
  const lights = configureStage(stage, scene, bloom, time, panorama);
  const world = new WalkableWorld(stage);
  const player = new CharacterController(stage, scene, world);
  const fixtures = new TownFixtures(stage, world, lights);
  const seabed = lightSeabed(stage, scene, time, panorama);
  const staticGeometry = batchStaticTown(stage, bloom);
  const garden = await prepareGardenDetail(stage);
  const column = makeWaterColumn(scene, time, seabed);
  const ocean = new OceanLife(stage, scene, time, bloom);
  const canyon = growCanyon(scene, seabed, time, ocean);
  const sunDirection = sun.position.clone().sub(sun.target.position);
  const wonders = new OceanWonders(scene, time, sunDirection.clone().normalize(), canyon.gates);
  const city = buildAbyssalCity(scene, time, bloom, scene.environment);
  const doorMeshes = new Set();
  for (const { hinge } of fixtures.doors) hinge.traverse((object) => doorMeshes.add(object));
  scene.traverse((node) => {
    if (node.isMesh && node.castShadow) node.layers.enable(doorMeshes.has(node) ? doorCaster : staticCaster);
  });
  const loop = stage.getObjectByName('REVIEW_LOOP');
  let fogGoal = grading.fogOverview;
  const cameras = new SceneCameras(canvas, views, world, player, (name, view) => {
    loop.visible = name === 'plan';
    fogGoal = name === 'plan' ? grading.fogPlan : name === 'overview' ? grading.fogOverview : grading.fogStreet;
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === name)));
    description.textContent = `${view.description} · H 隐藏界面`;
  });
  const input = bindInput(cameras);
  const ageAsset = (frame, desat, tint) => {
    if (!frame) return;
    const tc = new THREE.Color(tint);
    frame.traverse((node) => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const mat of mats) {
        if (!mat || mat.userData?.aged || !mat.isMeshStandardMaterial) continue;
        mat.userData = { ...(mat.userData || {}), aged: true };
        mat.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
            { float g = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
              diffuseColor.rgb = mix(vec3(g), diffuseColor.rgb, ${desat}) * vec3(${tc.r}, ${tc.g}, ${tc.b}); }`);
        };
        mat.customProgramCacheKey = () => 'aged-' + desat + '-' + tint;
        mat.needsUpdate = true;
      }
    });
  };
  let sentinel: ReturnType<typeof buildSentinelAvatar> | null = null;
  const external = new ExternalAssetLoader(loader, rootUrl, {
    character(asset, spec) {
      if (asset) asset.frame.visible = false;
      player.setExternal(asset, spec);
      if (asset) { player.externalFrame = null; player.soles = []; player.mascot.group.visible = false; }
    },
    scooter(asset, spec) {
      if (asset) {
        asset.frame.traverse((node) => { if (node.isMesh) node.layers.enable(staticCaster); });
        ageAsset(asset.frame, 0.25, '#b7c3c8');
        fixtures.scooter.add(asset.frame);
      }
      fixtures.setScooter(asset, spec);
      sun.shadow.needsUpdate = renderer.shadowMap.needsUpdate = true;
    },
    seahorse(asset, spec) {
      if (asset) asset.frame.visible = false;
      fixtures.setSeahorse(asset, spec);
      sun.shadow.needsUpdate = renderer.shadowMap.needsUpdate = true;
    },
    clownfish: () => ocean.setFish(null, {}),
  }, (active) => {
    canvas.dataset.externalModels = String(active.size);
  });
  let qualityMode = readQualityPreference();
  let bufferScale = qualityPresets[qualityMode] ?? 1;
  let samplingTime = 0;
  let samplingFrames = 0;
  let fastWindows = 0;
  function resizeWater(width = canvas.clientWidth, height = canvas.clientHeight) {
    if (!width || !height) return;
    const quality = (bufferScale - minimumBufferScale) / (1 - minimumBufferScale);
    const defaultRatio = Math.min(window.devicePixelRatio, 1.6);
    // Scale the grading pass too on large displays when the GPU is the bottleneck.
    const nativePixels = width * height * defaultRatio * defaultRatio;
    const pixelBudget = THREE.MathUtils.lerp(960 * 540, nativePixels, quality);
    renderer.setPixelRatio(Math.min(defaultRatio, Math.sqrt(pixelBudget / (width * height))));
    renderer.setSize(width, height, false);
    bloom.setSize(width, height, bufferScale);
    ultra.setSize();
    column.setHeight(ultra.hdrRT.height);
  }
  function updateQualityLabel() {
    qualitySelect.options[0].textContent = qualityMode === 'auto'
      ? `自动 · ${Math.round(bufferScale * 100)}%` : '自动';
  }
  function setBufferScale(scale) {
    if (bufferScale !== scale) {
      bufferScale = scale;
      resizeWater();
    }
    updateQualityLabel();
  }
  function updateAdaptiveQuality(dt) {
    // Raw frame time: slow steady frames must still bring the scale down, only
    // long hitches (tab switch, shader compile) are ignored.
    if (qualityMode !== 'auto' || document.hidden || !(dt > 0) || dt > 0.6) return;
    samplingTime += dt;
    samplingFrames++;
    if (samplingTime < 1.35) return;
    // Use a sustained sample to avoid switching quality during isolated hitches.
    const average = samplingTime / samplingFrames;
    fastWindows = average < 1 / 67 ? fastWindows + 1 : 0;
    const nextScale = average > 1 / 59
      ? Math.max(minimumBufferScale, bufferScale - (average > 1 / 40 ? 0.14 : 0.08))
      : fastWindows >= 3 ? Math.min(1, bufferScale + 0.04) : bufferScale;
    if (nextScale !== bufferScale) {
      setBufferScale(nextScale);
      fastWindows = 0;
    }
    samplingTime = samplingFrames = 0;
  }
  qualitySelect.value = qualityMode;
  updateQualityLabel();
  qualitySelect.addEventListener('change', () => {
    qualityMode = qualitySelect.value;
    samplingTime = samplingFrames = fastWindows = 0;
    setBufferScale(qualityPresets[qualityMode] ?? 1);
    try {
      localStorage.setItem(qualityPreferenceKey, qualityMode);
    } catch {
      // Keep the in-session choice when preferences cannot be saved.
    }
    if (!qualitySelect.matches(':focus-visible')) qualitySelect.blur();
  });
  qualitySelect.disabled = false;
  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    cameras.resize();
    resizeWater(width, height);
  };
  cameras.setView('overview');
  const ultra = new UltraWater(renderer, scene, cameras.camera, bloom, sun, roamingSun);
  sentinel = buildSentinelAvatar(bloom, scene.environment);
  sentinel.group.scale.setScalar(player.visualScale * 0.86);
  player.anchor.add(sentinel.group);
  const altar = buildTridentAltar(bloom, scene.environment);
  fixtures.seahorse.add(altar);
  fixtures.mouth = null;
  fixtures.fountainNozzle = (position: any, direction: any) => {
    fixtures.seahorse.updateWorldMatrix(true, false);
    position.set(0, 6.4, 0).applyMatrix4(fixtures.seahorse.matrixWorld);
    direction.set(0, 1, 0).transformDirection(fixtures.seahorse.matrixWorld);
  };
  resize();
  new ResizeObserver(resize).observe(canvas);
  buttons.forEach((button) => button.addEventListener('click', () => cameras.setView(button.dataset.view)));

  const visibleFrustum = new THREE.Frustum();
  const cameraProjection = new THREE.Matrix4();
  const actorShadow = new THREE.Sphere(new THREE.Vector3(), 2.1);
  const shadowPosition = new THREE.Vector3(Infinity, 0, 0);
  let dynamicShadow = false;
  function frame(dt, render = true, overrideInput = undefined) {
    time.value += dt;
    const action = overrideInput ?? input.read();
    player.update(dt, action, cameras.yaw);
    const nearby = fixtures.update(dt, player, cameras.roaming, action.interact);
    if (nearby.doorsMoved) player.shadowDirty = true;
    if (nearby.hint !== hint.textContent) {
      hint.textContent = nearby.hint;
      hint.hidden = !nearby.hint;
    }
    input.clearActions();
    cameras.update(dt);
    ocean.update(dt);
    wonders.update();
    city.update(dt);
    sentinel?.update(time.value, player.speed, player.grounded);
    scene.fog.density = THREE.MathUtils.damp(scene.fog.density, fogGoal, 9, dt);
    if (!render) return;
    column.update(cameras.camera, dt, fixtures);
    garden?.detailFor(cameras.camera);
    canyon.detailFor(cameras.camera);
    wonders.detailFor(cameras.camera);
    cameras.camera.updateMatrixWorld();
    cameraProjection.multiplyMatrices(cameras.camera.projectionMatrix, cameras.camera.matrixWorldInverse);
    visibleFrustum.setFromProjectionMatrix(cameraProjection);
    actorShadow.center.copy(player.position);
    const shadowVisible = player.castsAnimatedShadow && visibleFrustum.intersectsSphere(actorShadow);
    const needsLocal = player.shadowDirty || shadowVisible !== dynamicShadow
      || (shadowVisible && (player.mode !== 'idle' || shadowPosition.distanceToSquared(player.position) > 0.00001));
    if (needsLocal) {
      const center = roamingSun.target.position.copy(player.position);
      roamingSun.position.copy(center).add(sunDirection);
      // Only the moving actor and nearby door enter this small shadow map.
      roamingSun.shadow.needsUpdate = renderer.shadowMap.needsUpdate = true;
      shadowPosition.copy(player.position);
      dynamicShadow = shadowVisible;
      player.shadowDirty = false;
    }
    ultra.render(scene, cameras.camera, dt, time.value, sun);
  }
  renderer.shadowMap.needsUpdate = true;
  frame(1 / 60);
  let previous = null;
  renderer.setAnimationLoop((now) => {
    const raw = previous === null ? 1 / 60 : (now - previous) / 1000;
    const dt = THREE.MathUtils.clamp(raw, 0.001, 0.12);
    previous = now;
    updateAdaptiveQuality(raw);
    frame(dt);
  });
  canvas.dataset.externalModels = '0';
  external.start();
  canvas.dataset.ready = 'true';
  canvas.dataset.bakedSurfaces = String(townBake.patches);
  status.hidden = true;
  if (import.meta.env.DEV) {
    window.__qaMoveCamera = (position, target, options: any = {}) => {
      const valid = (point) => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite);
      if (!valid(position) || !valid(target)) throw new TypeError('Camera requires two finite [x, y, z] points.');
      inspectSceneCamera(cameras, position, target, options);
      loop.visible = false;
      fogGoal = options.fog ?? (options.height ? grading.fogOverview : grading.fogStreet);
      (scene as any).fog.density = fogGoal;
      frame(0.001);
    };
    const qa = new URLSearchParams(location.search).get('qa');
    if (qa === 'stage3' || qa === 'stage5') {
      window[qa] = { THREE, scene, stage, cameras, player, world, fixtures, ocean, wonders, external, seabed, canyon, column, bloom, ultra,
        staticGeometry, garden, vineDetails, townBake, time, frame, pause: () => renderer.setAnimationLoop(null) };
    }
  }
}

start().catch((error) => {
  console.error(error);
  status.textContent = '场景载入失败。请检查本地开发服务器和浏览器的 WebGL 2 支持。';
});
