// Dilek Söğüdü: vadiye adını veren ağaç. Çalışılan saatlerle büyür; her odak seansı dalına bir kurdele,
// her tam saat gece yanan bir fener bağlar.
import * as T from 'three';
import { WILLOW, heightAt } from './layout.js';
import { Leaves, leafMat } from './foliage.js';
import { GB, K, lin } from '../core/geo.js';
import { solid, mesh, shader, COMMON, WINDFN, LIGHT } from '../core/materials.js';
import { rng, TAU, lerp, clamp, smooth, damp } from '../core/util.js';
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const willow = { grow: 0, target: 0, group: null, anchors: [], lamps: [], hours: 0 };
export function makeWillow(scene) {
  const g = new T.Group(); g.position.set(WILLOW.x, heightAt(WILLOW.x, WILLOW.z) - .08, WILLOW.z); willow.group = g; scene.add(g);
  const L = new Leaves(9), R = rng(88), B = new GB(31), c0 = lin('#86b04a'), c1 = lin('#6d9c3f'); B.groundAO = false; B.set({ k: K.wood, c: '#6f5743', j: .08 });
  // gövde: iki kola ayrılan, nehre doğru eğilen kalın gövde
  B.tube([[.10, -.25, 0], [.05, .25, .02], [-.12, .95, .04], [-.30, 1.65, 0], [-.42, 2.25, -.05]], [.62, .42, .35, .30, .24], 11, { caps: false });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, l = .55 + R() * .5; B.tube([[Math.cos(a) * .28, .22, Math.sin(a) * .28], [Math.cos(a) * .52, .06, Math.sin(a) * .52], [Math.cos(a) * (l + .25), -.10, Math.sin(a) * (l + .25)]], [.16, .10, .03], 6, { caps: false }); }
  const tips = [], lim = [[-.42, 2.2, -.05]]; const N = 9;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU + (R() - .5) * .4, up = .78 + .30 * R(), out = 1.45 + .5 * R(), s = i % 2 ? lim[0] : [-.30, 1.75, 0]; const P = [s, [s[0] + Math.cos(a) * out * .32, s[1] + up * .62, s[2] + Math.sin(a) * out * .32], [s[0] + Math.cos(a) * out * .72, s[1] + up, s[2] + Math.sin(a) * out * .72], [s[0] + Math.cos(a) * out * 1.12, s[1] + up * .93, s[2] + Math.sin(a) * out * 1.12]];
    B.tube(P, [.17, .115, .07, .025], 7, { caps: false }); tips.push(P);
    const b = a + .35, q = P[1]; B.tube([q, [q[0] + Math.cos(b) * .5, q[1] + .28, q[2] + Math.sin(b) * .5], [q[0] + Math.cos(b) * .85, q[1] + .36, q[2] + Math.sin(b) * .85]], [.08, .05, .015], 5, { caps: false });
  }
  // tepe kabarıklığı
  const top = [-.35, 3.25, 0]; for (const [x, y, z, r] of [[-.35, 3.25, 0, 1.05], [.55, 3.05, .45, .85], [-1.15, 3.1, .5, .85], [-.2, 3.1, -.95, .85], [-1.0, 3.2, -.6, .8], [.75, 3.0, -.55, .78], [-.3, 3.05, .95, .8]]) {
    L.core([x, y, z], r * .74, r * .50, mulc(c1, .52), .40, 1); for (let k = 0; k < 40; k++) { const yy = 1 - 1.5 * (k + .5) / 40, q = Math.sqrt(Math.max(0, 1 - yy * yy)), t = k * 2.39996 + x; const d = [Math.cos(t) * q, yy, Math.sin(t) * q]; const p = [x + d[0] * r * .88, y + d[1] * r * .62, z + d[2] * r * .88]; L.puff(p, [p[0] - top[0], (p[1] - 2.6) * 1.2, p[2] - top[2]].map((v) => v * .6), mulc(c0, .82 + .3 * R() + .14 * yy), .42 * (.8 + .4 * R()), clamp(.52 + .45 * yy), 2, .12); }
  }
  // sarkan dallar: kubbe kenarından aşağı perde
  const strand = (x, y, z, len, w, a, sh) => {
    const sg = 6, rows = [], ox = x - top[0], oz = z - top[2], ol = Math.hypot(ox, oz) || 1; for (let s = 0; s <= sg; s++) { const u = s / sg, yy = y - len * u, bul = Math.sin(u * 1.4) * .22; for (const v of [-1, 1]) rows.push(L.v([x + ox / ol * bul, yy, z + oz / ol * bul], [ox / ol * .9, .32 - u * .25, oz / ol * .9], mulc(c0, sh * lerp(1.12, .92, u)), [0, 0, 0], [v * w * lerp(1, .72, u), 0, clamp(1 - .28 * u) * (ol > 1.7 ? 1 : .66), u * 1.0], [.504 + .492 * (v + 1) / 2, .504 + .492 * u])); }
    for (let s = 0; s < sg; s++) { const q = rows[s * 2], b = rows[s * 2 + 1], c = rows[s * 2 + 2], d = rows[s * 2 + 3]; L.i.push(q, c, b, b, c, d); }
  };
  for (let ring = 0; ring < 4; ring++) { const rr = [2.42, 2.08, 1.62, 1.05][ring], n = [58, 46, 30, 14][ring]; for (let i = 0; i < n; i++) { const a = (i + R() * .8) / n * TAU, r = rr * (.90 + .18 * R()), x = top[0] + Math.cos(a) * r, z = top[2] + Math.sin(a) * r * .95, y = 3.32 - r * r * .115 + R() * .12; const gap = ring < 2 && Math.abs(Math.atan2(Math.sin(a - 1.0), Math.cos(a - 1.0))) < .34; const len = gap ? .9 + R() * .5 : lerp(1.35, 2.35, R()) * (ring < 2 ? 1 : .8); strand(x, y, z, len, .27 + .09 * R(), a + Math.PI / 2 + (R() - .5) * .7, .84 + .32 * R()); if (R() < .85 && ring < 3) willow.anchors.push({ x: x + Math.cos(a) * .12, y: y - .30 - R() * Math.min(1.0, len * .5), z: z + Math.sin(a) * .12, a, r: R(), k: Math.cos(a - 1.05) }); } }
  const mat = leafMat({ droop: 1 }), lg = L.geo(), leaf = mesh(lg, mat, { count: 1, reflect: true, cull: false }); const id = new T.Matrix4(); leaf.setMatrixAt(0, id); lg.setAttribute('aInst', new T.InstancedBufferAttribute(new Float32Array([.72, .35, 0, 1]), 4)); lg.setAttribute('aTint', new T.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3)); g.add(leaf); g.add(mesh(B.build({ births: false }), solid({ wrap: .22 }), { reflect: true, cull: false })); willow.leaf = leaf; willow.inst = lg.attributes.aInst;
  // ön yüzde kalan bağlama noktaları önce kullanılsın
  willow.anchors.sort((p, q) => (q.k + q.r * .9) - (p.k + p.r * .9));
  // kurdele: rüzgârda dalgalanan şerit
  const RB = new T.PlaneGeometry(.075, .52, 1, 7); RB.translate(0, -.26, 0); const rib = new T.InstancedBufferGeometry(); rib.setAttribute('position', RB.attributes.position); rib.setAttribute('uv', RB.attributes.uv); rib.setIndex(RB.index); const MAX = 260; const aR = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aC = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); rib.setAttribute('aR', aR); rib.setAttribute('aC', aC); rib.instanceCount = 0;
  const rm = shader({ side: T.DoubleSide, defines: { SH_TAPS: 1 }, v: `attribute vec4 aR, aC; varying vec3 vP,vN,vC; varying vec2 vU; ${COMMON} ${WINDFN} void main(){ float t=-position.y/.52, r=aC.w; mat4 m=modelMatrix; vec3 b=(m*vec4(aR.xyz,1.)).xyz; float sc=length(m[0].xyz); float g=gust(b.xz); float ph=uTime*(2.2+r)+r*20.; float L=.75+.7*fract(r*9.); vec2 hd=vec2(cos(aR.w),sin(aR.w)); float lift=g*uWind.z*.95; vec3 p=vec3(-hd.y,0.,hd.x)*position.x*(1.-.25*t); p.y+=position.y*L*(1.-lift*.55*t); p.xz+=uWind.xy*lift*t*t*.34*L; p+=vec3(hd.x,0.,hd.y)*sin(ph-t*5.5)*.055*t*(.5+g); float pop=smoothstep(0.,.5,aC.w<0.?1.:1.); vec3 w=b+p*max(sc,.7)*1.05*pop; vP=w; vN=normalize(vec3(hd.x,.35,hd.y)+vec3(0.,cos(ph-t*5.5)*.5,0.)); vC=aC.rgb; vU=vec2(uv.x,t); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    f: `varying vec3 vP,vN,vC; varying vec2 vU; ${COMMON} ${LIGHT} void main(){ if(vU.y>.88+.12*abs(vU.x-.5)*2.) discard; vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float st=smoothstep(.10,.14,abs(vU.x-.5))*(1.-smoothstep(.36,.40,abs(vU.x-.5))); vec3 A=mix(vC*1.25+.03,vC,st); float sh=shadowAt(vP,N)*cloudAt(vP); vec3 c=A*(uSunCol*(sat(dot(N,uSunDir)*.6+.4)*sh+.12)+ambientAt(N,1.)+warmAt(vP,N)); c+=A*uNight*.10; gl_FragColor=vec4(fogged(c,vP),1.); }`, depthF: 'varying vec3 vP,vN,vC; varying vec2 vU; void main(){ gl_FragColor=vec4(1.); }' });
  const ribbons = mesh(rib, rm, { reflect: true, cull: false }); g.add(ribbons); Object.assign(willow, { rib, aR, aC });
  // fenerler
  const FB = new GB(33); FB.groundAO = false; FB.set({ k: K.wood, c: '#5b3a24' }); FB.cyl(0, .17, 0, .006, .006, .22, 4, { b: 0 }); FB.lathe(0, 0, 0, [[.0, .075], [.045, .065], [.05, .055]], 6, { c: '#7a4a2a' }); FB.lathe(0, 0, 0, [[.045, .055], [.062, 0], [.045, -.055]], 6, { c: '#ffcf7a', k: K.plain, glow: 1.4 }); FB.lathe(0, 0, 0, [[.05, -.055], [.03, -.07], [0, -.07]], 6, { c: '#7a4a2a' }); const lm = mesh(FB.build({ births: false }), solid({ wrap: .5 }), { count: 80, reflect: true, cull: false }); lm.count = 0; g.add(lm); willow.lm = lm; return g;
}
const COLS = ['#c8372d', '#e8a531', '#2f7fb8', '#3f9a5a', '#8d5bb5', '#e3667e', '#2aa7a0', '#f2e7cf'];
export const ribbonColor = (i) => COLS[((i % COLS.length) + COLS.length) % COLS.length];
const _c = new T.Color();
// sessions: [{c: renk no}], hours: toplam saat
export function dressWillow(sessions, hours, instant) {
  const n = Math.min(sessions.length, 240, willow.anchors.length), off = sessions.length - n; for (let i = 0; i < n; i++) { const a = willow.anchors[i], s = sessions[off + i]; willow.aR.setXYZW(i, a.x, a.y, a.z, a.a); _c.set(s.gold ? '#f5c542' : ribbonColor(s.c)); willow.aC.setXYZW(i, _c.r, _c.g, _c.b, a.r); } willow.rib.instanceCount = n; willow.aR.needsUpdate = willow.aC.needsUpdate = true;
  willow.hours = hours; willow.target = clamp(Math.log2(1 + hours * 1.5) / 7.2); if (instant) willow.grow = willow.target; const k = Math.min(60, Math.floor(hours)); willow.lamps.length = 0; const m = new T.Matrix4(); let c = 0; for (let i = 0; i < k && i * 3 + 1 < willow.anchors.length; i++) { const a = willow.anchors[(i * 7 + 3) % willow.anchors.length]; m.makeTranslation(a.x * .96, a.y - .12, a.z * .96); willow.lm.setMatrixAt(c++, m); willow.lamps.push(a); } willow.lm.count = c; willow.lm.instanceMatrix.needsUpdate = true;
}
export const willowScale = () => lerp(.70, 1.42, willow.grow);
let shakeT = 0; export const shakeWillow = () => { shakeT = 1; };
export function tickWillow(dt) { willow.grow = damp(willow.grow, willow.target, .5, dt); const s = willowScale(); willow.group.scale.setScalar(s); if (shakeT > 0) { shakeT = Math.max(0, shakeT - dt * 1.4); } willow.inst.setZ(0, shakeT * .5); willow.inst.needsUpdate = true; }
