import * as T from 'three';
import { U } from './core/shared.js';
import { makeNoise } from './core/noise.js';
import { Renderer } from './core/renderer.js';
import { makeTerrain, makeMountains } from './world/terrain.js';
import { makeWater, resetFoam } from './world/water.js';
import { makeDome, setSky, setSeason, sky } from './world/sky.js';
import { makeAtlas, LU } from './world/foliage.js';
import { plantForest, stampTrees, makeGrass, makeFlowers, scatter } from './world/flora.js';
import { ground, drawLamps } from './world/ground.js';
import { makeWillow, dressWillow, tickWillow, willow, willowScale } from './world/willow.js';
import { makeFire, tickFire, makeParticles, tickParticles, makeWeather, makeCritters, fire } from './world/fx.js';
import { WILLOW } from './world/layout.js';
import { studio } from './studio.js'; import { people } from './studio2.js'; import { preview } from './onizleme.js';
const P = new URLSearchParams(location.search);
const LIVE = ![...P].length, t0 = performance.now();
U.uNoise.value = makeNoise(); LU.uAtlas.value = makeAtlas();
const canvas = document.createElement('canvas'); document.body.append(canvas); canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%';
const R = new Renderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .5, 420);
const dome = makeDome(); scene.add(dome, makeMountains(), makeTerrain(), makeWater());
plantForest(scene); stampTrees(); scatter(scene); const grass = makeGrass(scene); const fl = makeFlowers(scene); makeWillow(scene); makeFire(scene); makeParticles(scene); const wx = makeWeather(scene), cr = makeCritters(scene); ground.freeze(); ground.upload(); resetFoam();
const tt = performance.now() - t0;
const g = (k, d) => (P.has(k) ? +P.get(k) : d);
const az = g('az', 18) * Math.PI / 180, el = g('el', 34) * Math.PI / 180, D = g('d', 38), tx = g('x', 0), tz = g('z', 0);
const tgt = new T.Vector3(tx, .4, tz); cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * D, tgt.y + Math.sin(el) * D, tgt.z + Math.cos(az) * Math.cos(el) * D); cam.lookAt(tgt);
R.q.pr = 1; R.q.msaa = g('msaa', 4); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.resize(innerWidth, innerHeight);
setSky(g('h', 15), g('s', 1), { rain: g('rain', 0), snowfall: g('snow', 0), fog: g('fog', 0) }); setSeason(g('s', 1));
U.uFog.value.x = D + 14; R.focus.copy(tgt); R.span = D * .62; R.camDist = D;
dressWillow(Array.from({ length: g('rib', 40) }, (_, i) => ({ c: i })), g('hours', 12), true); { const sc = willowScale(); drawLamps(willow.lamps.map((a) => ({ x: WILLOW.x + a.x * sc, z: WILLOW.z + a.z * sc, r: 3.2, c: [1, .62, .24], k: .16 }))); }
fire.size = fire.target = 1; for (let i = 0; i < 160; i++) { U.uTime.value += .05; tickFire(.05); tickParticles(.05); } U.uTime.value = 20; tickWillow(.01);
if (P.has('studio')) studio(scene, P); if (P.has('people')) { const a = performance.now(); people(scene, P); console.log('people', (performance.now() - a).toFixed(0), 'ms'); } if (P.has('notrees')) scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.aInst && !willow.group.getObjectById(o.id)) o.visible = false; if (o.isInstancedMesh && o.count > 50 && !o.geometry.attributes.aInst) o.visible = false; });
wx.tick(tgt, D, sky); cr.tick(sky.night, g('s', 1), sky.rain);
const live = LIVE ? preview(scene, cam, R, wx, cr) : null; let last = 0; let n = 0; function loop(ms) { U.uTime.value = 20 + ms / 1000; U.uWind.value.w = U.uTime.value * 1.6; if (live) { live(Math.min(.05, Math.max(0, ms - last) / 1000), U.uTime.value); last = ms; } const a = performance.now(); R.render(scene, cam); if (n < 3) console.log('frame', n, (performance.now() - a).toFixed(0), 'ms calls', R.r.info.render.calls, 'tris', R.r.info.render.triangles); n++; if (n < g('n', LIVE ? 1e9 : 3)) requestAnimationFrame(loop); }
{ const L = []; scene.traverse((o) => { if (o.isMesh) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1); L.push([o.name || o.geometry.type, Math.round(n), o.layers.mask]); } }); const A = {}; L.forEach(([k, n, m]) => { const q = k + '/' + m; (A[q] ??= [0, 0]); A[q][0]++; A[q][1] += n; }); console.log(JSON.stringify(A)); }
console.log('setup', tt.toFixed(0), 'ms'); loop(0);
