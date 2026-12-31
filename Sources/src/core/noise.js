// Tüm gölgelendiricilerin paylaştığı döşenebilir doku:
// R: yumuşak bulut, G: ince benek, B: ahşap damarı / fırça izi, A: hücre (taş, sıva çatlağı)
import * as T from 'three';
import { rng } from './util.js';
export function makeNoise(size = 256) {
  const N = size, out = new Uint8Array(N * N * 4), R = rng(91);
  const lat = (per) => { const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R(); return g; };
  const samp = (g, px, py, u, v) => {
    const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = (i, j) => g[((j % py) + py) % py * px + (((i % px) + px) % px)];
    return (a(xi, yi) * (1 - fx) + a(xi + 1, yi) * fx) * (1 - fy) + (a(xi, yi + 1) * (1 - fx) + a(xi + 1, yi + 1) * fx) * fy;
  };
  const mk = (px, py) => { const g = new Float32Array(px * py); for (let i = 0; i < g.length; i++) g[i] = R(); return (u, v) => samp(g, px, py, u, v); };
  const A = [4, 8, 16, 32].map((p) => mk(p, p)), B = [16, 32, 64, 128].map((p) => mk(p, p));
  const C = [mk(3, 40), mk(6, 90), mk(12, 128), mk(4, 4)];
  const pts = []; const cells = 9; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + .15 + .7 * R()) / cells, (j + .15 + .7 * R()) / cells]);
  const norm = [[9, -9], [9, -9], [9, -9], [9, -9]], tmp = new Float32Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, k = (j * N + i) * 4;
    const r = A[0](u, v) * .52 + A[1](u, v) * .26 + A[2](u, v) * .14 + A[3](u, v) * .08;
    const g = B[0](u, v) * .4 + B[1](u, v) * .28 + B[2](u, v) * .2 + B[3](u, v) * .12;
    const w = C[3](u, v) * .06, b = C[0](u, v + w) * .4 + C[1](u, v + w) * .36 + C[2](u, v + w) * .24;
    let d1 = 9, d2 = 9; const ci = Math.floor(u * cells), cj = Math.floor(v * cells);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const p = pts[((cj + y + cells) % cells) * cells + ((ci + x + cells) % cells)];
      let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); if (dx > .5) dx = 1 - dx; if (dy > .5) dy = 1 - dy;
      const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const val = [r, g, b, Math.min(1, (d2 - d1) * cells * 1.5)];
    for (let c = 0; c < 4; c++) { tmp[k + c] = val[c]; norm[c][0] = Math.min(norm[c][0], val[c]); norm[c][1] = Math.max(norm[c][1], val[c]); }
  }
  for (let k = 0; k < tmp.length; k++) { const c = k & 3; out[k] = 255 * (tmp[k] - norm[c][0]) / (norm[c][1] - norm[c][0]); }
  const t = new T.DataTexture(out, N, N, T.RGBAFormat, T.UnsignedByteType);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  t.userData = { data: out, size: N };
  return t;
}
