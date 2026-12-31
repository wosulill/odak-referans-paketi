// Parça parça geometri kurucusu. Her çağrı bir "parça"dır: merkezi ve doğuş sırası kaydedilir,
// böylece bir bina tek örgü olarak çizilirken inşaat sırasında taş taş, kiremit kiremit belirir.
import * as T from 'three';
import { rng, lerp, TAU, clamp } from './util.js';
const _c = new T.Color(), _v = new T.Vector3(), _n = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(1, 1, 1), _p = new T.Vector3(), _nm = new T.Matrix3();
export const K = { wood: 0, plaster: 1, stone: 2, cloth: 3, glass: 4, plain: 5, tile: 6 };
const colCache = new Map();
export const lin = (hex) => { let c = colCache.get(hex); if (!c) { _c.set(hex); c = [_c.r, _c.g, _c.b]; colCache.set(hex, c); } return c; };
export class GB {
  constructor(seed = 1) {
    this.P = []; this.N = []; this.C = []; this.M = []; this.I = []; this.parts = [];
    this.R = rng(seed); this.mat = new T.Matrix4(); this.stack = []; this.st = 0; this.cur = null; this.weights = {};
    this.d = { c: '#ffffff', k: K.plain, j: 0, glow: 0, gloss: 0, ao: 1 };
    this.groundAO = true;
  }
  // dönüşüm yığını
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.mat.clone()); _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
    this.mat.multiply(_m.compose(_p.set(x, y, z), _q, typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s))); return this;
  }
  end() { this.mat.copy(this.stack.pop()); return this; }
  in(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) { this.at(x, y, z, ry, rx, rz, s); fn(this); return this.end(); }
  set(o) { Object.assign(this.d, o); return this; }
  stage(k, weight) { this.st = k; if (weight) this.weights[k] = weight; return this; }
  open() { if (this.cur) { this.cur.depth++; return; } this.cur = { depth: 0, v0: this.P.length / 3, st: this.st, seq: this.parts.length }; }
  close() { if (this.cur.depth) { this.cur.depth--; return; } this.cur.v1 = this.P.length / 3; if (this.cur.v1 > this.cur.v0) this.parts.push(this.cur); this.cur = null; }
  group(fn) { this.open(); fn(this); this.close(); return this; }
  _style(o) {
    const a = { ...this.d, ...o }; if (a.raw) { a.rgb = a.raw; return a; } const c = lin(a.c), j = a.j ? (this.R() - .5) * 2 * a.j : 0, h = a.j ? (this.R() - .5) * a.j * .45 : 0;
    a.rgb = [Math.max(0, c[0] * (1 + j + h)), Math.max(0, c[1] * (1 + j)), Math.max(0, c[2] * (1 + j - h))]; return a;
  }
  _vert(x, y, z, nx, ny, nz, a, shade = 1) {
    _v.set(x, y, z).applyMatrix4(this.mat); _n.set(nx, ny, nz).applyMatrix3(_nm).normalize();
    this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z);
    const g = this.groundAO ? lerp(.62, 1, clamp((_v.y + .05) / .45)) : 1;
    this.C.push(a.rgb[0] * shade, a.rgb[1] * shade, a.rgb[2] * shade); this.M.push(a.k, a.glow, a.gloss, a.ao * g);
    return this.P.length / 3 - 1;
  }
  _begin(o) { this.open(); _nm.getNormalMatrix(this.mat); return this._style(o); }
  // pahlı kutu; tx,tz: üst yüzün daralması
  box(x, y, z, w, h, d, o = {}) {
    this.at(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const a = this._begin(o), W = w / 2, H = h / 2, D = d / 2, tx = o.tx ?? 1, tz = o.tz ?? 1;
    const b = Math.min(o.b ?? .018, W * .45, H * .45, D * .45);
    const X = (sy) => (sy > 0 ? tx : 1), Z = (sy) => (sy > 0 ? tz : 1);
    if (b <= .0005) {
      const f = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      for (const n of f) {
        const u = n[0] ? [0, 1, 0] : [1, 0, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], id = [];
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [n[0] + u[0] * i + v[0] * j, n[1] + u[1] * i + v[1] * j, n[2] + u[2] * i + v[2] * j]; id.push(this._vert(q[0] * W * X(q[1]), q[1] * H, q[2] * D * Z(q[1]), ...n, a)); }
        this.I.push(id[0], id[1], id[2], id[0], id[2], id[3]);
      }
    } else {
      // 8 köşe × 3 yüz normalli köşe: düz yüzler + pah şeritleri + köşe üçgenleri
      const id = {}; const k = (sx, sy, sz, f) => (sx + 1) * 27 + (sy + 1) * 9 + (sz + 1) * 3 + f;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let f = 0; f < 3; f++) {
        const n = [f === 0 ? sx : 0, f === 1 ? sy : 0, f === 2 ? sz : 0];
        const px = sx * (W * X(sy) - (f === 0 ? 0 : b)), py = sy * (H - (f === 1 ? 0 : b)), pz = sz * (D * Z(sy) - (f === 2 ? 0 : b));
        id[k(sx, sy, sz, f)] = this._vert(px, py, pz, n[0] + sx * .12, n[1] + sy * .12, n[2] + sz * .12, a, f === 1 ? 1 : 1);
      }
      const q = (A, B, C, D2, flip) => (flip ? this.I.push(A, C, B, A, D2, C) : this.I.push(A, B, C, A, C, D2));
      for (const s of [-1, 1]) {
        q(id[k(s, -1, -1, 0)], id[k(s, 1, -1, 0)], id[k(s, 1, 1, 0)], id[k(s, -1, 1, 0)], s < 0);
        q(id[k(-1, s, -1, 1)], id[k(-1, s, 1, 1)], id[k(1, s, 1, 1)], id[k(1, s, -1, 1)], s < 0);
        q(id[k(-1, -1, s, 2)], id[k(1, -1, s, 2)], id[k(1, 1, s, 2)], id[k(-1, 1, s, 2)], s < 0);
      }
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        q(id[k(s, t, -1, 0)], id[k(s, t, -1, 1)], id[k(s, t, 1, 1)], id[k(s, t, 1, 0)], s * t < 0);
        q(id[k(-1, s, t, 1)], id[k(-1, s, t, 2)], id[k(1, s, t, 2)], id[k(1, s, t, 1)], s * t < 0);
        q(id[k(s, -1, t, 2)], id[k(s, -1, t, 0)], id[k(s, 1, t, 0)], id[k(s, 1, t, 2)], s * t < 0);
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const A = id[k(sx, sy, sz, 0)], B = id[k(sx, sy, sz, 1)], C = id[k(sx, sy, sz, 2)]; sx * sy * sz > 0 ? this.I.push(A, B, C) : this.I.push(A, C, B); }
    }
    this.close(); return this.end();
  }
  // iki nokta arasında kiriş
  beam(A, B, w, d, o = {}) {
    const dir = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = dir.length(); dir.normalize();
    const m = new T.Matrix4(), up = Math.abs(dir.y) > .95 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), x = dir.clone(), z = x.clone().cross(up).normalize(), y = z.clone().cross(x);
    m.makeBasis(x, y, z).setPosition((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
    this.stack.push(this.mat.clone()); this.mat.multiply(m); this.box(0, 0, 0, L, w, d, o); return this.end();
  }
  // dönel yüzey: profil [[r,y],...]
  lathe(x, y, z, prof, seg = 10, o = {}) {
    this.at(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const a = this._begin(o), rows = [], arc = o.arc ?? TAU, full = arc >= TAU - .001;
    const sq = o.sq || 1;
    for (let i = 0; i < prof.length; i++) {
      const [r, py, sh = 1] = prof[i], A = prof[Math.max(0, i - 1)], B = prof[Math.min(prof.length - 1, i + 1)];
      let nr = B[1] - A[1], ny = -(B[0] - A[0]); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; const row = [];
      for (let j = 0; j <= seg; j++) { const t = (o.a0 || 0) + (j / seg) * arc, c = Math.cos(t), s = Math.sin(t), w = o.wob ? 1 + (this.R() - .5) * o.wob * (full && j === seg ? 0 : 1) : 1; row.push(this._vert(c * r * w, py, s * r * w * sq, c * nr, ny, s * nr, a, sh)); }
      rows.push(row);
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; this.I.push(A, D, C, A, C, B); }
    this.close(); return this.end();
  }
  cyl(x, y, z, r0, r1, h, seg = 10, o = {}) {
    const H = h / 2, b = o.b ?? Math.min(.02, h * .2, Math.max(r0, r1) * .3), pr = [];
    if (!o.open) pr.push([0, -H], [Math.max(0, r0 - b), -H]); pr.push([r0, -H + b], [r1, H - b]); if (!o.open) pr.push([Math.max(0, r1 - b), H], [0, H]);
    // düz kapaklar için profil köşelerini ikile
    const p2 = []; for (let i = 0; i < pr.length; i++) { p2.push(pr[i]); }
    return this.lathe(x, y, z, p2, seg, o);
  }
  ball(x, y, z, rx, ry = rx, rz = rx, o = {}) {
    const det = o.det ?? 1, g = ico(det); this.at(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const a = this._begin(o), base = this.P.length / 3, R = this.R, ns = o.rough || 0, sd = R() * 99;
    const pos = g.v.map((p) => { const k = ns ? 1 + (Math.sin(p[0] * 3.1 + sd) * Math.cos(p[1] * 2.7 + sd * 1.7) * Math.sin(p[2] * 3.3 - sd) + (R() - .5) * .7) * ns : 1; return [p[0] * rx * k, p[1] * ry * k, p[2] * rz * k]; });
    if (o.flat) {
      for (const f of g.f) { const [A, B, C] = f.map((i) => pos[i]); const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); const nn = [nx / l, ny / l, nz / l]; const s = o.top && nn[1] > .45 ? 0 : 1; const st = s ? a : { ...a, rgb: lin(o.top).map((q) => q * (.85 + .3 * R())) }; this.I.push(...[A, B, C].map((p) => { const L = Math.hypot(...p) || 1; return this._vert(...p, nn[0] + .35 * p[0] / L, nn[1] + .35 * p[1] / L, nn[2] + .35 * p[2] / L, st); })); }
    } else { g.v.forEach((p, i) => this._vert(...pos[i], p[0] / rx, p[1] / ry, p[2] / rz, a)); for (const f of g.f) this.I.push(base + f[0], base + f[1], base + f[2]); }
    this.close(); return this.end();
  }
  tube(pts, rad, seg = 6, o = {}) {
    const a = this._begin(o), n = pts.length, V = pts.map((p) => new T.Vector3(...p)), rows = []; let u = new T.Vector3(1, 0, 0), tan = new T.Vector3();
    const rr = (i) => (typeof rad === 'number' ? rad : typeof rad === 'function' ? rad(i / (n - 1)) : rad[i]);
    for (let i = 0; i < n; i++) {
      tan.copy(V[Math.min(n - 1, i + 1)]).sub(V[Math.max(0, i - 1)]).normalize(); if (i === 0 && Math.abs(tan.x) > .9) u.set(0, 0, 1);
      u.sub(tan.clone().multiplyScalar(u.dot(tan))).normalize(); const w = tan.clone().cross(u), r = rr(i), row = [];
      for (let j = 0; j <= seg; j++) { const t = (j / seg) * TAU, c = Math.cos(t), s = Math.sin(t), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; row.push(this._vert(V[i].x + nx * r, V[i].y + ny * r, V[i].z + nz * r, nx, ny, nz, a)); }
      rows.push(row);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; this.I.push(A, B, C, A, C, D); }
    if (o.caps !== false) for (const [row, s] of [[rows[0], -1], [rows[n - 1], 1]]) { const c = s < 0 ? V[0] : V[n - 1]; tan.copy(V[s < 0 ? 0 : n - 1]).sub(V[s < 0 ? 1 : n - 2]).normalize(); const ci = this._vert(c.x, c.y, c.z, tan.x, tan.y, tan.z, a); for (let j = 0; j < seg; j++) s > 0 ? this.I.push(ci, row[j], row[j + 1]) : this.I.push(ci, row[j + 1], row[j]); }
    this.close(); return this;
  }
  // çokgeni (x,y) derinlik boyunca uzat; dışbükey ya da yıldız biçimli
  prism(pts, z0, z1, o = {}) {
    const a = this._begin(o), n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; } if (area < 0) pts = [...pts].reverse();
    const sh = T.ShapeUtils.triangulateShape(pts.map((p) => new T.Vector2(p[0], p[1])), []);
    for (const [z, s] of [[z1, 1], [z0, -1]]) { const b = pts.map((p) => this._vert(p[0], p[1], z, 0, 0, s, a)); for (const f of sh) s > 0 ? this.I.push(b[f[0]], b[f[1]], b[f[2]]) : this.I.push(b[f[0]], b[f[2]], b[f[1]]); }
    if (!o.noSide) for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], nx = q[1] - p[1], ny = p[0] - q[0], l = Math.hypot(nx, ny) || 1; const A = this._vert(p[0], p[1], z1, nx / l, ny / l, 0, a), B = this._vert(p[0], p[1], z0, nx / l, ny / l, 0, a), C = this._vert(q[0], q[1], z0, nx / l, ny / l, 0, a), D = this._vert(q[0], q[1], z1, nx / l, ny / l, 0, a); this.I.push(A, B, C, A, C, D); }
    this.close(); return this;
  }
  // iki yüzlü ince yüzey: f(u,v) -> [x,y,z], renk fonksiyonu isteğe bağlı
  sheet(f, nu, nv, o = {}) {
    const a = this._begin(o), e = .01, g = []; const P = (u, v) => new T.Vector3(...f(u, v));
    for (const s of [1, -1]) {
      const off = this.P.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = P(u, v), du = P(Math.min(1, u + e), v).sub(P(Math.max(0, u - e), v)), dv = P(u, Math.min(1, v + e)).sub(P(u, Math.max(0, v - e))), n = du.cross(dv).normalize().multiplyScalar(s);
        if (o.tint) a.rgb = o.tint(u, v); this._vert(p.x + n.x * .004, p.y + n.y * .004, p.z + n.z * .004, n.x, n.y, n.z, a);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = off + j * (nu + 1) + i, B = A + 1, C = B + nu + 1, D = A + nu + 1; s > 0 ? this.I.push(A, B, C, A, C, D) : this.I.push(A, C, B, A, D, C); }
      if (o.single) break;
    }
    this.close(); return this;
  }
  build({ births = true } = {}) {
    const g = new T.BufferGeometry(), nv = this.P.length / 3;
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    const N = new Int8Array(nv * 4), M = new Float32Array(this.M); for (let i = 0; i < nv; i++) { N[i * 4] = this.N[i * 3] * 127; N[i * 4 + 1] = this.N[i * 3 + 1] * 127; N[i * 4 + 2] = this.N[i * 3 + 2] * 127; }
    g.setAttribute('normal', new T.BufferAttribute(N, 4, true));
    const C = new Uint16Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.min(65535, this.C[i * 3 + k] * 65535);
    g.setAttribute('aCol', new T.BufferAttribute(C, 4, true)); g.setAttribute('aMat', new T.BufferAttribute(M, 4));
    g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(this.I, 1) : new T.Uint16BufferAttribute(this.I, 1));
    if (births) {
      const st = {}; for (const p of this.parts) (st[p.st] ??= []).push(p); const keys = Object.keys(st).map(Number).sort((a, b) => a - b), tot = keys.reduce((s, k) => s + (this.weights[k] || 1), 0); let acc = 0;
      const V = new Float32Array(nv * 4); this.stageEnds = [];
      for (const k of keys) {
        const w = (this.weights[k] || 1) / tot, L = st[k]; L.forEach((p, i) => {
          let x = 0, y = 0, z = 0; const n = p.v1 - p.v0; for (let q = p.v0; q < p.v1; q++) { x += this.P[q * 3]; y += this.P[q * 3 + 1]; z += this.P[q * 3 + 2]; } x /= n; y /= n; z /= n; p.piv = [x, y, z]; p.birth = acc + w * (L.length > 1 ? i / (L.length - 1) : .5) * .98;
          for (let q = p.v0; q < p.v1; q++) { V[q * 4] = x; V[q * 4 + 1] = y; V[q * 4 + 2] = z; V[q * 4 + 3] = p.birth; }
        }); acc += w; this.stageEnds.push(acc);
      }
      g.setAttribute('aPiv', new T.BufferAttribute(V, 4));
    }
    g.computeBoundingSphere(); g.boundingSphere.radius += .6; return g;
  }
}
const icoCache = {};
export function ico(det) {
  if (icoCache[det]) return icoCache[det]; const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, v = [], f = [], map = new Map();
  const id = (i) => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(4)).join(); if (!map.has(k)) { map.set(k, v.length); v.push([p.getX(i), p.getY(i), p.getZ(i)]); } return map.get(k); };
  for (let i = 0; i < p.count; i += 3) f.push([id(i), id(i + 1), id(i + 2)]); return (icoCache[det] = { v, f });
}
