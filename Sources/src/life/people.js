// Köylüler: işaretli uzaklık alanından üretilen pürüzsüz gövde, 18 kemik, tamamen hesaplanan (IK) hareket.
import * as T from 'three';
import { skinned } from './sdf.js';
import { GB, K, lin } from '../core/geo.js';
import { solid, mesh } from '../core/materials.js';
import { TAU, clamp, lerp, rng, smooth, damp } from '../core/util.js';
// kemik: ebeveyn, dinlenme konumu. Yüz +z'ye bakar; sol taraf +x.
const B_ = [[-1, 0, .385, 0], [0, 0, .45, 0], [1, 0, .54, 0], [2, 0, .665, 0], [2, .118, .625, 0], [4, .118, .50, 0], [5, .118, .38, 0], [2, -.118, .625, 0], [7, -.118, .50, 0], [8, -.118, .38, 0], [0, .062, .375, 0], [10, .062, .21, 0], [11, .062, .05, 0], [0, -.062, .375, 0], [13, -.062, .21, 0], [14, -.062, .05, 0], [3, 0, .797, .10], [3, 0, .71, -.09]];
export const NB = B_.length;
const UA = .125, LA = .155, UL = .165, LL = .16;
// renk yuvaları: 0 ten 1 gömlek 2 yelek 3 şalvar/etek 4 ayakkabı 5 kuşak 6 başlık 7 saç 8 önlük/süs 9 koyu
const c = (a, b, r, q, bone, k) => ({ t: 'c', a, b, r, q, bone, k }), e = (cc, r, bone, k) => ({ t: 'e', c: cc, r, bone, k });
const mir = (f) => [f(1, 0), f(-1, 3)]; // sağ taraf kemikleri +3
const geoCache = {};
export function bodyGeo(kind) {
  if (geoCache[kind]) return geoCache[kind]; const [body, hat, face] = kind.split('-'), fem = body === 'f' || body === 'nine' || body === 'girl', elder = body === 'dede' || body === 'nine', kid = body === 'boy' || body === 'girl', G = [], X = [], hc = .0135;
  const bel = elder ? .016 : fem ? -.004 : 0, sh = fem ? .078 : .088;
  // baş, kulak, burun, boyun — yanaklarda allık
  G.push({ pal: 0, cell: hc, k: .02, stiff: 90, prims: [e([0, .79, .004], [.112, .118, .107], 3), ...mir((s) => e([s * .110, .783, -.004], [.020, .029, .017], 3)), e([0, .772, .112], elder ? [.026, .026, .030] : kid ? [.016, .016, .018] : fem ? [.018, .019, .021] : [.023, .024, .027], 3), c([0, .63, -.004], [0, .70, 0], .046, .044, 3, .03)], shade: (v) => 1 - .10 * smooth(.70, .66, v[1]), blush: (v) => .85 * Math.max(0, 1 - Math.hypot(Math.abs(v[0]) - .064, v[1] - .752, v[2] - .086) / .040) + .35 * Math.max(0, 1 - Math.hypot(v[0], v[1] - .772, v[2] - .135) / .024) });
  // eller
  for (const [s, b] of [[1, 6], [-1, 9]]) G.push({ pal: 0, cell: .0125, k: .02, prims: [e([s * .118, .350, .002], [.028, .038, .031], b), c([s * .112, .368, .020], [s * .106, .345, .034], .013, .011, b)] });
  // gövde: gömlek
  const torso = (g, o = 0) => [e([0, .565, 0], [.110 + o, .088 + o, .080 + o], 2), e([0, .475, bel * .7], [.103 + bel + o, .080 + o, .082 + bel + o], 1), c([-sh, .612, 0], [sh, .612, 0], .046 + o, .046 + o, 2)];
  G.push({ pal: 1, cell: .0165, k: .05, prims: torso(0) });
  for (const [s, b] of [[1, 4], [-1, 7]]) G.push({ pal: 1, cell: .015, k: .03, prims: [c([s * .112, .618, 0], [s * .118, .50, 0], .045, .040, b), c([s * .118, .50, 0], [s * .118, .400, 0], .040, fem ? .046 : .041, b + 1)], cuts: [[0, -1, 0, -.388]] });
  // yelek / cepken: önü açık
  if (!kid || body === 'boy') G.push({ pal: 2, cell: .0155, k: .05, prims: fem ? [...torso(0, .010), e([0, .40, 0], [.122, .07, .100], 0)] : torso(0, .011), subs: [c([0, .68, .125], [0, .36, .125], fem ? .062 : .068, fem ? .05 : .06, 2), e([0, .70, 0], [.062, .05, .062], 2)], cuts: [[0, -1, 0, fem ? -.375 : -.445]], shade: (v) => 1 - .22 * smooth(.030, .012, Math.abs(Math.abs(v[0]) - (fem ? .058 : .064)) + (v[2] < .02 ? 1 : 0)) });
  // kuşak
  G.push({ pal: 5, cell: .015, k: .02, prims: [e([0, .428, bel * .5], [.113 + bel, .034, .094 + bel], 0), ...(fem ? [] : [c([.075, .43, .075], [.085, .345, .080], .020, .014, 0)])], shade: (v) => .86 + .14 * Math.sin(v[1] * 330) });
  if (fem) { // etek
    const sk = (o) => [e([0, .395, 0], [.108 + o, .060 + o, .088 + o], 0), c([0, .36, 0], [0, .27, 0], .098 + o, .108 + o, 0), ...mir((s, d) => c([s * .040, .33, 0], [s * .055, .20, 0], .080 + o, .094 + o, 10 + d)), ...mir((s, d) => c([s * .055, .20, 0], [s * .060, .10, 0], .094 + o, .104 + o, 11 + d))];
    const lo = kid ? .165 : .062; G.push({ pal: 3, cell: .0175, k: .085, stiff: 30, prims: sk(0), cuts: [[0, -1, 0, -lo]], shade: (v) => (1 + .09 * Math.sin(Math.atan2(v[0], v[2]) * 14)) * (v[1] < lo + .034 && v[1] > lo + .014 ? .72 : 1) });
    if (!kid) G.push({ pal: 8, cell: .0165, k: .085, stiff: 30, prims: sk(.006), cuts: [[0, -1, 0, -.12], [1, 0, 0, .066], [-1, 0, 0, .066], [0, 0, -1, -.03], [0, 1, 0, .425]], shade: (v) => (v[1] < .155 && v[1] > .135 ? .7 : 1) * (Math.abs(v[0]) > .054 ? .78 : 1) });
    if (kid) for (const [s, d] of [[1, 0], [-1, 3]]) G.push({ pal: 0, cell: .014, k: .02, prims: [c([s * .062, .22, 0], [s * .062, .08, 0], .036, .031, 11 + d)] });
  } else { // şalvar
    G.push({ pal: 3, cell: .0165, k: .055, stiff: 45, prims: [e([0, .365, 0], [.112 + bel * .5, .066, .092 + bel * .5], 0), ...mir((s, d) => c([s * .060, .355, 0], [s * .066, .215, .004], .070, .060, 10 + d)), ...mir((s, d) => c([s * .066, .215, .004], [s * .062, kid ? .155 : .100, 0], .060, .043, 11 + d))], cuts: kid ? [[0, -1, 0, -.125]] : [] });
    for (const [s, d] of [[1, 0], [-1, 3]]) G.push({ pal: kid ? 0 : 5, cell: .0135, k: .02, prims: [c([s * .062, .16, 0], [s * .062, .06, 0], .036, .032, 11 + d)] }); // yün çorap
  }
  // çarık
  for (const [s, d] of [[1, 0], [-1, 3]]) G.push({ pal: 4, cell: .0135, k: .03, prims: [e([s * .064, .030, .026], [.040, .034, .066], 12 + d), c([s * .066, .030, .075], [s * .067, .052, .100], .022, .010, 12 + d), c([s * .062, .045, -.006], [s * .062, .078, -.006], .036, .036, 12 + d)], cuts: [[0, -1, 0, 0]] });
  // yüz ayrıntıları
  const eb = elder ? .0105 : fem ? .0062 : .0085; G.push({ pal: 7, cell: .008, k: .01, prims: mir((s) => c([s * .026, .836, .103], [s * .062, .834, .088], eb, eb * .7, 3)) });
  const F = new GB(3); F.groundAO = false; F.set({ k: K.plain }); for (const s of [-1, 1]) { F.ball(s * .0425, .797, .1035, fem || kid ? .0165 : .0148, fem || kid ? .0235 : .0205, .0085, { det: 2, c: '#ffffff', gloss: .9 }); if (fem) F.beam([s * .052, .812, .1035], [s * .066, .820, .094], .0045, .003, { c: '#ffffff', b: 0 }); } X.push({ geo: F.build({ births: false }), bone: 16, pal: 9 });
  const F2 = new GB(3); F2.groundAO = false; F2.set({ k: K.plain }); for (const s of [-1, 1]) F2.ball(s * .0425 + .006, .8045, .1115, .0046, .0052, .0035, { det: 1 }); X.push({ geo: F2.build({ births: false }), bone: 16, pal: 9, shade: 26 });
  if (face !== 'm' && face !== 'b') { const F3 = new GB(3); F3.groundAO = false; F3.set({ k: K.plain }); F3.tube([[-.021, .7415, .1045], [-.010, .7365, .1085], [.010, .7365, .1085], [.021, .7415, .1045]], [.002, .0036, .0036, .002], 5, {}); X.push({ geo: F3.build({ births: false }), bone: 3, pal: 9, shade: 3 }); }
  if (face === 'm' || face === 'b') G.push({ pal: 7, cell: .0095, k: .012, prims: mir((s) => c([s * .006, .752, .115], [s * .050, .7435, .098], .0145, .006, 3)) });
  if (face === 'b') G.push({ pal: 7, cell: .013, k: .03, prims: [e([0, .716, .070], [.082, .046, .048], 3), c([0, .70, .085], [0, .645, .092], .040, .016, 3), ...mir((s) => c([s * .098, .77, .020], [s * .080, .715, .055], .016, .026, 3))], subs: [e([0, .738, .125], [.024, .008, .03], 3)] });
  // saç
  const hairSub = [e([0, .775, .115], [.104, .112, .108], 3)];
  if (hat !== 'scarf') G.push({ pal: 7, cell: .0145, k: .02, prims: [e([0, .800, -.008], [.120, .122, .114], 3)], subs: hairSub, cuts: elder ? [[0, 1, 0, .83], [0, -1, 0, -.735]] : [[0, -1, 0, fem ? -.70 : -.725]] });
  if (hat === 'none') G.push({ pal: 7, cell: .014, k: .03, prims: [e([.02, .905, .030], [.085, .032, .075], 3), c([-.05, .895, .075], [.055, .905, .080], .026, .020, 3)] });
  if (hat === 'kasket') G.push({ pal: 6, cell: .0145, k: .03, prims: [e([0, .893, -.006], [.131, .041, .126], 3), e([0, .868, 0], [.121, .024, .118], 3)] }, { pal: 6, cell: .011, k: .01, prims: [e([0, .864, .112], [.080, .010, .050], 3)], shade: () => .72 });
  if (hat === 'takke') G.push({ pal: 6, cell: .0135, k: .02, prims: [e([0, .852, -.002], [.121, .082, .116], 3)], cuts: [[0, -1, 0, -.846]], shade: (v) => (v[1] < .866 ? .74 : 1 - .10 * (Math.sin(Math.atan2(v[0], v[2]) * 12) > .5)) });
  if (hat === 'keçe') G.push({ pal: 6, cell: .0145, k: .03, prims: [c([0, .87, -.004], [0, .955, -.012], .118, .070, 3)], cuts: [[0, -1, 0, -.852]], shade: (v) => (v[1] < .876 ? .82 : 1) });
  if (hat === 'yün') G.push({ pal: 6, cell: .0145, k: .03, prims: [e([0, .872, -.006], [.121, .078, .116], 3), e([0, .952, -.010], [.028, .026, .028], 3)], cuts: [[0, -1, 0, -.842]], shade: (v) => (v[1] < .872 ? .78 : .94 + .06 * Math.sin(v[1] * 300)) });
  if (hat === 'straw') { const H = new GB(4); H.groundAO = false; H.set({ k: K.cloth, c: '#ffffff' }); H.lathe(0, .868, -.004, [[.245, -.022, .9], [.18, -.004, .95], [.118, .010, .62], [.114, .030, .60], [.106, .075, 1], [.07, .098, 1], [0, .104, 1]], 18, { rx: -.06 }); H.lathe(0, .862, -.004, [[0, -.004], [.118, -.004], [.245, -.026, .8]].reverse().map((q) => q), 18, { rx: -.06 }); X.push({ geo: H.build({ births: false }), bone: 3, pal: 6, keep: 1 }); }
  if (hat === 'scarf') { // yemeni: yüzü açık bırakan örtü, ensede düğüm
    G.push({ pal: 6, cell: .0145, k: .035, prims: [e([0, .800, -.010], [.129, .130, .124], 3), c([0, .70, -.03], [0, .672, -.02], .082, .070, 3)], subs: [e([0, .775, .118], [.084, .100, .098], 3), e([0, .70, .12], [.05, .055, .08], 3)], cuts: [[0, -1, 0, -.652]], shade: (v) => { const r = Math.hypot(v[0], v[1] - .775) - .098; return (v[2] > .02 && r < .012 ? 1.35 : 1) * (Math.sin(v[0] * 95) * Math.sin(v[1] * 95) * Math.sin(v[2] * 95 + 1) > .42 ? 1.45 : 1); } });
    G.push({ pal: 6, cell: .0145, k: .03, prims: [c([0, .725, -.115], [0, .60, -.128], .050, .020, 17), e([0, .725, -.118], [.034, .024, .022], 17)], shade: (v) => (v[1] < .625 ? 1.3 : 1) });
    if (!elder) G.push({ pal: 7, cell: .010, k: .014, prims: mir((s) => c([s * .012, .884, .078], [s * .066, .848, .076], .014, .010, 3)) });
  }
  if (hat === 'braid') { for (const s of [-1, 1]) G.push({ pal: 7, cell: .0135, k: .012, prims: [e([s * .115, .755, -.028], [.026, .028, .026], 3), e([s * .124, .715, -.026], [.024, .026, .024], 17), e([s * .128, .678, -.022], [.021, .024, .021], 17), e([s * .129, .644, -.018], [.016, .022, .016], 17)] }, { pal: 8, cell: .011, k: .01, prims: [e([s * .1285, .661, -.020], [.020, .010, .020], 17)] }); G.push({ pal: 7, cell: .014, k: .03, prims: [e([0, .895, .034], [.088, .030, .070], 3)] }, { pal: 8, cell: .011, k: .01, prims: [...[0, 1, 2, 3, 4].map((i) => e([.075 + Math.cos(i * 1.257) * .016, .878 + Math.sin(i * 1.257) * .016, .062], [.011, .011, .009], 3))] }); }
  return (geoCache[kind] = skinned(G, X));
}
// --- kadro: geliş sırasıyla
const W = (s) => s.split(' ');
export const CAST_ = [
  // ad, gövde türü, meslek, boy, renkler (ten gömlek yelek şalvar çarık kuşak başlık saç önlük koyu)
  ['Hasan Usta', 'm-kasket-m', 'usta', 1.0, W('#e3a981 #f3ead6 #33517a #5a4636 #6a3f26 #b63a2c #4d4a44 #3a2a20 #c98a3a #2a1a14')],
  ['Elif', 'f-scarf-n', 'çiftçi', .97, W('#edb892 #f7ecd8 #a83a3a #2f6f74 #7a4528 #e0a235 #f0c04a #5b3520 #f4ead6 #2c1a14')],
  ['Nasuh Dede', 'dede-takke-b', 'ozan', .95, W('#dba27c #dfe5dc #6d5a3e #46505c #5b3a26 #8c2f2a #f4efe2 #ece8de #b88a4a #2a1a14')],
  ['Zeynep', 'f-scarf-n', 'fırıncı', .99, W('#e8b18a #f2d9b8 #2f6f5e #7d3b52 #7a4528 #f0e2c4 #d8453a #4a2c1c #fbf4e4 #2c1a14')],
  ['Yusuf', 'm-straw-n', 'çiftçi', 1.02, W('#d99d72 #cfe0e6 #7a5a34 #3d5a45 #6a3f26 #d88a2c #e8c878 #4a3020 #c98a3a #2a1a14')],
  ['Can', 'boy-yün-n', 'çocuk', .70, W('#efbd98 #f2c14e #3f7f86 #4a5a7a #a0522d #d8453a #c8372d #5a3a22 #f4ead6 #2c1a14')],
  ['Emine', 'f-scarf-n', 'dokumacı', .98, W('#eab48e #e9dfee #5b4a8a #35577d #7a4528 #e3667e #4fb0a8 #3b2418 #f7e3b0 #2c1a14')],
  ['Defne', 'girl-braid-n', 'çocuk', .68, W('#f1c19c #fdf3e0 #fdf3e0 #d9546a #b5482f #f4ead6 #d9546a #6b3f22 #f5b8c4 #2c1a14')],
  ['Balıkçı Kemal', 'm-yün-m', 'balıkçı', 1.0, W('#d2956c #e8eef0 #274b6d #6b6f73 #4b3324 #2f7fb8 #1f3f63 #8a8077 #c98a3a #2a1a14')],
  ['Hacer Nine', 'nine-scarf-n', 'nine', .90, W('#dfa883 #e6d8ec #7b5a86 #4d5b4a #5b3a26 #cfa24a #f6f1e6 #d8d2c8 #d9c9a4 #2a1a14')],
  ['Ömer', 'm-none-m', 'değirmenci', 1.04, W('#dba176 #f6f1e4 #c9b48a #7c6a4e #5b3a26 #a8433a #ffffff #33241c #e8e0cc #2a1a14')],
  ['Meryem', 'f-scarf-n', 'okuyan', .96, W('#efbf9b #fbeedd #3f7f86 #b9692f #7a4528 #f0c04a #8fc1a9 #6a3d22 #fdf6e6 #2c1a14')],
  ['Ali', 'boy-kasket-n', 'çocuk', .74, W('#e2aa82 #dfe9e0 #8a4b38 #5b6b48 #7a4528 #e0a235 #6a5a4a #3a281c #f4ead6 #2c1a14')],
  ['Çoban Rıza', 'm-keçe-m', 'çoban', 1.01, W('#cf9168 #e7dcc4 #8d8371 #4d4438 #5b3a26 #a33a2c #efe7d4 #54402f #c98a3a #2a1a14')],
  ['Gülsüm', 'f-scarf-n', 'bahçıvan', 1.0, W('#e6ae88 #f9e3d0 #b5517a #41663f #7a4528 #f3dca0 #e98a4a #4a2c1c #d8ecd8 #2c1a14')],
  ['Ece', 'girl-braid-n', 'çocuk', .64, W('#f3c6a2 #e4f0f4 #e4f0f4 #4b86b4 #a0522d #f4ead6 #f0c04a #9a6a34 #f0c04a #2c1a14')],
  ['Salih', 'm-kasket-n', 'usta', 1.03, W('#dea680 #e8c890 #4f6b4a #473d4e #6a3f26 #33517a #7a6a50 #2f221a #c98a3a #2a1a14')],
  ['Nergis', 'f-scarf-n', 'çiftçi', .95, W('#ecb893 #eef3e4 #c9782f #5b3f6b #7a4528 #8fc1a9 #f4ead6 #55331e #f5c9b8 #2c1a14')],
  ['Veli', 'm-straw-m', 'çiftçi', .99, W('#d59a70 #f4e6d0 #8c3b34 #56603a #5b3a26 #e0a235 #dcb868 #5a4632 #c98a3a #2a1a14')],
  ['Hatice', 'f-scarf-n', 'fırıncı', 1.0, W('#e4ab84 #fbf1df #37598a #8c6a2f #7a4528 #d8453a #b9c7e8 #3b2418 #fbf4e4 #2c1a14')],
];
// --- hareket kanalları: hepsi sayı, iki hareket arasında düz harmanlanır; eklem çözümü (IK) sonra yapılır
export const HIP = 0, HRT = 3, SPN = 6, CHS = 9, HED = 12, FL = 15, FR = 20, HL = 25, HR = 28, EL = 31, ER = 34, WL = 37, WR = 40, RWL = 43, RWR = 44, EYE = 45, TOL = 46, KL = 52, KR = 55, NC = 58;
export const s3 = (C, i, x, y, z) => { C[i] = x; C[i + 1] = y; C[i + 2] = z; };
export function stand(C) { C.fill(0); s3(C, FL, .070, 0, .004); C[FL + 4] = .20; s3(C, FR, -.070, 0, -.004); C[FR + 4] = -.20; s3(C, HL, .162, .368, .030); s3(C, HR, -.162, .368, .030); s3(C, EL, .5, -.15, -1); s3(C, ER, -.5, -.15, -1); s3(C, KL, .22, 0, 1); s3(C, KR, -.22, 0, 1); C[EYE] = 1; }
const Q = Array.from({ length: NB }, () => new T.Quaternion()), Pq = Array.from({ length: NB }, () => new T.Vector3()), _e = new T.Euler(0, 0, 0, 'YXZ'), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _w = new T.Vector3(), _d = new T.Vector3(), _p = new T.Vector3(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _m = new T.Matrix4(), _t = new T.Vector3();
const R0 = B_.map((b) => new T.Vector3(b[1], b[2], b[3])), OFF = B_.map((b, i) => (b[0] < 0 ? R0[i].clone() : R0[i].clone().sub(R0[b[0]])));
const eul = (C, i, out) => out.setFromEuler(_e.set(C[i], C[i + 1], C[i + 2], 'YXZ'));
const child = (i, p) => { Pq[i].copy(OFF[i]).applyQuaternion(Q[p]).add(Pq[p]); };
// iki kemikli çözüm; dinlenmede uzuv aşağı bakar. sgn: diz öne (+), dirsek arkaya (-)
function limb(a, b, L1, L2, tgt, hint, sgn) {
  _d.copy(tgt).sub(Pq[a]); let L = _d.length() || 1e-4; _d.multiplyScalar(1 / L); L = clamp(L, Math.abs(L1 - L2) + .004, L1 + L2 - .0015);
  _p.copy(hint).addScaledVector(_d, -hint.dot(_d)); if (_p.lengthSq() < 1e-5) _p.set(0, 0, sgn).addScaledVector(_d, -sgn * _d.z); _p.normalize();
  const ca = clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca); _v.copy(_d).multiplyScalar(ca).addScaledVector(_p, sa); // üst kemik yönü
  _y.copy(_v).negate(); _z.copy(_p).multiplyScalar(sgn).addScaledVector(_y, -_y.dot(_p) * sgn).normalize(); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); Q[a].setFromRotationMatrix(_m);
  Pq[b].copy(Pq[a]).addScaledVector(_v, L1); _w.copy(Pq[a]).addScaledVector(_d, L).sub(Pq[b]).normalize(); _y.copy(_w).negate(); _z.crossVectors(_x, _y).normalize(); _m.makeBasis(_x, _y, _z); Q[b].setFromRotationMatrix(_m);
}
const propMat = () => (propMat.m ??= solid({ wrap: .32, side: T.DoubleSide }));
export class Person {
  constructor(i, scene) {
    const cs = CAST_[i % CAST_.length]; this.i = i; [this.name, this.kind, this.job, this.scale] = cs; this.kid = this.scale < .8; this.g = new T.Group(); this.g.rotation.order = 'YXZ'; scene.add(this.g);
    this.pal = cs[4].map((h) => { const l = lin(h); return new T.Vector3(Math.sqrt(l[0]), Math.sqrt(l[1]), Math.sqrt(l[2])); });
    this.mat = solid({ palette: this.pal, wrap: .42, inject: { VPRE: 'vC=mix(vC,vC*vec3(1.28,.62,.55),aCol.b);' } });
    const bones = B_.map(() => new T.Bone()); this.sk = new T.Skeleton(bones, B_.map(() => new T.Matrix4())); this.sk.computeBoneTexture(); const sk = this.sk; sk.update = () => { if (sk.dirty) { sk.boneTexture.needsUpdate = true; sk.dirty = false; } };
    this.mesh = mesh(bodyGeo(this.kind), this.mat, { Type: T.SkinnedMesh, reflect: true }); this.mesh.bindMode = 'detached'; this.mesh.bind(this.sk, new T.Matrix4()); this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 1.1); this.g.add(this.mesh); this.g.scale.setScalar(this.scale);
    this.C = new Float32Array(NC); this.A = new Float32Array(NC); this.Z = new Float32Array(NC); stand(this.C); this.A.set(this.C); this.w = 1; this.wt = .3; this.act = null; this.t = 0; this.ph = 0; this.ev = 0; this.blinkT = Math.random() * 3; this.look = [0, 0]; this.lookT = [0, 0]; this.tail = [0, 0, 0, 0]; this.hold = {}; this.sd = i * 7.31; this.speed = 0; this.fy = [0, 0];
    this.P = Array.from({ length: NB }, () => new T.Vector3()); this.Q = Array.from({ length: NB }, () => new T.Quaternion()); this.toolP = new T.Vector3(); this.toolQ = new T.Quaternion(); this.vis = 1; this.headK = this.kid ? 1.20 : 1;
  }
  get x() { return this.g.position.x; } get y() { return this.g.position.y; } get z() { return this.g.position.z; } get yaw() { return this.g.rotation.y; }
  // hareketi değiştir; önceki duruştan yumuşak geçer
  play(fn, o = {}) { if (this.act === fn && !o.force) { Object.assign(this.o, o); return this; } this.act = fn; this.o = { ...o }; this.t = o.t0 ?? 0; this.ev = -1; this.Z.set(this.C); this.w = 0; this.wt = o.fade ?? .32; return this; }
  // tut('r'|'l'|'tool'|'chest'|'head', geometri)
  take(slot, geo, scale = 1) { let h = this.hold[slot]; if (!geo) { if (h) h.visible = false; return null; } if (!h) { h = this.hold[slot] = mesh(geo, propMat(), { reflect: true }); this.g.add(h); h.matrixAutoUpdate = false; } h.geometry = geo; h.visible = true; h.userData.s = scale; h.userData.geo = geo; return h; }
  drop() { for (const k in this.hold) this.hold[k].visible = false; }
  update(dt, env) {
    this.t += dt; const A = this.A, C = this.C; stand(A); if (this.act) this.act(A, this, this.t, this.o, dt, env); this.w = Math.min(1, this.w + dt / this.wt); const k = this.w >= 1 ? 1 : this.w * this.w * (3 - 2 * this.w), Z = this.Z; if (k >= 1) C.set(A); else for (let i = 0; i < NC; i++) C[i] = Z[i] + (A[i] - Z[i]) * k;
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.8 + Math.random() * 3.6; const bl = this.blinkT < .13 ? Math.abs(this.blinkT - .065) / .065 : 1;
    for (let i = 0; i < 2; i++) this.look[i] = damp(this.look[i], this.lookT[i], 5, dt); if (!env.solve) return; this.solve(C, bl, dt);
  }
  solve(C, bl, dt) {
    Pq[0].set(C[0], R0[0].y + C[1], C[2]); eul(C, HRT, Q[0]); child(1, 0); Q[1].copy(Q[0]).multiply(eul(C, SPN, _q)); child(2, 1); Q[2].copy(Q[1]).multiply(eul(C, CHS, _q)); child(3, 2); _q.setFromEuler(_e.set(C[HED] + this.look[1], C[HED + 1] + this.look[0], C[HED + 2], 'YXZ')); Q[3].copy(Q[2]).multiply(_q); const hk = this.headK; Pq[16].copy(OFF[16]).multiplyScalar(hk).applyQuaternion(Q[3]).add(Pq[3]); Q[16].copy(Q[3]); Pq[17].copy(OFF[17]).multiplyScalar(hk).applyQuaternion(Q[3]).add(Pq[3]);
    // örtü/saç ucu: basit yay
    const tl = this.tail, yaw = this.g.rotation.y; const dy = this.pyaw === undefined ? 0 : Math.atan2(Math.sin(yaw - this.pyaw), Math.cos(yaw - this.pyaw)); this.pyaw = yaw; const d2 = Math.min(dt, .05), tx = -clamp(this.speed * .55, 0, .9) - C[SPN] * .7 - C[HED] * .6, tz = clamp(-dy / Math.max(dt, .001) * .18, -.7, .7); tl[2] += ((tx - tl[0]) * 95 - tl[2] * 9) * d2; tl[3] += ((tz - tl[1]) * 95 - tl[3] * 9) * d2; tl[0] = clamp(tl[0] + tl[2] * d2, -1.3, 1.0); tl[1] = clamp(tl[1] + tl[3] * d2, -1, 1); Q[17].copy(Q[3]).multiply(_q.setFromEuler(_e.set(tl[0] * -1, 0, tl[1], 'YXZ')));
    for (const [a, h, el, rw, wr] of [[4, HL, EL, RWL, WL], [7, HR, ER, RWR, WR]]) {
      child(a, 2); _t.set(C[h], C[h + 1], C[h + 2]).sub(R0[2]).applyQuaternion(Q[2]).add(Pq[2]); const w = C[rw]; if (w > 0) { _t.x = lerp(_t.x, C[h], w); _t.y = lerp(_t.y, C[h + 1], w); _t.z = lerp(_t.z, C[h + 2], w); }
      const hint = this._h ??= new T.Vector3(); hint.set(C[el], C[el + 1], C[el + 2]).applyQuaternion(Q[2]); limb(a, a + 1, UA, LA, _t, hint, -1); child(a + 2, a + 1); Q[a + 2].copy(Q[a + 1]).multiply(eul(C, wr, _q));
    }
    for (const [a, f, kn, n] of [[10, FL, KL, 0], [13, FR, KR, 1]]) {
      child(a, 0); const pit = C[f + 3], y = C[f + 1] + this.fy[n]; Q[a + 2].setFromEuler(_e.set(pit, C[f + 4], 0, 'YXZ')); // topuk ya da parmak ucu üzerinde döner
      const pz = pit > 0 ? .062 : -.03; _v.set(0, 0, pz).applyQuaternion(_q.setFromEuler(_e.set(0, C[f + 4], 0, 'YXZ'))); _w.set(0, .05, -pz).applyQuaternion(Q[a + 2]); _t.set(C[f] + _v.x + _w.x, y + _w.y, C[f + 2] + _v.z + _w.z); const hint = this._h; hint.set(C[kn], C[kn + 1], C[kn + 2]); limb(a, a + 1, UL, LL, _t, hint, 1); Pq[a + 2].copy(OFF[a + 2]).applyQuaternion(Q[a + 1]).add(Pq[a + 1]);
    }
    const M = this.sk.boneMatrices; for (let i = 0; i < NB; i++) { let sx = 1, sy = 1; if (i === 3 || i === 17) sx = sy = hk; if (i === 16) { sx = hk; sy = hk * Math.max(.08, C[EYE] * bl); } _w.copy(R0[i]).multiply(_v.set(sx, sy, sx)).negate().applyQuaternion(Q[i]).add(Pq[i]); _m.makeRotationFromQuaternion(Q[i]); const E = _m.elements, o = i * 16; M[o] = E[0] * sx; M[o + 1] = E[1] * sx; M[o + 2] = E[2] * sx; M[o + 3] = 0; M[o + 4] = E[4] * sy; M[o + 5] = E[5] * sy; M[o + 6] = E[6] * sy; M[o + 7] = 0; M[o + 8] = E[8] * sx; M[o + 9] = E[9] * sx; M[o + 10] = E[10] * sx; M[o + 11] = 0; M[o + 12] = _w.x; M[o + 13] = _w.y; M[o + 14] = _w.z; M[o + 15] = 1; } this.sk.dirty = true;
    // eldekiler
    const h = this.hold; for (const s in h) { const o = h[s]; if (!o.visible) continue; const sc = o.userData.s; if (s === 'r' || s === 'l') { const b = s === 'r' ? 9 : 6; _q.copy(Q[b]).multiply(_q2.setFromEuler(_e.set(Math.PI / 2, 0, 0, 'YXZ'))); _v.set(0, -.030, .004).applyQuaternion(Q[b]).add(Pq[b]); } else if (s === 'head') { _q.copy(Q[3]); _v.set(0, .262 * hk, 0).applyQuaternion(Q[3]).add(Pq[3]); } else { const cs = s === 'chest'; if (cs) { _q.copy(Q[2]); _v.set(0, 0, 0).applyQuaternion(Q[2]).add(Pq[2]); } else { _v.set(C[TOL], C[TOL + 1], C[TOL + 2]); _q.setFromEuler(_e.set(C[TOL + 3], C[TOL + 4], C[TOL + 5], 'YXZ')); const rw = C[RWR]; if (rw < 1) { _q2.copy(Q[2]).slerp(_q2.clone().identity(), rw); _w.copy(_v).sub(R0[2]).applyQuaternion(Q[2]).add(Pq[2]); _v.lerp(_w, 1 - rw); _q.premultiply(_q2); } } } o.matrix.compose(_v, _q, _w.set(sc, sc, sc)); o.matrixWorldNeedsUpdate = true; }
    if (this.want) { for (const b of this.want) { this.P[b].copy(Pq[b]); this.Q[b].copy(Q[b]); } }
  }
  // kemik noktasının dünya konumu
  bone(b, x = 0, y = 0, z = 0, out = new T.Vector3()) { this.want ??= new Set(); this.want.add(b); return out.set(x, y, z).applyQuaternion(this.Q[b]).add(this.P[b]).applyMatrix4(this.g.matrixWorld); }
}
// iki elle tutulan alet: konum + yön; eller sapın üstünde a ve b noktalarında
const gv = new T.Vector3(), gq = new T.Quaternion();
export function grip(C, x, y, z, rx, ry, rz, a = 0, b = .2, swap = false) { s3(C, TOL, x, y, z); s3(C, TOL + 3, rx, ry, rz); gq.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); const A = swap ? HL : HR, B = swap ? HR : HL; gv.set(0, a, 0).applyQuaternion(gq); s3(C, A, x + gv.x, y + gv.y, z + gv.z); gv.set(0, b, 0).applyQuaternion(gq); s3(C, B, x + gv.x, y + gv.y, z + gv.z); }
export { TAU, clamp, lerp, rng, smooth };
