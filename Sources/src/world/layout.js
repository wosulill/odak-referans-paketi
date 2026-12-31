// Vadinin değişmeyen biçimi. Orijinal oyundaki nehir ve ağaç yerleşimi aynen korunur,
// yalnız ölçek 1,5 katına çıkar: insanlar evlere göre doğru boyda dursun diye.
import { smooth, fbm, clamp, lerp, rng } from '../core/util.js';
export const S = 1.5;
export const riverX = (z) => S * (-5 + 1.45 * Math.sin((z / S) * .55));
export const riverSlope = (z) => 1.45 * .55 * Math.cos((z / S) * .55);
// Suyun yarı genişliği: söğüdün önünde küçük bir gölcük açılır.
export const riverHalf = (z) => 2.05 + 1.15 * Math.exp(-Math.pow((z + 8.2) / 3.6, 2)) + .3 * Math.sin(z * .23 + 1.7);
export const WATER = -.24;
export const CLIFF_Z = -33;
export const WILLOW = { x: -3.15, z: -7.2 };
export const FIRE = { x: 0, z: 0 };
// Nehir ekseninden dik uzaklık
export function riverDist(x, z) {
  const s = riverSlope(z);
  return Math.abs(x - riverX(z)) / Math.sqrt(1 + s * s);
}
const cliffStep = (x, z) => {
  const zz = z + 3.2 * (fbm(x * .11 + 3, 7, 3) - .5) * 2 + .0032 * x * x * .35;
  return smooth(CLIFF_Z + 1.1, CLIFF_Z - 1.6, zz);
};
export const waterLevel = (z) => WATER + 7.4 * smooth(CLIFF_Z + .5, CLIFF_Z - 1.6, z);
export function heightAt(x, z) {
  const d = riverDist(x, z), half = riverHalf(z);
  const land = smooth(half * .2, half + 1.05, d);
  const meadow = (fbm(x * .085 + 11, z * .085 + 5, 3) - .5) * .85 * smooth(half + .6, half + 5, d);
  const camp = smooth(1.6, 5.5, Math.hypot(x, z));
  let h = lerp(-1.12, 0, land) + meadow * camp;
  // kıyıdan uzaklaştıkça tepeler
  const r = Math.hypot(x * .92, z * (z > 0 ? .8 : 1));
  const hill = smooth(24, 78, r);
  const away = 1 - Math.exp(-Math.pow(d / 17, 2));
  h += hill * away * (7 + 15 * fbm(x * .028 + 2, z * .028 + 9, 4)) * 1.05;
  // batı sırtı biraz daha dik
  h += smooth(-20, -40, x) * 2.2 * fbm(x * .06, z * .06 + 31, 3) * away;
  h += cliffStep(x, z) * (7.4 + 1.4 * (fbm(x * .12, z * .12, 3) - .5));
  return h;
}
export function normalAt(x, z, e = .25) {
  const a = heightAt(x - e, z) - heightAt(x + e, z), b = heightAt(x, z - e) - heightAt(x, z + e);
  const l = Math.hypot(a, 2 * e, b); return [a / l, (2 * e) / l, b / l];
}
// Orijinal oyunun 269 ağacı, aynı rastgele diziyle, aynı sırada: eski kayıtların kesim listesi de geçerli kalır.
export function originalTrees() {
  let seed = 53; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const riv = (z) => -5 + 1.45 * Math.sin(z * .55), out = [];
  for (let i = -100; i < 100; i++) if (rand() < .55) { rand(); rand(); }
  for (let i = 0; i < 660; i++) {
    const x = rand() * 40 - 20, z = rand() * 36 - 18, s = .55 + rand() * .8;
    if (Math.abs(x - riv(z)) < 1.8 || Math.hypot(x * .89, z) < 7.4 || out.some((t) => Math.hypot(x - t.ox, z - t.oz) < 1.12)) continue;
    const kind = rand() < .68 ? 0 : rand() < .6 ? 1 : 2;
    out.push({ ox: x, oz: z, x: x * S, z: z * S, s, kind });
  }
  return out;
}
// Batı yakasındaki ikinci açıklık: köprü kurulunca ulaşılır.
export const WEST = { x: -20, z: 3.5, r: 7.2 };
export function inWest(x, z) { return Math.hypot((x - WEST.x) * .92, z - WEST.z) < WEST.r; }
export const BOUNDS = { x0: -30, x1: 26, z0: -26, z1: 24 };
