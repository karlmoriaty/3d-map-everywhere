// 动效注册中心：所有动态系统在此挂载（模块各自容忍目标缺失）
import { yieldToBrowser, traceMark } from '../core/kit';
import { BOOT_PHASES } from '../core/engine';
import * as PetalStorm from './petal-storm';
import * as BranchSway from './branch-sway';
import * as LightBreath from './light-breath';
import * as GlassShimmer from './glass-shimmer';
import * as TrafficSignal from './traffic-signal';
import * as AirHaze from './air-haze';
import * as RainShower from './rain-shower';
import * as RainSplash from './rain-splash';

const SYSTEMS = [PetalStorm, BranchSway, LightBreath, GlassShimmer, TrafficSignal, AirHaze, RainShower, RainSplash];


/**
 * 逐个让出：petal-storm 要建 6700 个实例、light-breath 要遍历全场景换材质，
 * 串在一起会把主线程锁死十秒以上，用户此时拖不动画面。
 */
export async function registerMotion(engine, world) {
  const active = [];
  const [p0, p1] = BOOT_PHASES.motion;
  let n = 0;
  for (const s of (SYSTEMS as any[])) {
    await yieldToBrowser();
    const t0 = performance.now();
    try {
      const r = s.attach ? s.attach(engine, world) : null;
      if (r) active.push({ name: s.NAME || 'motion', handle: r });
    } catch (e) {
      console.warn('[motion] attach failed:', s.NAME || s, e);
    }
    engine?.markProgress(p0 + (p1 - p0) * (++n) / SYSTEMS.length, '接上落樱与风动');
    traceMark('motion', s.NAME || 'motion', t0);
  }
  engine.motion = active;
  return active;
}
