// Önizleme: adres parametresi yokken açılan, gezilebilen canlı vadi. Oyun mantığı değildir.
import * as T from 'three'; import { Building } from './build/catalog.js'; import { Person } from './life/people.js'; import * as A from './life/poses.js'; import { prop } from './life/props.js';
import { heightAt, WILLOW } from './world/layout.js'; import { stamp, ground, drawLamps } from './world/ground.js'; import { setSky, sky } from './world/sky.js'; import { fire, tickFire, tickParticles, smoke } from './world/fx.js'; import { tickWillow, willow, willowScale } from './world/willow.js'; import { U } from './core/shared.js'; import { clamp } from './core/util.js';
export function preview(scene, cam, R, wx, cr) {
  const sc = willowScale(), lamps = willow.lamps.map((a) => ({ x: WILLOW.x + a.x * sc, z: WILLOW.z + a.z * sc, r: 3.2, c: [1, .62, .24], k: .16 }));
  const B = [[1, 7.4, -5.2, 0, 1, 0], [1, 11, -3.6, -.2, 2, 1], [4, 11.4, 1.6, -.2, 1, 0], [2, 7, 3.4, 0, 1, 0], [3, 3.4, -6.4, 0, 1, 0], [9, 2.6, 6.2, 0, 2, 0], [0, -1.2, 5.6, .5, 1, 0]].map(([n, x, z, rot, seed, lvl]) => {
    const b = new Building(n, x, heightAt(x, z), z, rot, seed, lvl, scene); b.setProg(1); if (b.dyn.cu) b.dyn.cu.uGrow.value = .95; stamp(2, x, z, .6, 1, { hx: b.m.hx, hz: b.m.hz, rot, soft: .7 }); stamp(1, x, z, .9, .62, { hx: b.m.hx * .8, hz: b.m.hz * .8, rot, soft: .9 });
    for (const l of b.m.lamps) { const w = b.world([l[0], l[2]]); lamps.push({ x: w[0], z: w[1], r: l[3], k: l[4], c: [1, .6, .24] }); } b.sm = (b.m.smoke || []).map((s) => ({ s, st: {} })); return b; });
  ground.upload(); drawLamps(lamps); const P = [];
  const add = (i, x, z, yaw, fn, hold, o = {}) => { const p = new Person(i, scene); p.g.position.set(x, heightAt(x, z), z); p.g.rotation.y = yaw; if (hold) p.take(hold[0], prop(hold[1])); p.play(fn, o); P.push(p); return p; };
  const seat = (i, k, fn, hold) => { const s = fire.seats[k]; add(i, s.x, s.z, s.a, fn, hold, { seat: s.y - heightAt(s.x, s.z) }); };
  seat(2, 1, A.saz, ['tool', 'saz']); seat(6, 3, A.tea, ['r', 'glass']); seat(9, 5, A.clap); add(0, fire.block.x, fire.block.z - .6, 0, A.split, ['tool', 'axe']); add(4, 6.1, 4.3, 2.6, A.scythe, ['tool', 'scythe']); add(3, 3.38, 7.22, Math.PI, A.knead, null, { h: .54 }); add(11, -2, -6.2, .6, A.read, ['tool', 'book'], { seat: 0 });
  const kids = [5, 7].map((i, k) => ({ p: add(i, 2.75, 0, 0, k ? A.skip : A.run), a: k * .8 }));
  let az = .32, el = .46, D = 19, hour = 17.2; const tgt = new T.Vector3(4.2, .4, .2), ptr = new Map(), cv = R.r.domElement; cv.style.touchAction = 'none'; let pin = 0;
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; }; cv.onpointerup = cv.onpointercancel = (e) => { ptr.delete(e.pointerId); pin = 0; };
  cv.onpointermove = (e) => { const q = ptr.get(e.pointerId); if (!q) return; if (ptr.size === 1) { az -= (e.clientX - q[0]) * .005; el = clamp(el + (e.clientY - q[1]) * .004, .16, 1.15); } q[0] = e.clientX; q[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) D = clamp(D * pin / d, 6, 34); pin = d; } };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); D = clamp(D * Math.exp(e.deltaY * .001), 6, 34); }, { passive: false });
  const ui = document.createElement('div'); ui.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);max-width:92vw;padding:10px 18px;border-radius:16px;background:rgba(20,38,34,.78);color:#f6ecd6;font:15px/1.5 system-ui,sans-serif;text-align:center'; ui.innerHTML = '<b>Önizleme</b> · henüz oyun değil<br><label>Saat <input type="range" min="0" max="24" step=".1" style="width:200px;height:28px;vertical-align:middle"></label><br><small>Sürükle: döndür · Tekerlek ya da iki parmak: yaklaş</small>'; const inp = ui.querySelector('input'); inp.value = hour; inp.oninput = () => { hour = +inp.value; setSky(hour, 1, {}); }; document.body.append(ui); setSky(hour, 1, {});
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.resize(innerWidth, innerHeight); });
  return (dt, t) => {
    for (const k of kids) { k.a += dt * .5; k.p.speed = 1.37; const x = Math.cos(k.a) * 2.75, z = Math.sin(k.a) * 2.75; k.p.g.position.set(x, heightAt(x, z), z); k.p.g.rotation.y = Math.atan2(-Math.sin(k.a), Math.cos(k.a)); }
    const env = { solve: true }, be = { t, focus: 1, date: new Date() }; for (const p of P) p.update(dt, env); for (const b of B) { b.litT = sky.lamp > .35 ? 1 : 0; b.tick(dt, be); for (const q of b.sm) { const w = b.world([q.s[0], q.s[2]]); smoke(w[0], b.y + q.s[1], w[1], dt, q.st, q.s[3]); } }
    tickFire(dt); tickParticles(dt); tickWillow(dt); wx.tick(tgt, D, sky); cr.tick(sky.night, 1, 0);
    cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * D, tgt.y + Math.sin(el) * D, tgt.z + Math.cos(az) * Math.cos(el) * D); cam.lookAt(tgt); U.uFog.value.x = D + 14; R.focus.copy(tgt); R.span = D * .62; R.camDist = D;
  };
}
