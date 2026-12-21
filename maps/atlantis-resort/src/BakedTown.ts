export function mountBakedTown(stage, baked) {
  const existing = new Map();
  stage.traverse((node) => {
    const name = node.userData.name ?? node.name;
    if (name && !existing.has(name)) existing.set(name, node);
  });

  const patches = [];
  const originals = new Set();
  baked.traverse((node) => {
    if (!node.isMesh || !node.userData.bakedTown) return;
    const material = node.material;
    if (!material.isMeshStandardMaterial || !material.map || !material.normalMap || !material.aoMap || !material.emissiveMap) {
      throw Error(`Missing Cycles textures: ${node.name}`);
    }
    for (const name of node.userData.sourceNodes) {
      const original = existing.get(name);
      if (!original || original.userData.colliderKind || /^(?:ANCHOR_|COLLIDER|DOOR_|SPAWN_)/.test(name)) {
        throw Error(`Invalid baked town source: ${name}`);
      }
      originals.add(original);
    }
    material.lightMap = material.emissiveMap;
    const plaster = /^Facades/.test(material.name);
    material.lightMapIntensity = plaster ? 1.18 : 1.02;
    const tint = material.color;
    if (plaster) tint.setRGB(0.30, 0.365, 0.41);
    else if (/^Terracotta/.test(material.name)) tint.setRGB(0.21, 0.255, 0.265);
    else if (/^Paving Plaza/.test(material.name)) tint.setRGB(0.30, 0.375, 0.41);
    else if (/^Paving Shops/.test(material.name)) tint.setRGB(0.33, 0.395, 0.415);
    else if (/Bases/.test(material.name)) tint.setRGB(0.32, 0.335, 0.30);
    material.emissiveMap = null;
    material.emissive.set(0);
    material.aoMapIntensity = 0.75;
    material.userData.townBake = true;
    patches.push(node);
  });
  if (!patches.length || !originals.size) throw Error('No baked static town surfaces');
  for (const original of [...originals] as any[]) original.visible = false;
  baked.name = 'BAKED_STATIC_TOWN';
  stage.add(baked);
  return { patches: patches.length, replaced: originals.size };
}
