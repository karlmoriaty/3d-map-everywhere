// 材质预设库 —— 在 toon 内核之上封装出「金属/玻璃/木材/塑胶/沥青/花瓣/树皮/纸/织物」等家族
import * as THREE from 'three';
import { toon, glow, physical } from './toon';
import { TEX } from './textures';
import { PAL } from './palette';

const T = (o: any = {}) => ({ ...o });
/** 过滤 undefined：避免调用方传 {map:undefined} 覆盖预设默认值 */
const clean = (o: any = {}) => { const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = o[k]; return r; };

export const MAT = {
  /* ---------- 通用喷漆 / 塑料 ---------- */
  paint: (color, o: any = {}) =>
    toon(
      T({
        color,
        steps: o.steps ?? 3,
        spec: o.spec ?? 0.2,
        specPower: o.specPower ?? 60,
        specCut: o.specCut ?? 0.26,
        sheen: o.sheen ?? 0.03,
        rim: o.rim ?? 0.16,
        shadowTint: o.shadowTint ?? '#7f97c6',
        shadowAmt: o.shadowAmt ?? 0.82,
        map: o.map,
        // 白名单里漏了这一项，MAT.paint({graphic:true}) 就会被静默丢弃，
        // 于是 flat 把内容贴图剥掉、牌子全刷成无字白板（月台の駅名標が空枠に見えた原因）。
        graphic: o.graphic,
        normalMap: o.normalMap,
        normalScaleX: o.normalScaleX,
        normalScaleY: o.normalScaleY,
        uv: o.uv,
        transparent: o.transparent,
        opacity: o.opacity,
        side: o.side,
        
        vertexColors: o.vertexColors,
        tint: o.tint,
        sat: o.sat,
        contrast: o.contrast,
        emissive: o.emissive,
        emissiveIntensity: o.emissiveIntensity,
        wind: o.wind,
        pulse: o.pulse,
        scroll: o.scroll,
        dither: o.dither,
        keepTex: o.keepTex,
      }),
    ),

  /** 塑料（货架件、容器、外壳）：柔和窄高光 */
  plastic: (color, o: any = {}) =>
    MAT.paint(color, { spec: 0.3, specPower: 34, specCut: 0.2, sheen: 0.06, shadowAmt: 0.78, ...o }),

  /** 硬质塑胶（贩卖机面板、自行车挡泥板） */
  hardPlastic: (color, o: any = {}) =>
    MAT.paint(color, {
      spec: 0.42,
      specPower: 70,
      specCut: 0.16,
      sheen: 0.08,
      map: o.map || TEX.metal({ base: color, worn: 0.3, repeat: o.repeat ?? 1 }).map,
      normalMap: o.normalMap || TEX.metal({ base: color, worn: 0.3, repeat: o.repeat ?? 1 }).normalMap,
      normalScaleX: 0.4,
      normalScaleY: 0.4,
      ...clean(o),
    }),

  /** 喷漆金属（车身、栏杆、铁皮）：细颗粒 + 磨损 */
  metalPaint: (color, o: any = {}) => {
    const wear = TEX.metal({ base: color, worn: o.worn ?? 0.5, repeat: o.repeat ?? 2 });
    return MAT.paint(o.base ?? color, {
      spec: 0.34,
      specPower: 58,
      specCut: 0.22,
      sheen: 0.07,
      keepTex: true,
      map: o.map || wear.map,
      normalMap: o.normalMap || wear.normalMap,
      normalScaleX: o.normalScaleX ?? 0.5,
      normalScaleY: o.normalScaleY ?? 0.5,
      uv: o.uv,
      ...clean(o),
    });
  },

  /** 裸露金属 / 不锈钢（拉丝） */
  metal: (color = '#b9bcc0', o: any = {}) => {
    const t = TEX.metal({ base: color, dir: o.dir ?? 'v', worn: o.worn ?? 0.35, repeat: o.repeat ?? 1 });
    return MAT.paint(o.base ?? color, {
      spec: o.spec ?? 0.62,
      specPower: o.specPower ?? 120,
      specCut: o.specCut ?? 0.12,
      sheen: o.sheen ?? 0.16,
      shadowTint: '#8ea6c9',
      shadowAmt: 0.66,
      rim: 0.26,
      rimColor: '#e8f3ff',
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 0.55,
      normalScaleY: 0.55,
      uv: o.uv,
      ...clean(o),
    });
  },
  stainless: (o: any = {}) => MAT.metal('#c3c7cb', { worn: 0.4, repeat: 2, ...o }),
  chrome: (o: any = {}) => MAT.metal('#dfe4e8', { spec: 0.85, specPower: 200, specCut: 0.07, sheen: 0.28, ...o }),
  darkIron: (o: any = {}) => MAT.metal('#5b5f66', { spec: 0.4, sheen: 0.1, ...o }),
  galvanized: (o: any = {}) =>
    MAT.paint('#a7adad', {
      map: TEX.metal({ base: '#a7adad', worn: 0.6, repeat: 2 }).map,
      normalMap: TEX.metal({ base: '#a7adad', worn: 0.6, repeat: 2 }).normalMap,
      spec: 0.4,
      sheen: 0.1,
      ...clean(o),
    }),

  /* ---------- 玻璃 / 液体 ---------- */
  glass: (o: any = {}) =>
    physical({
      color: o.color ?? '#dceef2',
      transmission: o.transmission ?? 0.95,
      roughness: o.roughness ?? 0.055,
      thickness: o.thickness ?? 0.012,
      ior: o.ior ?? 1.52,
      // 屋外 daylight で橱窗が鏡になると店内（本项目的最大见せ场）が全部消える。
      // 环境反射と clearcoat を落として「透けるガラス」を优先させる。
      envMapIntensity: o.envMapIntensity ?? 0.6,
      clearcoat: 0.22,
      reflectivity: 0.4,
      attenuation: o.attenuation ?? '#c9e6e4',
      attenuationDistance: o.attenuationDistance ?? 3.2,
      // flat 模式会把 physical 退化成「一块纯色半透明板」（toon.js physicalFlat）。
      // 那里默认 0.34 是给 PET 瓶那种小件用的；陳列ケースのガラスに同じ値を当てると
      // 一枚で 34%、向こう側が 37.8% しか透けない（实测 `shots/y1/glass-ray.png`）。
      // 展示ガラスは薄く立てる、という既定をここに書く。
      flatOpacity: o.flatOpacity ?? 0.13,
      uv: o.uv,
    }),
  /** 卡通化薄玻璃（货架门小窗、展示罩）：省开销 */
  glassLite: (o: any = {}) =>
    toon({
      color: o.color ?? '#dceef2',
      transparent: true,
      opacity: o.opacity ?? 0.24,
      depthWrite: false,
      side: o.side ?? THREE.DoubleSide,
      spec: 0.9,
      specPower: 220,
      specCut: 0.06,
      sheen: 0.3,
      rim: 0.4,
      rimPower: 1.9,
      shadowAmt: 0.3,
      steps: 2,
      ...clean(o),
    }),
  water: (o: any = {}) =>
    toon({
      color: '#7fa9b8',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      spec: 1.0,
      specPower: 260,
      specCut: 0.05,
      sheen: 0.4,
      shadowAmt: 0.3,
      steps: 2,
      scroll: o.scroll ?? [0.02, 0.014],
      ...clean(o),
    }),

  /* ---------- 木 / 树皮 ---------- */
  wood: (o: any = {}) => {
    const t = TEX.wood({ light: o.light ?? '#c9a878', dark: o.dark ?? '#8b6a45', knots: o.knots, repeat: o.repeat ?? 1 });
    return MAT.paint(o.base ?? o.light ?? '#c9a878', {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 0.8,
      normalScaleY: 0.8,
      spec: 0.1,
      sheen: 0.02,
      shadowAmt: 0.86,
      uv: o.uv,
      ...clean(o),
    });
  },
  bark: (o: any = {}) => {
    const base = o.base ?? PAL.trunk;
    const t = TEX.bark({ base, seed: o.seed ?? 1, repeat: o.repeat ?? 1 });
    return MAT.paint(base, {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 1.6,
      normalScaleY: 1.6,
      spec: 0.05,
      sheen: 0.0,
      shadowAmt: 0.95,
      steps: 4,
      rim: 0.22,
      rimColor: '#ffd9e4',
      uv: o.uv,
      ...clean(o),
    });
  },

  /* ---------- 石 / 沥青 / 混凝土 ---------- */
  asphalt: (o: any = {}) => {
    const t = TEX.asphalt({ tone: o.tone ?? 2, repeat: o.repeat ?? 4 });
    return MAT.paint(o.base ?? ['#8b8880', '#83807a', '#7a7772'][o.tone ?? 2], {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 1.1,
      normalScaleY: 1.1,
      spec: 0.12,
      specPower: 18,
      specCut: 0.55,
      sheen: 0.02,
      shadowAmt: 0.9,
      steps: 3,
      uv: o.uv,
      ...clean(o),
    });
  },
  concrete: (o: any = {}) => {
    const base = o.base ?? PAL.concrete;
    const t = TEX.concrete({ base, repeat: o.repeat ?? 2, joints: o.joints, cracked: o.cracked });
    return MAT.paint(base, {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 0.9,
      normalScaleY: 0.9,
      spec: 0.06,
      sheen: 0.01,
      shadowAmt: 0.88,
      uv: o.uv,
      ...clean(o),
    });
  },
  paving: (o: any = {}) => {
    const t = TEX.paving({ color: o.color ?? PAL.sidewalk, mode: o.mode ?? 'block', cells: o.cells ?? 6, repeat: o.repeat ?? 2 });
    return MAT.paint(o.base ?? o.color ?? PAL.sidewalk, {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 1.3,
      normalScaleY: 1.3,
      spec: 0.09,
      sheen: 0.02,
      shadowAmt: 0.85,
      uv: o.uv,
      ...clean(o),
    });
  },
  /** 瓷砖（室内壁・关东煮柜台・腰壁）：贴图承载基色 */
  tile: (o: any = {}) => {
    const t = TEX.tile({ color: o.color ?? '#eef2f0', n: o.n ?? 8, grout: o.grout, repeat: o.repeat ?? 1 });
    return MAT.paint(o.base ?? o.color ?? '#eef2f0', {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 0.55,
      normalScaleY: 0.55,
      spec: o.spec ?? 0.4,
      specPower: o.specPower ?? 120,
      specCut: o.specCut ?? 0.11,
      sheen: 0.1,
      shadowAmt: 0.62,
      steps: 3,
      ...clean(o),
    });
  },
  stone: (o: any = {}) => MAT.paint(o.color ?? '#a8a29a', { map: TEX.concrete({ base: o.color ?? '#a8a29a', repeat: 1 }).map, spec: 0.08, shadowAmt: 0.9, ...o }),
  ballast: (o: any = {}) => {
    const t = TEX.ballast({ repeat: o.repeat ?? 8 });
    return MAT.paint(o.base ?? PAL.ballast, { keepTex: true, map: t.map, normalMap: t.normalMap, normalScaleX: 2.2, normalScaleY: 2.2, spec: 0.1, shadowAmt: 0.95, ...o });
  },
  tactile: (o: any = {}) => {
    const t = TEX.tactile({ kind: o.kind ?? 'dot', base: PAL.tactile });
    // 決め色は PAL.tactile（黄色）側から寄越す。'#ffffff' を既定にすると、
    // flat モードは map を剥ぐので点字がただの白い四角になる
    // （`shots/y1/v-crossing.png` の踏切口の一列がそれだった）。
    return MAT.paint(o.base ?? PAL.tactile, { keepTex: true, map: t.map, normalMap: t.normalMap, normalScaleX: 2.4, normalScaleY: 2.4, spec: 0.16, ...o });
  },
  grass: (o: any = {}) => {
    const base = o.base ?? PAL.grass;
    const t = TEX.grass({ base, repeat: o.repeat ?? 6 });
    return MAT.paint(base, {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 1.4,
      normalScaleY: 1.4,
      spec: 0.04,
      shadowAmt: 0.94,
      steps: 4,
      rim: 0.24,
      rimColor: '#dfffce',
      ...clean(o),
    });
  },
  roofTile: (o: any = {}) => {
    const base = o.base ?? PAL.minkaRoof;
    const t = TEX.roofTile({ base, repeat: o.repeat ?? 1 });
    return MAT.paint(base, { keepTex: true, map: t.map, normalMap: t.normalMap, normalScaleX: 1.6, normalScaleY: 1.6, spec: 0.22, specPower: 70, ...o });
  },
  corrugated: (o: any = {}) => {
    const t = TEX.corrugated({ base: o.base ?? '#9fa7a4', repeat: o.repeat ?? 1 });
    return MAT.paint(o.tintBase ?? o.base ?? '#9fa7a4', { keepTex: true, map: t.map, normalMap: t.normalMap, normalScaleX: 1.2, normalScaleY: 1.2, spec: 0.3, ...o });
  },

  /* ---------- 纸 / 海报 / 布 ---------- */
  paper: (o: any = {}) =>
    MAT.paint(o.color ?? '#f4efe1', {
      map: o.map || TEX.paper({ base: o.color ?? '#f4efe1' }).map,
      spec: 0.05,
      sheen: 0.0,
      shadowAmt: 0.8,
      steps: 2,
      uv: o.uv,
      ...clean(o),
    }),
  poster: (o: any = {}) =>
    MAT.paint('#ffffff', { map: o.map, graphic: true, spec: 0.12, specPower: 26, sheen: 0.02, shadowAmt: 0.7, steps: 2, ...o }),
  fabric: (o: any = {}) => {
    const t = TEX.fabric({ base: o.color ?? '#5d6470', repeat: o.repeat ?? 8 });
    return MAT.paint(o.base ?? o.color ?? '#5d6470', {
      keepTex: true,
      map: t.map,
      normalMap: t.normalMap,
      normalScaleX: 1.1,
      normalScaleY: 1.1,
      spec: 0.03,
      sheen: 0.0,
      shadowAmt: 0.96,
      steps: 3,
      ...clean(o),
    });
  },
  rubber: (color = '#2f3238', o: any = {}) =>
    MAT.paint(color, { spec: 0.06, specPower: 10, specCut: 0.7, sheen: 0.01, shadowAmt: 0.98, steps: 2, ...o }),

  /* ---------- 樱花 / 叶 ---------- */
  /** 花瓣：半透 + 强边缘透光 */
  petal: (o: any = {}) =>
    toon({
      color: [PAL.sakuraPetalPale, PAL.sakuraPetal, PAL.sakuraPetalDeep][o.tone ?? 0],
      map: o.map,
      alphaMap: o.alphaMap,
      alphaTest: o.alphaTest ?? 0.42,
      transparent: !!o.alphaMap,
      side: THREE.DoubleSide,
      steps: 3,
      // 花びらの影は「濃いピンク」にせず「淡いピンクの陰」に留める。
      // 乗算影を強くすると群れが赤紫に潰れて治愈系の柔らかさが消える。
      shadowTint: '#f0c6d6',
      shadowAmt: 0.42,
      spec: 0.1,
      specPower: 22,
      sheen: 0.0,
      rim: 0.62,
      rimPower: 1.7,
      rimColor: '#ffe1ec',
      emissive: o.glowColor ?? '#ffc9dc',
      emissiveIntensity: o.glow ?? 0.16,
      vertexColors: o.vertexColors,
      wind: o.wind,
      depthWrite: o.depthWrite ?? true,
      sat: 1.0,
      ...clean(o),
    }),
  leaf: (o: any = {}) => {
    // 葉の map は「テクスチャ付きの板」ではなく葉の形そのもの（alphaTest で抜く輪郭）。
    // 平涂の strip 対象にすると葉カードが四角い紙片になり、生垣・街路樹・地被が
    // 白っぽい紙片の山になる（実際そうなっていた）。map を持つ葉は常に graphic 扱い。
    const leafO = { ...o, graphic: o.graphic ?? (o.map ? true : undefined) };
    return toon({
      color: o.color ?? PAL.leaf,
      map: o.map,
      graphic: leafO.graphic,
      alphaMap: o.alphaMap,
      alphaTest: o.alphaTest ?? 0.42,
      side: THREE.DoubleSide,
      steps: 3,
      shadowTint: '#6b8f6a',
      shadowAmt: 0.7,
      rim: 0.4,
      rimColor: '#e6ffd4',
      emissive: '#bfe59a',
      emissiveIntensity: 0.12,
      wind: o.wind,
      ...clean(o),
    });
  },

  /* ---------- 发光 / 灯具 ---------- */
  bulb: (o: any = {}) =>
    glow({
      color: o.color ?? '#fff4d8',
      map: o.map,
      transparent: o.transparent,
      opacity: o.opacity,
      toneMapped: o.toneMapped ?? true,
      side: o.side,
      uv: o.uv,
    }),
  /** 发光面（带三渲二壳的灯罩：略染色 + bloom 触发） */
  lampShade: (o: any = {}) =>
    toon({
      color: o.color ?? '#fff6e2',
      emissive: o.emissive ?? '#ffdda6',
      emissiveIntensity: o.emissiveIntensity ?? 0.75,
      spec: 0.3,
      sheen: 0.1,
      steps: 2,
      shadowAmt: 0.4,
      pulse: o.pulse ?? { base: 0.94, amount: 0.08, speed: 0.55, spread: 0.4 },
      transparent: o.transparent,
      opacity: o.opacity,
      side: o.side,
      map: o.map,
      // 印刷された行先表示器・自動販売機の FACE は「内容」贴图。
      // graphic を立てないと flat が map を剥いで、白い無地の板になる
      // （`shots/y1/trench.png` の上部 FACE、列車の行先表示が全部これで飛んだ）。
      graphic: o.graphic ?? !!o.map,
      uv: o.uv,
      ...clean(o),
    }),
  screen: (o: any = {}) =>
    glow({ color: o.color ?? '#cfe6ff', map: o.map, graphic: true, uv: o.uv, toneMapped: o.toneMapped ?? true, transparent: o.transparent, opacity: o.opacity }),
  ledOn: (color, o: any = {}) => glow({ color, ...o }),
  ledOff: (color = '#2b2f33', o: any = {}) => MAT.paint(color, { spec: 0.05, shadowAmt: 1, steps: 2, ...o }),

  /* ---------- 路面标线 / 贴花 ---------- */
  marking: (color = PAL.marking, o: any = {}) =>
    MAT.paint(color, {
      map: o.map || TEX.concrete({ base: color, repeat: 3 }).map,
      spec: 0.14,
      specPower: 20,
      sheen: 0.02,
      shadowAmt: 0.72,
      steps: 2,
      ...clean(o),
    }),
  /** 贴花材质：锈斑 / 污渍 / 贴纸残片 / 青苔（浮于母面上） */
  decal: (o: any = {}) =>
    new THREE.MeshBasicMaterial({
      map: o.map,
      color: new THREE.Color(o.color ?? '#ffffff'),
      transparent: true,
      opacity: o.opacity ?? 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3 - (o.order ?? 0),
      polygonOffsetUnits: -3,
      side: o.side ?? THREE.FrontSide,
      toneMapped: true,
      blending: o.blending ?? THREE.NormalBlending,
      alphaTest: 0.02,
      fog: o.fog !== false,
    }),

  /* ---------- 食物 / 商品 ---------- */
  food: (o: any = {}) =>
    MAT.paint(o.color ?? '#f0e2c8', {
      spec: o.spec ?? 0.28,
      specPower: 26,
      specCut: 0.3,
      sheen: 0.06,
      shadowAmt: 0.7,
      steps: 3,
      map: o.map,
      uv: o.uv,
      ...clean(o),
    }),
  rice: (o: any = {}) => MAT.food({ color: '#faf6ec', spec: 0.34, specPower: 34, ...o }),
  nori: (o: any = {}) => MAT.paint('#2f3a2c', { spec: 0.22, sheen: 0.05, map: TEX.paper({ base: '#2f3a2c' }).map, ...o }),
  bread: (o: any = {}) => MAT.food({ color: '#d8a86a', ...o }),
  liquidBottle: (o: any = {}) =>
    physical({
      color: o.color ?? '#e8f4f6',
      transmission: 0.92,
      roughness: 0.06,
      thickness: o.thickness ?? 0.03,
      ior: 1.45,
      attenuation: o.attenuation ?? '#bfe0dc',
      attenuationDistance: 0.6,
      envMapIntensity: 1.6,
    }),
  canBody: (o: any = {}) => MAT.metal(o.color ?? '#cfd4d8', { spec: 0.8, specPower: 160, specCut: 0.1, ...o }),
};

export { toon, glow, physical, TEX, PAL };
export default MAT;
