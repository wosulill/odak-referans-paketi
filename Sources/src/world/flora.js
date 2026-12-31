// Vadinin bitki örtüsü: orijinal 269 ağaç + uzak orman, çim, çiçek öbekleri, kayalar, saz ve nilüferler.
import * as T from 'three';
import { originalTrees, heightAt, riverDist, riverHalf, riverX, WATER, WILLOW, WEST, inWest, S, CLIFF_Z } from './layout.js';
import { forestAt, GRASSFN } from './terrain.js';
import { Grove, broadleaf, pine, poplar, bush, leafMat } from './foliage.js';
import { rng, TAU, lerp, clamp, smooth, fbm, vnoise } from '../core/util.js';
import { solid, shader, mesh, COMMON, WINDFN, LIGHT, Q } from '../core/materials.js';
import { GB, K, lin } from '../core/geo.js';
import { stamp, ground } from './ground.js';
import { foamAt } from './water.js';

export const trees = []; // etkileşimli ağaçlar (orijinal sıra)
const sphere = (m) => { const s = new T.Sphere(new T.Vector3(0, m.h * .5, 0), m.h * .72 + m.r * .45); m.leaf.boundingSphere = s; };
export function plantForest(scene, { far = 1 } = {}) {
  const wood = solid({ sway: [.2, .10] }), mPine = leafMat({ evergreen: 1 }), mLeaf = leafMat(), mFruit = leafMat({ bloom: 1 }), R = rng(5);
  const M = (fn, m, n) => { const g = fn; sphere(g); return new Grove(scene, g, n, m, wood); };
  const orig = originalTrees();
  const pines = [M(pine(11, { h: 3.75, r: 1.08, col: '#2f6b45' }), mPine, 90), M(pine(23, { h: 4.3, r: 1.0, tiers: 11, col: '#2a6349' }), mPine, 90), M(pine(37, { h: 3.1, r: 1.12, tiers: 8, col: '#3d7a44' }), mPine, 90)];
  const greens = [M(broadleaf(51, { h: 3.0, r: 1.22, col: '#5f9440' }), mLeaf, 40), M(broadleaf(67, { h: 2.6, r: 1.12, n: 4, col: '#74a24a' }), mFruit, 40), M(poplar(71), mLeaf, 40)];
  const golds = [M(broadleaf(83, { h: 2.9, r: 1.2, col: '#c98a34' }), mLeaf, 40)];
  orig.forEach((t, i) => {
    const y = heightAt(t.x, t.z), ry = R() * TAU, s = t.s * 1.32 + .1; let g, ty;
    if (t.kind === 0) g = pines[Math.floor(R() * 3)]; else if (t.kind === 1) g = greens[[0, 1, 0, 2, 1][Math.floor(R() * 5)]]; else g = golds[0];
    const v = .86 + .28 * R(), h = (R() - .5) * .16; const id = g.add(t.x, y - .04, t.z, s, ry, [v * (1 + h), v, v * (1 - h * .8)], R); ty = g === greens[2] ? 'kavak' : t.kind === 0 ? 'çam' : 'ağaç';
    trees.push({ i, x: t.x, z: t.z, y, s, r: g.leaf.geometry.boundingSphere.radius * s * .5, h: (t.kind ? 2.9 : 3.8) * s, g, id, kind: t.kind, ty, alive: true });
  });
  [...pines, ...greens, ...golds].forEach((g) => g.parts.forEach((p) => { p.frustumCulled = false; }));
  // uzak orman: bölgelere ayrılmış, daha hafif modeller
  const lodP = [() => pine(111, { h: 4.4, r: 1.2, lod: 1, col: '#2b6345' }), () => pine(123, { h: 3.6, r: 1.25, lod: 1, col: '#38733f' })], lodB = () => broadleaf(151, { h: 3.2, r: 1.35, n: 4, cards: 20, lod: 1, col: '#5c9040' }), lodK = () => poplar(171, { lod: 1 });
  const cells = new Map(), step = 2.35 / Math.sqrt(far), P = rng(77);
  for (let z = -74; z < 62; z += step) for (let x = -80; x < 74; x += step) {
    const px = x + (P() - .5) * step * .95, pz = z + (P() - .5) * step * .95, a = P(), b = P(), c = P(); if (px > -30.5 && px < 30.5 && pz > -27.5 && pz < 27.5) continue; const f = forestAt(px, pz); if (a > f * .93) continue; const y = heightAt(px, pz); if (y > 19) continue;
    const kind = b < .60 ? (c < .5 ? 0 : 1) : b < .93 ? 2 : 3, key = `${Math.floor((px + 80) / 40)},${Math.floor((pz + 80) / 40)},${kind}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push([px, y - .1, pz, .85 + .75 * P(), P() * TAU, P()]);
  }
  const base = {}; for (const [key, list] of cells) {
    const k = +key.split(',')[2]; base[k] ??= k < 2 ? lodP[k]() : k === 2 ? lodB() : lodK(); const m0 = base[k], m = { h: m0.h, r: m0.r, leaf: m0.leaf.clone(), wood: null }; sphere(m); const g = new Grove(scene, m, list.length, k < 2 ? mPine : mLeaf, null);
    for (const [x, y, z, s, ry, v] of list) { const q = .82 + .34 * v, au = k === 2 && v > .84; g.add(x, y, z, s, ry, au ? [1.9, 1.05, .5] : [q * (1 + (v - .5) * .2), q, q * (1.06 - v * .16)], P); } g.leaf.computeBoundingSphere(); g.leaf.frustumCulled = true; if (g.leaf.boundingSphere.center.length() > 44) g.leaf.layers.disable(2);
  }
  return { mLeaf, mFruit, mPine, wood };
}
export function stampTrees() { for (const t of trees) if (t.alive) { stamp(1, t.x, t.z, 1.75 * t.s, .62, { soft: .95 }); } stamp(1, WILLOW.x, WILLOW.z, 3.4, .5, { soft: .95 }); }

// --- çim
const gV = /* glsl */`
attribute vec4 aG; attribute vec2 aB; varying vec3 vP, vC; varying vec4 vK; uniform float uGrassH; uniform vec4 uFolk[12];
${COMMON}
${WINDFN}
${GRASSFN}
void main(){
  float r=aG.w, an=r*6.2831*7.; float c=cos(an), s=sin(an); vec2 w=aG.xz; vec4 G=textureLod(uGround,mapUV(w),0.); float wr=textureLod(uWear,mapUV(w),0.).r;
  float n=nz(w*.41+.17).g, rag=(n-.5)*.4; float keep=(1.-smoothstep(.10,.46,wr+rag*.6))*(1.-smoothstep(.25,.5,G.b))*(1.-smoothstep(.2,.5,max(G.r,G.a)+rag));
  float patchy=nz(w*.065+.7).r; float hh=uGrassH*(.55+.75*fract(r*17.))*mix(.62,1.25,smoothstep(.3,.75,patchy))*keep*(1.-.35*G.g);
  vec3 p=position; p.xz*=.75+.25*keep; p.y*=hh; p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c); float t=aB.y;
  float g=gust(w); float bend=t*t*hh*(.06+.85*g)*uWind.z; p.xz+=uWind.xy*bend; p.xz+=vec2(sin(uTime*2.6+w.x*2.+r*9.),cos(uTime*2.2+w.y*2.3))*t*t*.018; p.y-=bend*bend*.5;
  vec3 P=aG.xyz+p; float pr=0.; for(int i=0;i<12;i++){ vec2 d=P.xz-uFolk[i].xy; float l=length(d); float k=smoothstep(uFolk[i].z,0.,l); P.xz+=d/max(l,.05)*k*.10*t; pr=max(pr,k); } P.y=mix(P.y,aG.y+p.y*.35,pr*t);
  vec3 b=grassCol(w,G.g); vec3 tip=mix(b*1.18,b*vec3(1.35,1.30,.85),fract(r*31.)); vec3 col=mix(b*.62,tip,t); col=mix(col,col*vec3(1.12,1.10,.95),g*t*.55);
  float sn=uSnow*(.55+.45*n); col=mix(col,vec3(.82,.88,.96),sn*smoothstep(.1,.8,t)*.86);
  vC=col; vP=P; vK=vec4(t,g,G.g,r); if(hh<.03) P.y-=1.; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const gF = /* glsl */`
varying vec3 vP, vC; varying vec4 vK;
${COMMON}
${LIGHT}
void main(){
  vec3 V=normalize(cameraPosition-vP), N=normalize(vec3(uWind.x*vK.y*.25,1.,uWind.y*vK.y*.25)); float sh=shadowAt(vP+vec3(0.,.04,0.),N)*cloudAt(vP);
  vec3 L=uSunCol*sat((dot(N,uSunDir)+.12)/1.12)*sh+ambientAt(N,(1.-.55*vK.z)*mix(.72,1.,vK.x))+warmAt(vP,N); vec3 c=vC*L;
  float bk=pow(sat(dot(-V,uSunDir)*.5+.55),3.); c+=vC*vC*vec3(2.2,2.2,.8)*uSunCol*bk*sh*vK.x*.65*(1.-uSnow);
  c*=1.-.18*uWet; gl_FragColor=vec4(fogged(c,vP),1.);
}`;
export function makeGrass(scene, density = 13) {
  const blades = 5, P = [], B = [], I = [], R = rng(3);
  for (let b = 0; b < blades; b++) { const a = b / blades * TAU + R(), d = .05 + .10 * R(), cx = Math.cos(a) * d, cz = Math.sin(a) * d, f = a + 1.2 + R(), wx = Math.cos(f) * .024, wz = Math.sin(f) * .024, ln = .05 + .09 * R(), lx = Math.cos(a) * ln, lz = Math.sin(a) * ln, h = .75 + .35 * R(), q = P.length / 3;
    P.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx - wx * .72 + lx * .34, h * .55, cz - wz * .72 + lz * .34, cx + wx * .72 + lx * .34, h * .55, cz + wz * .72 + lz * .34, cx + lx, h, cz + lz); B.push(-1, 0, 1, 0, -1, .55, 1, .55, 0, 1); I.push(q, q + 1, q + 3, q, q + 3, q + 2, q + 2, q + 3, q + 4); }
  const pa = new T.Float32BufferAttribute(P, 3), ba = new T.Float32BufferAttribute(B, 2), un = { uGrassH: { value: .36 } }, m = shader({ v: gV, f: gF, uniforms: un, defines: { SH_TAPS: 1 }, depthF: false, side: T.DoubleSide });
  const C = 8, out = [], X = [-31, 29], Z = [-29, 27];
  for (let z = Z[0]; z < Z[1]; z += C) for (let x = X[0]; x < X[1]; x += C) {
    const A = [], n = density * C * C; for (let k = 0; k < n; k++) { const px = x + R() * C, pz = z + R() * C, d = riverDist(px, pz) - riverHalf(pz), a = R(); if (d < .62 || (d < 1.1 && a > .5)) continue; const f = forestAt(px, pz); if (a < f * .52) continue; const y = heightAt(px, pz); A.push(px, y - .015, pz, R()); } if (!A.length) continue;
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', pa); g.setAttribute('aB', ba); g.setIndex(I); g.setAttribute('aG', new T.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = A.length / 4; g.userData.full = A.length / 4; g.boundingSphere = new T.Sphere(new T.Vector3(x + C / 2, .1, z + C / 2), C * .75 + .5);
    const o = mesh(g, m, { cast: false }); o.name = 'çim'; scene.add(o); out.push(o);
  }
  return { set: (k, h) => { for (const o of out) o.geometry.instanceCount = Math.max(1, Math.floor(o.geometry.userData.full * k)); un.uGrassH.value = h; }, chunks: out };
}
// --- çiçekler: ön kenarda ve kıyıda öbek öbek
const fV = /* glsl */`
attribute vec3 aCol; attribute vec4 aG; attribute vec4 aF; varying vec3 vP, vC; varying vec4 vK; uniform float uBloom2;
${COMMON}
${WINDFN}
uniform sampler2D uGround, uWear;
void main(){ float c=cos(aG.w*6.28), s=sin(aG.w*6.28); vec2 uv=(aG.xz-uMapRect.xy)*uMapRect.zw; vec4 G=textureLod(uGround,uv,0.); float k=(1.-smoothstep(.1,.4,textureLod(uWear,uv,0.).r))*(1.-smoothstep(.15,.4,max(G.b,G.r)))*uBloom2; k*=aF.w;
  vec3 p=position*k; p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c); float g=gust(aG.xz); float h=position.y; p.xz+=uWind.xy*uWind.z*(g*.55-.05)*h*h*1.6*k; p.xz+=vec2(sin(uTime*2.3+aG.x*3.),cos(uTime*1.9+aG.z*3.))*.02*h*k;
  vec3 P=aG.xyz+p; if(k<.05) P.y-=1.; vC=aCol.r>.98&&aCol.g>.98?aF.rgb*(.72+.42*aCol.b):aCol; vC=mix(vC,vec3(.8),uSnow*.6); vP=P; vK=vec4(1.,g,G.g,aG.w); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
export function makeFlowers(scene, count = 2600) {
  const B = new GB(4); B.groundAO = false; const st = '#4d7a2e'; B.lathe(0, 0, 0, [[.008, 0], [.006, .2]], 3, { c: st }); B.sheet((u, v) => [.01 + v * .06, .05 + v * .05 - v * v * .03, (u - .5) * .03 * (1 - v)], 1, 1, { c: st, single: true });
  for (let i = 0; i < 6; i++) { B.at(0, .205, 0, i / 6 * TAU, 0, .38); const a = B._begin({ c: '#ffffff' }); a.rgb = [1, 1, 1]; const v = [[.012, 0, -.012, .2], [.055, .006, -.026, .8], [.072, .004, 0, 1], [.055, .006, .026, .8], [.012, 0, .012, .2]].map((q) => { a.rgb = [1, 1, q[3] * .97]; return B._vert(q[0], q[1], q[2], 0, 1, 0, a); }); B.I.push(v[0], v[2], v[1], v[0], v[3], v[2], v[0], v[4], v[3]); B.close(); B.end(); }
  B.lathe(0, .205, 0, [[.021, 0], [0, .018]], 5, { c: '#f2b632' }); const base = B.build({ births: false });
  const R = rng(14), A = [], F = [], pal = ['#fdf6ea', '#e2402e', '#8f7fe0', '#f4c83c', '#f09ac0', '#7fb2ee'].map(lin); let tries = 0;
  const clump = []; while (clump.length < 74 && tries++ < 4000) { const x = R() * 56 - 29, z = R() * 50 - 25, d = riverDist(x, z) - riverHalf(z), r0 = Math.hypot(x, z); if (d < .9 || r0 < 4.2) continue; const f = forestAt(x, z); const edge = f > .05 && f < .8 ? 1 : d < 2.6 ? .8 : f < .05 ? .22 : .2; if (R() > edge) continue; const c = Math.floor(vnoise(x * .14 + 5, z * .14) * 3.99 + R() * 2.4) % 6; clump.push([x, z, .7 + R() * 1.7, c]); }
  for (let k = 0; k < count; k++) { const c = clump[k % clump.length], a = R() * TAU, d = Math.sqrt(R()) * c[2] * (R() < .85 ? 1 : 1.6), x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d * .8; if (riverDist(x, z) - riverHalf(z) < .7) continue; A.push(x, heightAt(x, z) - .02, z, R()); const q = pal[R() < .9 ? c[3] : Math.floor(R() * 6)], v = .85 + .25 * R(); F.push(q[0] * v, q[1] * v, q[2] * v, .75 + .75 * R()); }
  const g = new T.InstancedBufferGeometry(); for (const n of ['position', 'aCol']) g.setAttribute(n, base.attributes[n]); g.setIndex(base.index); g.setAttribute('aG', new T.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aF', new T.InstancedBufferAttribute(new Float32Array(F), 4)); g.instanceCount = A.length / 4;
  const un = { uBloom2: { value: 1 } }, o = mesh(g, shader({ v: fV, f: gF, uniforms: un, defines: { SH_TAPS: 1 }, depthF: false, side: T.DoubleSide }), { cast: false, cull: false }); o.name = 'çiçekler'; scene.add(o); return { un, clump, mesh: o };
}
// --- kayalar, çalılar, saz, nilüfer, devrik kütük, mantar
export function scatter(scene) {
  const R = rng(29), rockM = solid({ wrap: .1, inject: { FDECL: 'uniform vec3 uGrassA;', FEXTRA: 'float ms=smoothstep(.45,.85,N.y+(nz(vP.xz*.7).r-.5)*.7)*(1.-sn)*step(1.5,kind)*step(kind,2.5); c=mix(c,uGrassA*1.15*L,ms*.75);' } });
  const rocks = []; for (let v = 0; v < 5; v++) { const B = new GB(200 + v); B.groundAO = false; B.set({ k: K.stone, c: ['#8f8c82', '#9a948a', '#84857f', '#a39b8b', '#7f8488'][v], j: .1 }); B.ball(0, .28, 0, .62, .46, .56, { det: v < 2 ? 2 : 1, flat: true, rough: .20 }); if (v % 2) B.ball(.52, .12, .22, .30, .24, .30, { det: 1, flat: true, rough: .22 }); const g = B.build({ births: false }); const m = mesh(g, rockM, { count: 160, reflect: true, cull: false }); m.count = 0; scene.add(m); rocks.push(m); }
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), rock = (x, z, s, sink = .12, sy = 1) => { const m = rocks[Math.floor(R() * 5)]; if (m.count >= 160) return; M.compose(new T.Vector3(x, heightAt(x, z) - sink * s, z), q.setFromEuler(e.set((R() - .5) * .4, R() * TAU, (R() - .5) * .4)), new T.Vector3(s, s * sy, s * (.8 + .4 * R()))); m.setMatrixAt(m.count++, M); m.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < 120; i++) { const z = -29 + R() * 60, sd = i % 2 ? 1 : -1, h = riverHalf(z), d = h + (R() < .7 ? -.05 + R() * .45 : .4 + R() * .5), s = .22 + R() * R() * .85, x = riverX(z) + sd * d * 1.04; if (Math.hypot(x - WILLOW.x, z - WILLOW.z) < 1.6) continue; rock(x, z, s); stamp(1, x, z, s * 1.1, .55, { soft: .9 }); if (d < h + .18) foamAt(x, z, s * .62, .9, 1.6 + s, true); }
  for (const [z, t, s] of [[-14.4, .25, .85], [-13.7, -.1, .55], [6.4, -.34, .75], [7.2, .2, .5], [14.6, .1, .95], [15.3, .5, .6], [-21, -.3, .8], [-25.5, .35, 1.0], [-28.8, -.35, 1.3], [-29.4, .55, 1.1]]) { const x = riverX(z) + t * riverHalf(z); rock(x, z, s * 1.15, -.42 / s * .8, 1.05); foamAt(x, z, s * .62, 1, 3.2, true); }
  for (let i = 0; i < 95; i++) { const x = R() * 66 - 36, z = R() * 58 - 30; if (forestAt(x, z) < .35 || riverDist(x, z) < 5) continue; rock(x, z, .25 + R() * .9, .2); }
  for (let i = 0; i < 26; i++) { const a = riverX(CLIFF_Z) + (R() - .5) * 13, z = CLIFF_Z + 1.6 + R() * 2.6; if (Math.abs(a - riverX(z)) < 2.3) continue; rock(a, z, .7 + R() * 1.3, .1, 1.1); }
  // çalılar ve eğrelti
  const mB = leafMat({ evergreen: .35 }), mF = leafMat({ evergreen: .6 }), sph = (m) => { m.leaf.boundingSphere = new T.Sphere(new T.Vector3(0, .4, 0), 1.2); return m; };
  const bs = [new Grove(scene, sph(bush(301, { r: .52, col: '#4f8a35' })), 200, mB, null), new Grove(scene, sph(bush(317, { r: .44, col: '#6fa03c', n: 2, tile: 2 })), 200, mB, null), new Grove(scene, sph(bush(331, { r: .40, col: '#3f7a45', n: 4, tile: 2, size: .62 })), 200, mF, null)];
  let n = 0, tr = 0; while (n < 250 && tr++ < 5000) { const x = R() * 62 - 32, z = R() * 56 - 29, d = riverDist(x, z) - riverHalf(z); if (d < .9) continue; const f = forestAt(x, z), p = f > .1 && f < .75 ? .85 : f >= .75 ? .28 : d < 2.4 ? .30 : 0; if (R() > p || Math.hypot(x - WILLOW.x, z - WILLOW.z) < 2.2) continue; if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < .55)) continue; const g = bs[Math.floor(R() * 3)], s = .6 + R() * .9, v = .82 + R() * .34; g.add(x, heightAt(x, z) - .06, z, s, R() * TAU, [v * (1 + (R() - .5) * .25), v, v * .9], R); stamp(1, x, z, s * .8, .5, { soft: .95 }); n++; }
  bs.forEach((g) => { g.leaf.frustumCulled = false; g.leaf.layers.disable(2); });
  // saz ve kamış
  const RB = new GB(41); RB.groundAO = false; for (let i = 0; i < 9; i++) { const a = R() * TAU, d = R() * .20, h = .65 + R() * .6, lx = (R() - .5) * .35, lz = (R() - .5) * .35; RB.sheet((u, v) => { const w = .022 * (1 - v * .85); return [Math.cos(a) * d + lx * v * v + (u - .5) * 2 * w * Math.cos(a + 1), h * v, Math.sin(a) * d + lz * v * v + (u - .5) * 2 * w * Math.sin(a + 1)]; }, 1, 3, { c: i % 3 ? '#7f9a45' : '#9aa552', k: K.plain, j: .15 }); if (i % 3 === 0) { const X = Math.cos(a) * d + lx * .8, Z2 = Math.sin(a) * d + lz * .8; RB.tube([[Math.cos(a) * d, 0, Math.sin(a) * d], [X, h * 1.02, Z2]], .008, 4, { c: '#8a9a4d', k: K.plain }); RB.tube([[X, h * 1.0, Z2], [X, h * 1.17, Z2]], .024, 6, { c: '#6b3f22', k: K.plain }); } }
  const rg = RB.build({ births: false }), reeds = mesh(rg, solid({ sway: [1, .16], side: T.DoubleSide, wrap: .5 }), { count: 150, reflect: true, cull: false }); reeds.count = 0; scene.add(reeds);
  for (let i = 0; i < 600 && reeds.count < 130; i++) { const z = -27 + R() * 56, sd = R() < .5 ? 1 : -1, x = riverX(z) + sd * (riverHalf(z) - .28 + R() * .75); if (vnoise(z * .34 + sd * 9, 3) < .52) continue; if (sd > 0 && Math.abs(z + 1) < 3) continue; const s = .75 + R() * .6; M.compose(new T.Vector3(x, heightAt(x, z) - .05, z), q.setFromEuler(e.set(0, R() * TAU, 0)), new T.Vector3(s, s, s)); reeds.setMatrixAt(reeds.count++, M); }
  // nilüfer
  const LB = new GB(43); LB.groundAO = false; LB.lathe(0, 0, 0, [[0, .012], [.15, .008], [.19, .016]], 14, { c: '#4f9150', k: K.plain, arc: TAU * .93, j: .1 }); const lg = LB.build({ births: false }), pads = mesh(lg, solid({ side: T.DoubleSide, wrap: .4 }), { count: 70, cast: false, cull: false }); pads.count = 0; scene.add(pads);
  const FB = new GB(44); FB.groundAO = false; for (const [n2, r, t, c] of [[8, .10, .35, '#f6c9dc'], [6, .075, .8, '#fbe3ea']]) for (let i = 0; i < n2; i++) { FB.at(0, .02, 0, i / n2 * TAU + t); FB.sheet((u, v) => [r * v * Math.cos(t), .03 + r * v * Math.sin(t) + .0, (u - .5) * .062 * Math.sin(Math.PI * Math.min(1, v * .9 + .1))], 2, 3, { c, k: K.plain }); FB.end(); } FB.ball(0, .055, 0, .022, .02, .022, { c: '#f0b93a', det: 0 }); const lot = mesh(FB.build({ births: false }), solid({ side: T.DoubleSide, wrap: .5 }), { count: 16, cast: false, cull: false }); lot.count = 0; scene.add(lot);
  const padAt = []; for (let i = 0; i < 400 && pads.count < 54; i++) { const z = -11.6 + R() * 6.8, sd = R() < .62 ? 1 : -1, x = riverX(z) + sd * riverHalf(z) * (.55 + .33 * R()); if (padAt.some((p) => Math.hypot(p[0] - x, p[1] - z) < .30)) continue; padAt.push([x, z]); const s = .65 + R() * .75; M.compose(new T.Vector3(x, WATER + .012, z), q.setFromEuler(e.set(0, R() * TAU, 0)), new T.Vector3(s, 1, s)); pads.setMatrixAt(pads.count++, M); if (lot.count < 11 && R() < .24) { M.compose(new T.Vector3(x + .08, WATER + .015, z), q, new T.Vector3(1, 1, 1)); lot.setMatrixAt(lot.count++, M); } }
  // devrik kütükler ve mantarlar
  const W = new GB(61); W.groundAO = false; W.set({ k: K.wood, j: .1 }); const spots = [[12.6, -7.4, .6], [-13.2, -6.4, 2.1], [9.4, 12.2, 1.2], [-12.4, 13.4, .2], [18.5, 4.2, 2.6]]; for (const [x, z, a] of spots) { const y = heightAt(x, z); W.at(x, y + .13, z, a); W.cyl(0, 0, 0, .17, .15, 1.7, 9, { rz: Math.PI / 2, c: '#6d4b36' }); W.cyl(.86, 0, 0, .13, .13, .02, 9, { rz: Math.PI / 2, c: '#d3a873', k: K.wood }); W.cyl(-.86, 0, 0, .14, .14, .02, 9, { rz: Math.PI / 2, c: '#d3a873' }); W.cyl(.2, .16, .1, .05, .04, .22, 6, { c: '#6d4b36', rx: .5 }); for (let i = 0; i < 6; i++) W.ball(-.6 + R() * 1.2, .14, (R() - .5) * .14, .13, .05, .10, { c: '#5f8a3a', k: K.cloth, det: 1 }); for (let i = 0; i < 5; i++) { const mx = -.7 + R() * 1.4, mz = .24 + R() * .2, ms = .6 + R() * .8; W.cyl(mx, -.06, mz, .016 * ms, .013 * ms, .10 * ms, 6, { c: '#f1e6d2', k: K.plain }); W.lathe(mx, -.02, mz, [[.052 * ms, 0], [.045 * ms, .022 * ms], [.02 * ms, .042 * ms], [0, .046 * ms]], 9, { c: i % 2 ? '#c7402d' : '#c98d4e', k: K.plain }); } W.end(); stamp(2, x, z, .9, 1, { soft: .5 }); stamp(1, x, z, 1.1, .6); }
  scene.add(mesh(W.build({ births: false }), solid(), { reflect: false }));
  return { padAt, reeds };
}
