// Yumuşak birleşen kapsüllerden (işaretli uzaklık alanı) pürüzsüz, kil gibi örgüler üretir.
// İnsan ve hayvan gövdeleri bununla yapılır; her köşe kendi kemiğine yumuşak ağırlıkla bağlanır.
import * as T from 'three';
import { clamp } from '../core/util.js';
const sdCap = (p, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], bb = bx * bx + by * by + bz * bz, h = bb > 1e-9 ? clamp((px * bx + py * by + pz * bz) / bb) : 0; return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
const sdEll = (p, c, r) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
// ilkel: {t:'c',a,b,r,q,bone} kapsül | {t:'e',c,r,bone} elipsoit | cut: kesme düzlemi [nx,ny,nz,d]
const ev = (p, s) => (s.t === 'c' ? sdCap(p, s.a, s.b, s.r, s.q ?? s.r) : sdEll(p, s.c, s.r));
export function polygonize(prims, { k = .03, cell = .02, cuts = [], subs = [] } = {}) {
  let lo = [9, 9, 9], hi = [-9, -9, -9]; const grow = (c, r) => { for (let i = 0; i < 3; i++) { const q = Array.isArray(r) ? r[i] : r; lo[i] = Math.min(lo[i], c[i] - q); hi[i] = Math.max(hi[i], c[i] + q); } };
  for (const s of prims) if (s.t === 'c') { grow(s.a, s.r); grow(s.b, s.q ?? s.r); } else grow(s.c, s.r); lo = lo.map((v) => v - cell * 2 - k * .3); hi = hi.map((v) => v + cell * 2 + k * .3);
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), F = new Float32Array(n[0] * n[1] * n[2]), p = [0, 0, 0];
  const field = (q) => { let d = 1e3; for (const s of prims) { const e = ev(q, s); if (d === 1e3) d = e; else { const kk = s.k ?? k, h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.min(d, e) - h * h * kk * .25; } } for (const c of cuts) d = Math.max(d, q[0] * c[0] + q[1] * c[1] + q[2] * c[2] - c[3]); for (const s of subs) d = Math.max(d, -ev(q, s)); return d; };
  const at = (i, j, l) => (l * n[1] + j) * n[0] + i; for (let l = 0; l < n[2]; l++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { p[0] = lo[0] + i * cell; p[1] = lo[1] + j * cell; p[2] = lo[2] + l * cell; F[at(i, j, l)] = field(p); }
  const V = [], idx = new Int32Array(F.length).fill(-1), I = [];
  for (let l = 0; l < n[2] - 1; l++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const g = (a, b, d) => F[at(i + a, j + b, l + d)];
    for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, A = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], B = A.slice(); B[ax] = 1; const f0 = g(...A), f1 = g(...B); if ((f0 < 0) !== (f1 < 0)) { const t = f0 / (f0 - f1); c++; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; } }
    if (c) { idx[at(i, j, l)] = V.length; V.push([lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (l + z / c) * cell]); }
  }
  for (let l = 1; l < n[2] - 1; l++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const f0 = F[at(i, j, l)] < 0; const q = (a, b, c, d, fl) => { a = idx[a]; b = idx[b]; c = idx[c]; d = idx[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    if (f0 !== F[at(i + 1, j, l)] < 0) q(at(i, j - 1, l - 1), at(i, j, l - 1), at(i, j, l), at(i, j - 1, l), f0);
    if (f0 !== F[at(i, j + 1, l)] < 0) q(at(i - 1, j, l - 1), at(i - 1, j, l), at(i, j, l), at(i, j, l - 1), f0);
    if (f0 !== F[at(i, j, l + 1)] < 0) q(at(i - 1, j - 1, l), at(i, j - 1, l), at(i, j, l), at(i - 1, j, l), f0);
  }
  const e = cell * .6, N = V.map((v) => { const g = [0, 1, 2].map((a) => { const A = v.slice(), B = v.slice(); A[a] += e; B[a] -= e; return field(A) - field(B); }), l = Math.hypot(...g) || 1; return g.map((q) => q / l); });
  return { V, N, I };
}
// Birden çok renk grubunu tek derili geometride toplar. grup: {prims, pal, shade?, k, cell, cuts}
export function skinned(groups, extra = []) {
  const P = [], N = [], C = [], M = [], J = [], W = [], I = [];
  for (const g of groups) {
    const { V, N: Nn, I: Ii } = polygonize(g.prims, g), base = P.length / 3;
    V.forEach((v, i) => {
      P.push(...v); N.push(...Nn[i]); C.push(g.pal / 255, g.shade ? g.shade(v, Nn[i]) : 1, g.blush ? clamp(g.blush(v)) : 0); M.push(g.kind ?? 3, 0, g.gloss ?? 0, g.ao ? g.ao(v, Nn[i]) : 1);
      const d = new Map(); for (const s of g.prims) { const e = ev(v, s); if (!d.has(s.bone) || d.get(s.bone) > e) d.set(s.bone, e); } const L = [...d].sort((a, b) => a[1] - b[1]).slice(0, 4), m = L[0][1], w = L.map((q) => Math.exp(-(q[1] - m) * (g.stiff ?? 55))), t = w.reduce((a, b) => a + b, 0); for (let q = 0; q < 4; q++) { J.push(L[q] ? L[q][0] : 0); W.push(L[q] ? w[q] / t : 0); }
    }); for (const i of Ii) I.push(base + i);
  }
  for (const x of extra) { // hazır GB parçaları: {geo, bone, pal}
    const base = P.length / 3, g = x.geo, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.aCol, m = g.attributes.aMat; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(x.pal / 255, x.keep ? c.getY(i) : x.shade ?? 1, 0); M.push(m.getX(i), m.getY(i), m.getZ(i), 1); J.push(x.bone, 0, 0, 0); W.push(1, 0, 0, 0); } const ix = g.index; for (let i = 0; i < ix.count; i++) I.push(base + ix.getX(i));
  }
  const o = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); o.setAttribute('position', f(P, 3)); o.setAttribute('normal', f(N, 3)); o.setAttribute('aCol', f(C, 3)); o.setAttribute('aMat', f(M, 4)); o.setAttribute('skinIndex', new T.Uint16BufferAttribute(J, 4)); o.setAttribute('skinWeight', f(W, 4)); o.setIndex(I); o.computeBoundingSphere(); o.boundingSphere.radius *= 1.6; o.userData.shared = true; return o;
}
