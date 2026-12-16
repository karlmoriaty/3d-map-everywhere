// 美术风格总开关。
//   flat  = 参考图方向：低多边形 + 哑光平涂，无描边、无景深/泛光/颗粒，色块干净
//   toon  = 原 AGENT.md 方向：三渲二色阶 + 全物件轮廓描边 + 电影级后期
// 用 ?style=toon 可切回。所有差异都集中在这里，不散落到各模块里。
const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

export const MODE = params?.get('style') || 'flat';
export const IS_FLAT = MODE === 'flat';

/* ---------------- 装配耗时剖析（?trace=1） ----------------
   画面被要求零 UI，调试信息不能画在屏幕上，所以只留一个数据出口给无头工具读
   （tools/boot-trace.mjs）。放在 style.js 是因为它是最底层的叶子模块：
   kit / textures / world / motion 都能引它而不会成环。默认关闭，开启时也只 push 字符串和数字。 */
export const TRACE_ON = params?.get('trace') === '1';
/**
 * 装配期的渲染节流档位（?asm=slow|full|freeze），只影响「世界建完之前」：
 * slow = 最多 ~8 fps（默认）；full = 每次让出主线程都渲染；freeze = 只出天空底图。
 * 实测（800×500，丢弃冷启动后中位）：full 到 built 7.89 s / 成帧 8.13 s，
 * slow 4.82 / 7.81，freeze 4.88 / 7.85 —— 那 3 s 并不是浪费，而是「把 26.5k Mesh、
 * 10.2k 几何、831 张贴图分批灌进 GPU」，节流只是把它从装配期挪到首帧。
 * 选 slow：两个指标都不比 freeze 差，又保留了装配过程中画面在动的反馈。
 * 2026-09-21 阶段 37 补：LOD 安装时立刻剔除一遍（?lodtick）之后，那一帧要画的东西
 * 从 2.3 万次提交降到 3.2k 次，装配期渲染的总账从 3.3 s 掉到 1.2 s —— 「省不掉只能挪」
 * 只对「上传」成立，「画一张没人看的整场景」是真的可以省掉的。
 */
export const ASM = params?.get('asm') || 'slow';
/** 起始天气（?weather=rain）；取值见 src/weather/index.js 的 NAMES。不是界面控件，只是入口参数。 */
export const WEATHER_PARAM = params?.get('weather') || '';
/**
 * 程序化贴图的边长上限（?texcap=128），0 = 不压。
 * 这是给「贴图预算」定价的消融开关：画面一定会变（文字/图案糊掉），不作为交付状态。
 * 实测（构建产物 1600×900，成对）：压到 8 px 只让成帧从 5.85 s 到 5.36 s，即整条贴图线
 * —— 1191 份位图的绘制 + 上传 —— 只值 0.5 s；再动它就是拿画面换半秒，不划算。
 */
export const TEXCAP = Number(params?.get('texcap') || 0) || 0;
/**
 * LOD 安装时是否立刻跑一遍剔除（?lodtick=off 关）。默认开：
 * 关掉只是回到「等 0.12 s 后第一个周期帧才剔」的历史行为，用来对照首帧成本与拉近时的补传。
 */
export const LOD_TICK_FIRST = params?.get('lodtick') !== 'off';
export const TRACE = { map: [], asset: [], motion: [], misc: [], tex: [] };
/** 记一段耗时：traceMark('asset', name, t0) */
export function traceMark(kind, label, t0) {
  if (!TRACE_ON) return;
  TRACE[kind].push([label, Math.round((performance.now() - t0) * 10) / 10]);
}

/**
 * 平涂模式下要压掉的着色项（toon 模式返回原对象，保持不动）。
 * 这里是**覆盖**语义：全局观感必须统一，否则 100 多个资产各自传的 shadowAmt
 * 会让画面重新变回分层+重阴影的样子。
 */
export function flatShading(o: any = {}) {
  if (!IS_FLAT) return o;
  // 只剥「表面噪点」贴图（沥青/混凝土/木/布/瓷砖…）。
  // 带 graphic 标记的是**内容**贴图（海报、看板字、商品标签、屏幕），剥了会把所有招牌刷白。
  // 标记可以来自材质（o.graphic），也可以贴在贴图上（TEX.signboard 等内容贴图自带
  // userData.graphic）—— 后者是必需的：全场景有十几处把看板贴图直接塞进
  // MAT.paint({map})，逐点补 o.graphic 迟早会漏，漏一处就是一块无字白牌。
  const keepTex = !!o.keepTex && FLAT_TEX;
  const drop = !keepTex && !o.graphic && !(o.map && o.map.userData && o.map.userData.graphic);
  const { map, normalMap, normalScaleX, normalScaleY, ...rest } = drop ? o : { ...o };
  if (!drop) return { ...o, ...(keepTex ? { color: '#ffffff' } : {}), shadowTint: '#fff6ec', shadowAmt: 0.5, rim: 0, sheen: 0, sat: 1.0, contrast: 1.0, dither: 0, steps: 6 };
  return {
    ...rest,
    // 阴影几乎不压暗、且不带冷色：参考图是大面积明亮色块
    shadowTint: '#fff6ec',
    shadowAmt: 0.5,
    rim: 0,
    spec: 0.04,
    specPower: 90,
    specCut: 0.62,
    sheen: 0,
    sat: 1.12,
    contrast: 1.04,
    dither: 0,
    steps: 6,          // 色阶越多越接近平滑渐变
  };
}

/** 描边：平涂模式整体关闭（反壳与屏幕空间描边都不画） */
export const outlines = IS_FLAT ? false : true;

/**
 * 电影滤镜（默认开，?cine=0 可关）：平面风格原本为了「色块干净」把 grade / dof / bloom
 * 全关了，但 2026-12-16 设计师要「更逼近真实生活、带电影滤镜」——把天气系统里早就调好的
 * 调色（lift/gamma/gain、饱和、对比、暗角、颗粒、色散、薄雾）、移轴景深与柔光晕放回默认画面。
 * 描边（edge）仍只属于三渲二风格，平涂不开。
 */
export const CINE = params?.get('cine') !== '0';
/**
 * 平涂模式下是否保留「表面贴图」（沥青/混凝土/木/树皮/屋瓦/金属…）。
 * 这些材质在 flatShading 里默认被剥掉 map，只留平色 —— 画面干净但像塑料模型。
 * ?tex=1 打开：贴图只提供细节，颜色仍由材质色决定（flatShading 会临时把 color 置白，
 * 由 map 自己着色）。先做实验开关，看效果再决定是否默认。
 */
export const FLAT_TEX = params?.get('tex') !== '0';
export const postChain = {
  edge: !IS_FLAT,
  dof: !IS_FLAT || CINE,
  bloom: !IS_FLAT || CINE,
  grade: !IS_FLAT || CINE,
  smaa: true,
};
