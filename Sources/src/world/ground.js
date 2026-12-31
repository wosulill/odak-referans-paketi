// Zemin haritaları: patika aşınması, gölge/kapalılık, çimsiz alan, taş döşeme ve gece ışıması.
import * as T from 'three';
import { clamp, smooth } from '../core/util.js';
import { U } from '../core/shared.js';
export const X0 = -34, Z0 = -34, SZ = 64;
const G = 512, W = 256, L = 256;
const g = new Uint8Array(G * G * 4), wear = new Uint8Array(W * W), wearF = new Float32Array(W * W), lamp = new Uint8Array(L * L * 4);
const tex = (d, n, f) => { const t = new T.DataTexture(d, n, n, f, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const tG = tex(g, G, T.RGBAFormat), tW = tex(wear, W, T.RedFormat), tL = tex(lamp, L, T.RGBAFormat);
U.uGround.value = tG; U.uWear.value = tW; U.uLightMap.value = tL; U.uMapRect.value.set(X0, Z0, 1 / SZ, 1 / SZ);
// kanal: 0 taş döşeme, 1 gölge, 2 çimsiz, 3 nem/toprak
let statics = null;
export function stamp(ch, x, z, r, k, { soft = .6, hx = 0, hz = 0, rot = 0, mode = 'max' } = {}) {
  const q = G / SZ, R = r + Math.max(hx, hz) * 1.45, i0 = Math.max(0, Math.floor((x - R - X0) * q)), i1 = Math.min(G - 1, Math.ceil((x + R - X0) * q)), j0 = Math.max(0, Math.floor((z - R - Z0) * q)), j1 = Math.min(G - 1, Math.ceil((z + R - Z0) * q)), c = Math.cos(rot), s = Math.sin(rot);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let dx = i / q + X0 - x, dz = j / q + Z0 - z; if (hx || hz) { const a = Math.abs(dx * c - dz * s) - hx, b = Math.abs(dx * s + dz * c) - hz; dx = Math.max(0, a); dz = Math.max(0, b); }
    const d = Math.hypot(dx, dz) / r; if (d >= 1) continue; const v = 255 * k * (1 - smooth(1 - soft, 1, d)), o = (j * G + i) * 4 + ch;
    g[o] = mode === 'max' ? Math.max(g[o], v) : clamp(g[o] + v, 0, 255);
  }
}
export const ground = {
  freeze() { statics = g.slice(); }, reset() { if (statics) g.set(statics); }, upload() { tG.needsUpdate = true; },
  maskAt(x, z, ch) { const i = clamp(Math.floor((x - X0) / SZ * G), 0, G - 1), j = clamp(Math.floor((z - Z0) / SZ * G), 0, G - 1); return g[(j * G + i) * 4 + ch] / 255; },
};
// --- patikalar: her adım çimi biraz ezer
let dirty = false, tUp = 0;
export function tread(x, z, k) {
  const q = W / SZ, u = (x - X0) * q - .5, v = (z - Z0) * q - .5, i = Math.floor(u), j = Math.floor(v);
  for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= W) continue; const d = Math.hypot(ii - u, jj - v); if (d > 1.75) continue; const o = jj * W + ii; wearF[o] = Math.min(1, wearF[o] + k * (1 - d / 1.75) * (1.05 - wearF[o])); }
  dirty = true;
}
export const wearAt = (x, z) => { const i = Math.floor((x - X0) / SZ * W), j = Math.floor((z - Z0) / SZ * W); return i < 0 || j < 0 || i >= W || j >= W ? 0 : wearF[j * W + i]; };
export function tickWear(dt, regrow) {
  tUp += dt; if (tUp < .45) return; if (regrow) { for (let i = 0; i < wearF.length; i++) if (wearF[i] > 0) wearF[i] = Math.max(0, wearF[i] - regrow * tUp); dirty = true; } tUp = 0;
  if (!dirty) return; for (let i = 0; i < wearF.length; i++) wear[i] = wearF[i] * 255; tW.needsUpdate = true; dirty = false;
}
export function clearWear() { wearF.fill(0); wear.fill(0); tW.needsUpdate = true; }
export function packWear() { // 4 bit + koşu uzunluğu, base64
  const o = []; let last = -1, n = 0; const push = () => { while (n > 0) { const m = Math.min(16, n); o.push((last << 4) | (m - 1)); n -= m; } };
  for (let i = 0; i < wearF.length; i++) { const v = Math.round(wearF[i] * 15); if (v !== last) { push(); last = v; n = 1; } else n++; } push(); let s = ''; for (const b of o) s += String.fromCharCode(b); return btoa(s);
}
export function unpackWear(b64) { try { const s = atob(b64); let p = 0; for (let i = 0; i < s.length; i++) { const b = s.charCodeAt(i), v = (b >> 4) / 15, m = (b & 15) + 1; for (let k = 0; k < m && p < wearF.length; k++) wearF[p++] = v; } dirty = true; tUp = 9; } catch { /* bozuk kayıt */ } }
// --- gece ışıması
export function drawLamps(list) {
  const acc = new Float32Array(L * L * 3), q = L / SZ;
  for (const { x, z, r, c, k = 1 } of list) {
    const i0 = Math.max(0, Math.floor((x - r - X0) * q)), i1 = Math.min(L - 1, Math.ceil((x + r - X0) * q)), j0 = Math.max(0, Math.floor((z - r - Z0) * q)), j1 = Math.min(L - 1, Math.ceil((z + r - Z0) * q));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + .5) / q + X0 - x, (j + .5) / q + Z0 - z) / r; if (d >= 1) continue; const f = (1 - d) * (1 - d) / (1 + d * d * 5) * k, o = (j * L + i) * 3; acc[o] += c[0] * f; acc[o + 1] += c[1] * f; acc[o + 2] += c[2] * f; }
  }
  for (let i = 0; i < L * L; i++) for (let c = 0; c < 3; c++) lamp[i * 4 + c] = 255 * Math.sqrt(Math.min(1, acc[i * 3 + c])); // karekök: karanlıkta ince geçiş
  tL.needsUpdate = true;
}
