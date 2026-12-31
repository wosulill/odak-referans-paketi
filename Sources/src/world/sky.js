// Gökyüzü ve günün ışığı. Anahtar kareler arasında yumuşak geçiş yapar; mevsim ve hava üstüne biner.
import * as T from 'three';
import { U, shader, mesh, COMMON } from '../core/materials.js';
import { clamp, lerp, smooth, damp } from '../core/util.js';
const C = (h) => new T.Color(h);
// saat, güneş rengi, güç, gök tepe, ufuk, güneş sisi, ortam gök, ortam ufuk, ortam yer, ortam gücü, pozlama, sis, gece, lamba
const KEYS = [
  [0, '#8fb0ff', 0.65, '#081331', '#1b3352', '#7f97c9', '#33508f', '#263c62', '#151f30', .92, 1.10, 1.0, 1, 1],
  [4.6, '#8fb0ff', 0.59, '#0e1c44', '#33426a', '#8a93c2', '#38538f', '#2e3f66', '#171f30', .92, 1.10, 1.3, 1, 1],
  [5.7, '#b39ad0', 0.15, '#2b4482', '#c78f94', '#ff9c78', '#5e74ae', '#7d6a86', '#2c2836', .95, 1.08, 1.9, .55, .8],
  [6.6, '#ffab6b', 1.29, '#4f7dbb', '#ffc9a0', '#ffb06a', '#7f9bcf', '#b99a8c', '#4c4334', .92, 1.04, 2.0, .06, .22],
  [8.2, '#ffdcaa', 1.96, '#4288cf', '#dfe9e2', '#ffe2ae', '#86a9da', '#a8b09c', '#59552f', .86, 1.0, 1.2, 0, 0],
  [12.5, '#fff0d6', 2.24, '#3a83d0', '#cfe4ea', '#fff2cf', '#8ab2e4', '#a9b8a4', '#666232', .86, .97, .85, 0, 0],
  [16, '#ffe3b2', 2.13, '#4387cc', '#e0e6d8', '#ffe0a4', '#87a9d8', '#adae98', '#645a30', .86, 1.0, .95, 0, 0],
  [18.1, '#ffb45f', 1.85, '#5580ba', '#ffd7a2', '#ffb560', '#8398c8', '#bd9f80', '#5f4a2c', .88, 1.05, 1.3, 0, .06],
  [19.3, '#ff7a3e', 1.06, '#46568f', '#ffa477', '#ff8347', '#7280b8', '#a87f80', '#493a34', .94, 1.10, 1.6, .18, .55],
  [20.2, '#c07bb0', 0.12, '#1f2f66', '#8a6a8e', '#d9787e', '#4a5b9a', '#5c537c', '#27263a', .98, 1.14, 1.5, .68, .95],
  [21.2, '#8fb0ff', 0.56, '#0c1a42', '#28406a', '#7f97c9', '#36539a', '#2a4068', '#161f31', .94, 1.12, 1.15, 1, 1],
  [24, '#8fb0ff', 0.65, '#081331', '#1b3352', '#7f97c9', '#33508f', '#263c62', '#151f30', .92, 1.10, 1.0, 1, 1],
].map((k) => [k[0], C(k[1]), k[2], C(k[3]), C(k[4]), C(k[5]), C(k[6]), C(k[7]), C(k[8]), ...k.slice(9)]);
export const SEASONS = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];
const GRASS = [['#43803a', '#6fab48', '#abc862'], ['#3d7232', '#68a045', '#a9bd5c'], ['#66652f', '#93853a', '#bf9c52'], ['#62654a', '#8b8763', '#aba481']].map((r) => r.map(C));
export const sky = { hour: 14, night: 0, lamp: 0, exposure: 1, sunUp: 1, season: 1, rain: 0, snowfall: 0, fog: 0, moonPhase: .7, warmth: 0, sunDir: new T.Vector3() };
const tmp = C(0), grey = C(0);
function sunVector(h, out) { // 40° enlem, yaz-kış arası yumuşatılmış eğiklik
  const H = ((h - 12.6) / 12) * Math.PI * .97, lat = .66, dec = .27, sA = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), alt = Math.asin(clamp(sA, -1, 1)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)), a = Math.max(alt, .20);
  return out.set(-Math.sin(az) * Math.cos(a), Math.sin(a), Math.cos(az) * Math.cos(a)).normalize();
}
export function remapHour(h, season) { // kışın gün kısalır
  const [r, s] = season === 3 ? [7.6, 17.6] : season === 1 ? [5.9, 20.1] : [6.5, 19.1], R = 6.2, SS = 19.4;
  if (h >= r && h <= s) return lerp(R, SS, (h - r) / (s - r)); const n = h < r ? h + 24 : h, len = 24 - s + r, t = (n - s) / len; return (SS + t * (24 - SS + R)) % 24;
}
export function setSky(rawHour, season, weather = {}) {
  const h = remapHour(((rawHour % 24) + 24) % 24, season); let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (h - a[0]) / (b[0] - a[0])), mix = (k, tgt) => tgt.copy(a[k]).lerp(b[k], t), num = (k) => lerp(a[k], b[k], t);
  const { rain = 0, snowfall = 0, fog = 0 } = weather, ov = Math.max(rain, snowfall * .75, fog * .5), night = num(12);
  sky.hour = h; sky.night = night; sky.lamp = Math.max(num(13), ov * .35 * (1 - night)); sky.season = season; Object.assign(sky, { rain, snowfall, fog });
  const sunI = num(2) * (1 - .78 * ov); mix(1, U.uSunCol.value).multiplyScalar(sunI * 1);
  if (h > 5.75 && h < 20.1) { sunVector(h, U.uSunDir.value); sky.sunUp = 1; } else { const q = ((h + 24 - 20) % 24) / 10 - .5; U.uSunDir.value.set(.42 - q * .5, .80, -.38 + q * .1).normalize(); sky.sunUp = 0; }
  sky.sunDir.copy(U.uSunDir.value);
  mix(3, U.uSkyTop.value); mix(4, U.uSkyHor.value); mix(5, U.uFogSun.value); const aI = num(9); mix(6, U.uSkyCol.value).multiplyScalar(aI); mix(7, U.uHorCol.value).multiplyScalar(aI); mix(8, U.uGndCol.value).multiplyScalar(aI);
  // kapalı hava: gri, düz ışık
  const day = 1 - night; for (const [u, k] of [[U.uSkyTop, .75], [U.uSkyHor, .55], [U.uFogSun, .8], [U.uSkyCol, .45], [U.uHorCol, .3]]) { const l = u.value.r * .3 + u.value.g * .55 + u.value.b * .15; grey.setRGB(l * .92, l * .98, l * 1.06); u.value.lerp(grey, ov * k); }
  U.uSkyTop.value.multiplyScalar(1 - ov * .35); U.uSkyCol.value.multiplyScalar(1 + ov * .15 * day);
  if (season === 3) { U.uHorCol.value.lerp(tmp.setRGB(.42, .5, .62), .3 * day); U.uGndCol.value.lerp(tmp.setRGB(.36, .42, .52), .5 * day); }
  U.uNight.value = night; U.uLamp.value = sky.lamp; sky.exposure = num(10) * (1 + ov * .1); sky.warmth = smooth(16.5, 18.6, h) * (1 - smooth(19.4, 20.3, h)) + (1 - smooth(6.6, 8.6, h)) * smooth(5.4, 6.4, h);
  U.uFog.value.y = (.0058 + .012 * fog + .005 * rain + .006 * snowfall) * num(11); U.uFog.value.z = .028 * (1 - .6 * ov);
  U.uCloud.value.x = lerp(.52, .12, ov) * lerp(1, .5, night);
}
const seasonW = [0, 1, 0, 0]; let snowT = 0, wetT = 0;
export function setSeason(season, dt = 99, weather = {}) {
  for (let i = 0; i < 4; i++) seasonW[i] = damp(seasonW[i], i === season ? 1 : 0, 1.1, dt); U.uLeaf.value.set(...seasonW);
  for (const [u, k] of [[U.uGrassA, 0], [U.uGrassB, 1], [U.uGrassC, 2]]) { u.value.setRGB(0, 0, 0); for (let i = 0; i < 4; i++) { tmp.copy(GRASS[i][k]).multiplyScalar(seasonW[i]); u.value.add(tmp); } }
  snowT = damp(snowT, season === 3 ? 1 : 0, .7, dt); wetT = damp(wetT, (weather.rain || 0), .5, dt); U.uSnow.value = snowT; U.uWet.value = wetT; U.uRain.value = weather.rain || 0;
}
export const DOME_F = /* glsl */`
varying vec3 vD; ${COMMON} uniform vec3 uSkyTop; uniform vec4 uMoon; uniform float uOver;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
void main(){
  vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uSkyHor,uSkyTop,1.-exp(-y*3.4)); c=mix(c,uSkyHor*1.04,exp(-y*14.)*.6);
  float s=sat(dot(d,uSunDir)); float day=1.-uNight;
  c=mix(c,uFogSun,pow(s,7.)*.65*day); c+=uSunCol*(pow(s,900.)*9.+pow(s,60.)*.16)*day*(1.-uOver);
  // yıldız ve ay
  if(uNight>.02){ vec3 g=d*170.; vec3 id=floor(g); float r=h31(id); vec3 f=fract(g)-.5; float st=smoothstep(.985,1.,r)*smoothstep(.34,.0,length(f))*(.55+.45*sin(uTime*(1.+r*3.)+r*70.)); float mw=smoothstep(.45,.9,nz(d.xz*.5+d.y*.3).r)*.05; c+=(st*1.1+mw)*vec3(.85,.92,1.)*uNight*smoothstep(.02,.3,d.y)*(1.-uOver);
    float m=dot(d,uMoon.xyz); float disc=smoothstep(.99925,.99945,m); vec3 mt=nz(d.xz*5.+d.y).rrr; c=mix(c,vec3(1.35,1.38,1.3)*(.72+.4*mt.r),disc*uNight*(1.-uOver*.8)); c+=vec3(.35,.45,.7)*pow(sat(m),180.)*.55*uNight; }
  // bulutlar
  vec2 q=d.xz/(d.y+.16)*.085+uCloud.yz*.6; float n=nz(q).r*.58+nz(q*2.3+.2).r*.27+nz(q*5.7+.5).g*.15; float cv=smoothstep(mix(.52,.28,uOver),mix(.74,.62,uOver),n)*smoothstep(.0,.16,d.y);
  float n2=nz(q-uSunDir.xz*.018).r*.58+nz((q-uSunDir.xz*.018)*2.3+.2).r*.42; float li=sat(.62+(n-n2)*3.2);
  vec3 cc=mix(uSkyCol*.95+uSkyHor*.25,uSunCol*.30+uSkyHor*.42,li); c=mix(c,cc,cv*mix(.86,.9,uOver));
  gl_FragColor=vec4(c,1.);
}`;
export function makeDome() {
  const un = { uMoon: { value: new T.Vector4(-.35, .42, -.84, 0).normalize() }, uOver: { value: 0 } };
  const m = shader({ v: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*10.,1.); gl_Position=p.xyww; }', f: DOME_F, uniforms: un, depthF: false, side: T.BackSide, depthWrite: false });
  const o = mesh(new T.SphereGeometry(1, 24, 16), m, { cast: false, cull: false, order: 1, reflect: true }); o.name = 'gök'; o.userData.un = un; return o;
}
