import { Kit } from './kit';
import { buildLandmarks, mountLandmarks } from './landmarks';
import { buildUtility } from './utility';
import { buildCliff, buildGround, buildGroundDetails } from './landscape';
import { plantNightForest } from './forest';
import { addWoodlandMist, buildFestivalBanners, encloseFestival, hangLanterns, lightFestival } from './festival';

export function buildWorld(scene, materials, options) {
  const kit = new Kit(scene, materials, options);
  kit.useBakedStage = Boolean(options.baked);
  buildGround(kit);
  buildLandmarks(kit, options.manifest);
  buildUtility(kit);
  encloseFestival(kit);
  kit.cliff = buildCliff(kit);
  buildGroundDetails(kit);
  kit.finish();
  if (options.models) {
    mountLandmarks(kit, options.models, options.baked);
    plantNightForest(kit);
    kit.festival = hangLanterns(kit);
    kit.waveBanners = buildFestivalBanners(scene);
    lightFestival(kit);
    addWoodlandMist(scene);
  }
  return kit;
}
