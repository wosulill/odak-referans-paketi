// Yapraklı her şey: orman, çalı, söğüt. Yumuşak "yaprak kümesi" kartları kameraya döner, normalleri küreseldir;
// böylece ağaçlar yakından da uzaktan da kabarık ve boyanmış görünür.
import * as T from 'three';
import { shader, mesh, COMMON, WINDFN, LIGHT, Q } from '../core/materials.js';
import { rng, TAU, lerp, clamp, smooth } from '../core/util.js';
import { GB, K, ico, lin } from '../core/geo.js';
// --- yaprak atlası: 0 geniş yaprak, 1 çam dalı, 2 ince yaprak, 3 çiçekli küme
export function makeAtlas() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d', { willReadFrequently: true }), R = rng(7);
  const g = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
  const leaf = (px, py, a, l, w, v) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = g(v); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .35, -w, l, 0); x.quadraticCurveTo(l * .35, w, 0, 0); x.fill(); x.strokeStyle = g(v * .82); x.lineWidth = Math.max(1, w * .10); x.beginPath(); x.moveTo(l * .06, 0); x.lineTo(l * .8, 0); x.stroke(); x.restore(); };
  const tile = (i, fn) => { x.save(); x.translate((i & 1) * S, (i >> 1) * S); x.beginPath(); x.rect(2, 2, S - 4, S - 4); x.clip(); fn(); x.restore(); };
  tile(0, () => { for (let k = 0; k < 150; k++) { const t = k / 150, r = S * .40 * Math.sqrt(1 - t) * (.92 + .16 * R()), a = R() * TAU, px = S / 2 + Math.cos(a) * r * .84, py = S / 2 + Math.sin(a) * r * .84; leaf(px, py, a + (R() - .5) * 1.5, S * (.115 + .05 * R()), S * (.036 + .014 * R()), 128 + t * 74 + (R() - .5) * 62); } });
  tile(1, () => { // çam dalı: sap solda, uç sağda
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < 190; k++) { const t = Math.pow(R(), .85), px = lerp(S * .02, S * .93, t), wid = S * (.44 * Math.pow(1 - t, .62) + .035) * (.72 + .42 * R()), sd = R() < .5 ? -1 : 1, a = sd * lerp(1.12, .52, t) * (.85 + .3 * R()); x.strokeStyle = g((pass ? 166 : 104) + (R() - .5) * 70 + 34 * t); x.lineWidth = S * (.012 + .008 * R()); x.lineCap = 'round'; const L = wid / Math.max(.35, Math.abs(Math.sin(a))); x.beginPath(); x.moveTo(px, S / 2); x.quadraticCurveTo(px + Math.cos(a) * L * .55, S / 2 + Math.sin(a) * L * .5, Math.min(S * .985, px + Math.cos(a) * L), S / 2 + Math.sin(a) * L * .94); x.stroke(); }
    x.strokeStyle = g(96); x.lineWidth = S * .016; x.beginPath(); x.moveTo(0, S / 2); x.lineTo(S * .9, S / 2); x.stroke();
  });
  tile(2, () => { for (let k = 0; k < 170; k++) { const t = k / 170, r = S * .43 * Math.sqrt(1 - t), a = R() * TAU; leaf(S / 2 + Math.cos(a) * r * .84, S / 2 + Math.sin(a) * r * .84, a + (R() - .5) * 2, S * (.085 + .045 * R()), S * (.017 + .008 * R()), 126 + t * 80 + (R() - .5) * 60); } });
  tile(3, () => { // söğüt şeridi: yukarıdan aşağı sarkan ince yapraklar
    for (let s = 0; s < 3; s++) { const bx = S * (.27 + s * .23); for (let k = 0; k < 44; k++) { const py = S * (k / 44), sd = k & 1 ? 1 : -1, px = bx + Math.sin(k * .3 + s) * S * .02; leaf(px, py, Math.PI / 2 - sd * (.5 + .35 * R()), S * (.125 + .05 * R()), S * (.017 + .006 * R()), 136 + R() * 100); } x.strokeStyle = g(140); x.lineWidth = 3; x.beginPath(); for (let k = 0; k <= 44; k++) x.lineTo(bx + Math.sin(k * .3 + s) * S * .02, S * k / 44); x.stroke(); }
  });
  const im = x.getImageData(0, 0, S * 2, S * 2), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 158;
  const t = new T.DataTexture(new Uint8Array(d.buffer), S * 2, S * 2, T.RGBAFormat); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const UVT = [[0, 0], [.5, 0], [0, .5], [.5, .5]];
export const LU = { uAtlas: { value: null }, uFall: { value: 0 } };
const V = /* glsl */`
attribute vec3 aCol, aOff; attribute vec4 aLeaf; attribute vec2 aUv; attribute vec4 aInst; attribute vec3 aTint;
varying vec3 vP, vN, vC; varying vec3 vK; varying vec2 vUv2;
uniform vec4 uLeaf; uniform vec4 uKind; // x: her dem yeşil, y: sarkma, z: çiçeklenme
${COMMON}
${WINDFN}
void main(){
  mat4 m=modelMatrix*instanceMatrix; float sc=length(m[0].xyz); float r=aInst.x, r2=aInst.y;
  float dec=1.-uKind.x; float ls=mix(1., clamp(uLeaf.x*.86+uLeaf.y+uLeaf.z*.92+uLeaf.w*step(.93,fract(r*7.3+aLeaf.z*3.7))*.55,0.,1.), dec);
  ls*=aInst.w;
  vec4 w=m*vec4(position+aOff*ls,1.); vec3 base=(m*vec4(0.,0.,0.,1.)).xyz;
  vec3 n=normalize(mat3(m)*normal);
  float g=gust(w.xz+r*3.), h=max(w.y-base.y,0.);
  vec2 bend=uWind.xy*uWind.z*(g*.85+.12*sin(uTime*1.35+r*6.3+base.x*.3))*pow(h,1.35)*.020;
  bend+=vec2(sin(uTime*24.),cos(uTime*21.))*aInst.z*h*.035;
  float fx=aLeaf.w; // sarkan dallar: uç daha çok savrulur
  float ph=uTime*1.15+r2*6.28+w.x*.55+w.z*.4; bend+=(uWind.xy*(g*1.5-.25)*.42+vec2(sin(ph-fx*2.2),cos(ph*.83-fx*2.))*.10)*fx*fx*uWind.z*sc*uKind.y;
  w.xz+=bend; w.y-=dot(bend,bend)*.12;
  float fl=sin(uTime*(3.1+r2)+position.x*7.+position.y*5.+position.z*9.)*(.012+.034*g)*uWind.z; w.xyz+=n*fl*step(.001,abs(aLeaf.x)+abs(aLeaf.y))*sc;
  vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  w.xyz+=(rt*aLeaf.x+up*aLeaf.y)*sc*ls;
  // mevsim rengi
  vec3 c=aCol*aTint; float au=uLeaf.z*dec; vec3 ac=r<.34?vec3(.70,.24,.035):r<.62?vec3(.62,.36,.05):r<.8?vec3(.52,.10,.035):vec3(.36,.33,.06); ac*=.72+.6*fract(r2*5.+aLeaf.z*2.);
  c=mix(c,ac*(.55+lum(aCol)*4.2),au*smoothstep(-.1,.5,r2+.35));
  c=mix(c,c*vec3(1.16,1.18,.78)+vec3(.02,.03,0.),uLeaf.x*dec*.8);
  float bl=uKind.z*uLeaf.x*step(.30,fract(aLeaf.z*13.7+aLeaf.x*3.1+position.x*1.7)); c=mix(c,mix(vec3(.90,.62,.66),vec3(.95,.86,.84),r2)*(.65+.5*aLeaf.z),bl);
  vC=c*(.88+.24*fract(r*31.+aLeaf.z*7.)); vK=vec3(aLeaf.z,uKind.x,h); vP=w.xyz; vN=n; vUv2=aUv;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const ALPHA = /* glsl */`
  vec4 t=texture2D(uAtlas,vUv2); float a=t.a; a=(a-.46)/max(fwidth(a),.0002)+.5;`;
const F = /* glsl */`
varying vec3 vP, vN, vC; varying vec3 vK; varying vec2 vUv2; uniform sampler2D uAtlas; uniform vec4 uLeaf;
${COMMON}
${LIGHT}
void main(){
  ${ALPHA}
  #ifdef A2C
  if(a<.06) discard; float oa=clamp(a,0.,1.);
  #else
  if(a<.5) discard; float oa=1.;
  #endif
  vec3 V=normalize(cameraPosition-vP), N=normalize(vN+vec3(t.r-.6,0.,t.g-.6)*.25); float br=t.r;
  vec3 A=vC*(.34+1.02*br); float ao=vK.x;
  float sn=uSnow*smoothstep(.18,.62,N.y+(br-.6)*1.3)*smoothstep(.30,.75,ao); A=mix(A,vec3(.85,.91,.985),sn*.94);
  float sh=shadowAt(vP+uSunDir*.32,N)*cloudAt(vP), nl=dot(N,uSunDir);
  float df=sat((nl+.42)/1.42); float bk=pow(sat(dot(-V,uSunDir)*.5+.5),2.6)*(1.-sn);
  vec3 L=uSunCol*df*mix(.12,1.,sh)*mix(.45,1.,ao); vec3 c=A*(L+ambientAt(N,mix(.36,1.,ao))+warmAt(vP,N)*.9);
  c+=vC*vC*vec3(2.4,2.1,.6)*uSunCol*bk*sh*.55*ao; c+=A*uSunCol*sh*pow(1.-sat(dot(N,V)),3.)*.20*sat(nl+.55);
  gl_FragColor=vec4(fogged(c,vP),oa);
}`;
const DF = /* glsl */`varying vec2 vUv2; varying vec3 vP,vN,vC,vK; uniform sampler2D uAtlas; void main(){ if(texture2D(uAtlas,vUv2).a<.42) discard; gl_FragColor=vec4(1.); }`;
export function leafMat({ evergreen = 0, droop = 0, bloom = 0 } = {}) {
  return shader({ v: V, f: F, depthF: DF, uniforms: { ...LU, uKind: { value: new T.Vector4(evergreen, droop, bloom, 0) } }, defines: { SH_TAPS: 4, ...(Q.a2c ? { A2C: 1 } : {}) }, side: T.DoubleSide, alphaToCoverage: Q.a2c });
}
// --- kart toplayıcı
export class Leaves {
  constructor(seed) { this.R = rng(seed); this.p = []; this.n = []; this.c = []; this.o = []; this.l = []; this.uv = []; this.i = []; }
  v(p, n, c, o, l, uv) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.o.push(...o); this.l.push(...l); this.uv.push(...uv); return this.p.length / 3 - 1; }
  puff(p, n, c, size, ao, tile, flex = 0) { // kameraya dönen kare
    const a = this.R() * TAU, u0 = UVT[tile], id = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) id.push(this.v(p, n, c, [0, 0, 0], [(i * Math.cos(a) - j * Math.sin(a)) * size, (i * Math.sin(a) + j * Math.cos(a)) * size, ao, flex], [u0[0] + (.004 + .492 * (i + 1) / 2), u0[1] + (.004 + .492 * (j + 1) / 2)])); this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  core(c0, rx, ry, col, ao, det = 1, wob = .12) { // içi dolduran koyu gövde
    const g = ico(det), base = this.p.length / 3, sd = this.R() * 9; g.v.forEach((q) => { const k = 1 + wob * Math.sin(q[0] * 4 + sd) * Math.cos(q[2] * 5 - sd); this.v(c0, q, col, [q[0] * rx * k, q[1] * ry * k, q[2] * rx * k], [0, 0, ao * (.62 + .38 * (q[1] * .5 + .5)), 0], [.25, .25]); }); g.f.forEach((f) => this.i.push(base + f[0], base + f[1], base + f[2]));
  }
  geo() {
    const g = new T.InstancedBufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 3)); g.setAttribute('aOff', f(this.o, 3)); g.setAttribute('aLeaf', f(this.l, 4)); g.setAttribute('aUv', f(this.uv, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export function broadleaf(seed, { h = 2.6, r = 1.15, n = 5, cards = 26, tile = 0, squash = .86, col = '#5c9a35', bark = '#6b4a35', size = .46, lod = 0 } = {}) {
  const L = new Leaves(seed), R = L.R, B = new GB(seed + 1), base = lin(col), th = h * .42; B.groundAO = false; B.set({ k: K.wood, c: bark, j: .12 });
  const lean = [(R() - .5) * .3, (R() - .5) * .3], top = [lean[0], th * 1.25, lean[1]];
  B.tube([[0, -.15, 0], [lean[0] * .1, th * .15, lean[1] * .1], [lean[0] * .4 + (R() - .5) * .08, th * .6, lean[1] * .5], top], [.21, .135, .10, .07].map((q) => q * r * 1.05), lod ? 5 : 7, { caps: false });
  const C = [0, h * .72, 0], blobs = [[lean[0], h * .80, lean[1], r * .74]];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R() * .7, d = r * (.52 + .16 * R()); blobs.push([Math.cos(a) * d, h * (.56 + .17 * R()), Math.sin(a) * d, r * (.50 + .16 * R())]); }
  if (!lod) for (const b of blobs.slice(1)) B.tube([[lean[0] * .4, th * .72, lean[1] * .4], [b[0] * .45, lerp(th, b[1], .5), b[2] * .45], [b[0] * .85, b[1], b[2] * .85]], [.062, .042, .02], 5, { caps: false });
  for (const b of blobs) { L.core([b[0], b[1], b[2]], b[3] * .78, b[3] * .78 * squash, mulc(base, .55), .42, lod ? 0 : 1); const m = Math.round(cards * (b[3] / r) * (lod ? .42 : 1) * 1.45);
    for (let k = 0; k < m; k++) { const y = 1 - 2 * (k + .5) / m, q = Math.sqrt(1 - y * y), t = k * 2.39996 + R() * .6, d = [Math.cos(t) * q, y, Math.sin(t) * q]; const p = [b[0] + d[0] * b[3] * .86, b[1] + d[1] * b[3] * .86 * squash, b[2] + d[2] * b[3] * .86]; if (y < -.75) continue;
      let N = [p[0] - C[0], (p[1] - C[1] + .25) * 1.1, p[2] - C[2]]; const nl = Math.hypot(...N); N = N.map((q2, i) => q2 / nl * .62 + d[i] * .5); const ex = clamp((nl / r) * .75 + .1), ao = clamp(.28 + .55 * ex + .30 * d[1]); L.puff(p, N, mulc(base, .82 + .3 * R() + .16 * d[1]), r * size * (.78 + .4 * R()) * (lod ? 1.55 : 1), ao, tile); } }
  return { leaf: L.geo(), wood: B.build({ births: false }), h, r };
}
export function pine(seed, { h = 3.5, r = 1.02, tiers = 9, col = '#2f6b45', lod = 0 } = {}) {
  const L = new Leaves(seed), R = L.R, B = new GB(seed + 1), c0 = lin(col); B.groundAO = false; B.set({ k: K.wood, c: '#5e4030', j: .1 }); B.tube([[0, -.15, 0], [0, h * .3, 0], [0, h * .95, 0]], [.125, .085, .015], lod ? 5 : 6, { caps: false });
  // iç koni
  const id = L.p.length / 3, sg = lod ? 7 : 9; for (let j = 0; j <= 3; j++) { const t = j / 3, y = h * lerp(.17, .97, t), rr = r * .66 * (1 - t) + .01; for (let i = 0; i <= sg; i++) { const a = i / sg * TAU; L.v([0, 0, 0], [Math.cos(a) * .9, .45, Math.sin(a) * .9], mulc(c0, .74), [Math.cos(a) * rr, y, Math.sin(a) * rr], [0, 0, .40 + .25 * t, 0], [.75, .25]); } } for (let j = 0; j < 3; j++) for (let i = 0; i < sg; i++) { const a = id + j * (sg + 1) + i, b = a + 1, c = a + sg + 1, d = c + 1; L.i.push(a, c, b, b, c, d); }
  const nt = lod ? 5 : tiers;
  for (let k = 0; k < nt; k++) {
    const t = k / (nt - 1), y = h * lerp(.15, .90, Math.pow(t, .92)), len = r * lerp(1.12, .24, Math.pow(t, .86)) * (.93 + .14 * R()), m = Math.max(4, Math.round(lerp(lod ? 7 : 12, 5, t))), a0 = R() * TAU, droop = lerp(.44, .12, t);
    for (let i = 0; i < m; i++) {
      const a = a0 + (i / m) * TAU + (R() - .5) * .28, ca = Math.cos(a), sa = Math.sin(a), l = len * (.84 + .3 * R()), w = l * lerp(.50, .62, t) * (lod ? 1.3 : 1.05), sh = .80 + .34 * R(), rows = []; const up = R() * .06;
      for (let s = 0; s <= 2; s++) { const u = s / 2, d = l * u, yy = y - droop * d * (.55 + u * .62) + up + .12 * l * Math.max(0, u - .55); for (const v of lod ? [-1, 1] : [-1, 0, 1]) { const ww = v * w * .5, fold = -Math.abs(v) * w * .16; const N = [ca * (.42 + .35 * u) - sa * v * .32, .84, sa * (.42 + .35 * u) + ca * v * .32]; rows.push(L.v([0, 0, 0], N, mulc(c0, sh * lerp(.66, 1.32, u) * lerp(.92, 1.18, t)), [ca * d - sa * ww, yy + fold, sa * d + ca * ww], [0, 0, clamp(lerp(.34, 1, u) * lerp(.86, 1.05, t)), 0], [.504 + .492 * u, .25 + v * .246])); } }
      const nv = lod ? 2 : 3; for (let s = 0; s < 2; s++) for (let v = 0; v < nv - 1; v++) { const A = rows[s * nv + v], B2 = rows[s * nv + v + 1], C = rows[(s + 1) * nv + v], D = rows[(s + 1) * nv + v + 1]; L.i.push(A, C, B2, B2, C, D); }
    }
  }
  for (let i = 0; i < 6; i++) { // tepe sürgünleri
    const a = i / 6 * TAU, ca = Math.cos(a), sa = Math.sin(a), y0 = h * (.90 + .02 * (i % 2)), l = r * .20, w = r * .10, rows = []; for (let s = 0; s <= 1; s++) for (const v of [-1, 1]) rows.push(L.v([0, 0, 0], [ca * .5, .8, sa * .5], mulc(c0, 1.15 + .2 * s), [ca * l * s * .75 - sa * w * v * (1 - s * .5), y0 + l * (.95 - 1.1 * (1 - s)), sa * l * s * .75 + ca * w * v * (1 - s * .5)], [0, 0, 1, 0], [.56 + .42 * s, .25 + v * .22])); L.i.push(rows[0], rows[2], rows[1], rows[1], rows[2], rows[3]);
  }
  const tp = [0, 1, 2].map((i) => { const a = i / 3 * TAU; return L.v([0, 0, 0], [Math.cos(a), .6, Math.sin(a)], mulc(c0, 1.25), [Math.cos(a) * .045 * r, h * .86, Math.sin(a) * .045 * r], [0, 0, 1, 0], [.75, .25]); }), tq = L.v([0, 0, 0], [0, 1, 0], mulc(c0, 1.5), [0, h * 1.04, 0], [0, 0, 1, 0], [.75, .25]); L.i.push(tp[0], tq, tp[1], tp[1], tq, tp[2], tp[2], tq, tp[0]);
  return { leaf: L.geo(), wood: B.build({ births: false }), h, r };
}
export function poplar(seed, { h = 5.2, r = .56, col = '#7fae45', lod = 0 } = {}) {
  const L = new Leaves(seed), R = L.R, B = new GB(seed + 1), c0 = lin(col); B.groundAO = false; B.set({ k: K.wood, c: '#a99a80', j: .1 }); B.tube([[0, -.15, 0], [.03, h * .4, .02], [0, h * .92, 0]], [.12, .08, .02], 6, { caps: false });
  const prof = (t) => r * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .75) * 1.05 + .05; for (let k = 0; k < 6; k++) { const t = (k + .5) / 6; L.core([0, h * lerp(.13, 1, t), 0], prof(t) * .70, h * .11, mulc(c0, .5), .4, lod ? 0 : 1); }
  const m = lod ? 44 : 120; for (let k = 0; k < m; k++) { const t = (k + .5) / m, a = k * 2.39996, q = prof(t), y = h * lerp(.11, 1.0, t), d = [Math.cos(a), .25 + t * .4, Math.sin(a)]; L.puff([d[0] * q * .85, y, d[2] * q * .85], d, mulc(c0, .80 + .4 * R()), .30 * (.8 + .4 * R()) * (lod ? 1.4 : 1), .52 + .45 * t, 2); }
  return { leaf: L.geo(), wood: B.build({ births: false }), h, r };
}
export function bush(seed, { r = .42, col = '#4f8a35', tile = 0, n = 3, cards = 13, size = .5 } = {}) {
  const L = new Leaves(seed), R = L.R, c0 = lin(col); for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), d = n > 1 ? r * .48 : 0, q = r * (.62 + .25 * R()), b = [Math.cos(a) * d, q * .55, Math.sin(a) * d]; L.core(b, q * .76, q * .66, mulc(c0, .5), .36, 1); for (let k = 0; k < cards; k++) { const y = 1 - 1.35 * (k + .5) / cards, s = Math.sqrt(Math.max(0, 1 - y * y)), t = k * 2.39996 + i; const D = [Math.cos(t) * s, y, Math.sin(t) * s]; L.puff([b[0] + D[0] * q * .85, b[1] + D[1] * q * .75, b[2] + D[2] * q * .85], [D[0] + b[0], D[1] + .35, D[2] + b[2]], mulc(c0, .82 + .35 * R()), r * size * (.8 + .4 * R()), clamp(.42 + .5 * (y + .35)), tile); } } return { leaf: L.geo(), wood: null, h: r, r };
}
// Örneklenmiş ağaç grubu: gövde + yaprak
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
export class Grove {
  constructor(scene, model, count, leafM, woodM, { cast = true, reflect = true } = {}) {
    this.n = 0; this.leaf = mesh(model.leaf, leafM, { count, cast, reflect, cull: false }); this.wood = model.wood ? mesh(model.wood, woodM, { count, cast, reflect, cull: false }) : null;
    this.inst = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4); this.tint = new T.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3); model.leaf.setAttribute('aInst', this.inst); model.leaf.setAttribute('aTint', this.tint); this.parts = [this.leaf, this.wood].filter(Boolean); this.parts.forEach((p) => { p.count = 0; scene.add(p); }); this.items = [];
  }
  add(x, y, z, s, ry, tint = [1, 1, 1], R = Math.random) { const i = this.n++; this.items.push({ x, y, z, s, ry, rx: 0, rz: 0, k: 1 }); this.inst.setXYZW(i, R(), R(), 0, 1); this.tint.setXYZ(i, ...tint); this.pose(i); this.parts.forEach((p) => { p.count = this.n; }); return i; }
  pose(i, d) { const o = this.items[i]; if (d) Object.assign(o, d); _q.setFromEuler(_e.set(o.rx, 0, o.rz)); const q2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), o.ry); _q.multiply(q2); _m.compose(_p.set(o.x, o.y, o.z), _q, _s.setScalar(Math.max(.0001, o.s * o.k))); this.parts.forEach((p) => { p.setMatrixAt(i, _m); p.instanceMatrix.needsUpdate = true; }); }
  shake(i, v) { this.inst.setZ(i, v); this.inst.needsUpdate = true; } leaves(i, v) { this.inst.setW(i, v); this.inst.needsUpdate = true; }
}
