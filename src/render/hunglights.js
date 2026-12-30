// TWO LIGHTS OF WHICH A LEVEL HAS ONE AT MOST, and which hang from what can come down:
// the candle wheel of the Chandlery (fallsview.js) and the great lamp of the lighthouse (greatlamp.js).
import * as THREE from 'three';

/** put up what this map has; returns the great lamp's light, or null. `G` = the level's `great` (its WORKS table) */
export function hungLights(map, G, group, lights) {
  // forty candles on one hoop are the light of the shop, until the rope goes (fallsview.js)
  for (const q of map.bones ?? []) {
    if (q.look !== 'wheel') continue;
    const l = new THREE.PointLight(0xffa850, 190, 20, 2);
    l.position.set(q.at[0], q.at[1] - 2.1, q.at[2]);
    Object.assign(l.userData, { base: 190, bake: 1700, reach: 28, flicker: 'lamp', hangs: q.id }); // (`bake`, `reach`: how it counts in the baked picture)
    group.add(l);
    lights.push(l);
  }
  // the great lamp of the lighthouse (greatlamp.js): its light stands a little under its glass, which would throw a shadow on everything
  let great = null;
  if (G) {
    great = new THREE.PointLight(0xffd890, 200, 26, 2);
    great.position.set(G.x, G.y - 2.1, G.z);
    Object.assign(great.userData, { base: 200, bake: 2600, reach: 30, flicker: 'lamp', gone: { more: 6, least: 0.1 } });
    group.add(great);
    lights.push(great);
  }
  return great;
}
