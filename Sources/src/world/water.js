// Nehir: akış yönünü izleyen şerit yüzey. Köpük kıyıda, taşların ardında ve şelalede birikir.
import * as T from 'three';
import { riverX, riverHalf, riverSlope, waterLevel, WATER, CLIFF_Z } from './layout.js';
import { shader, mesh, COMMON, LIGHT, U } from '../core/materials.js';
import { clamp, smooth, rng, TAU } from '../core/util.js';
const FW = 1024, FH = 64, Z0 = -40, Z1 = 34, TW = 1.35; const foamBase = new Uint8Array(FW * FH), foam = new Uint8Array(FW * FH);
const tex = new T.DataTexture(foam, FW, FH, T.RedFormat, T.UnsignedByteType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.unpackAlignment = 1;
export const RU = { uFoam: { value: tex }, uRefl: { value: null }, uReflOn: { value: 0 }, uReflMat: { value: new T.Matrix4() }, uRip: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, -9, 0)) } };
// x,z noktasındaki engel için köpük izi (akış +z yönünde)
export function foamAt(x, z, r, k = 1, trail = 2.4, base = false) {
  const buf = base ? foamBase : foam, h = riverHalf(z), t = (x - riverX(z)) / h;
  const i0 = Math.floor((z - r * 1.6 - Z0) / (Z1 - Z0) * FW), i1 = Math.ceil((z + r + trail - Z0) / (Z1 - Z0) * FW);
  for (let i = Math.max(0, i0); i < Math.min(FW, i1); i++) for (let j = 0; j < FH; j++) {
    const zz = Z0 + (i / FW) * (Z1 - Z0), tt = ((j + .5) / FH * 2 - 1) * TW, dz = zz - z, dx = (tt - t) * h, d = Math.hypot(dx, dz);
    let v = 1 - smooth(r * .9, r * 1.55, d); if (dz > 0) { const w = r * (.95 + dz * .16), e = Math.abs(Math.abs(dx) - w * .8); v = Math.max(v, (1 - smooth(0, r * .5, e)) * Math.exp(-dz / trail * 1.7) * .8); }
    const o = j * FW + i; buf[o] = Math.max(buf[o], clamp(v * k) * 255);
  }
  if (!base) tex.needsUpdate = true;
}
export function resetFoam() { foam.set(foamBase); tex.needsUpdate = true; }
let ri = 0; export function ripple(x, z, k = 1) { RU.uRip.value[ri++ % 8].set(x, z, U.uTime.value, k); }
const V = /* glsl */`
attribute vec3 aFlow; varying vec3 vP; varying vec3 vF; varying vec3 vN; uniform float uTime;
void main(){ vP=position; vF=aFlow; vN=normal; vP.y+=.012*sin(uTime*1.3+position.z*1.7+position.x)*aFlow.z; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const F = /* glsl */`
varying vec3 vP, vF, vN; uniform sampler2D uFoam, uRefl; uniform float uReflOn; uniform mat4 uReflMat; uniform vec4 uRip[8]; uniform float uRain;
${COMMON}
${LIGHT}
void main(){
  float t=vF.x, s=vF.y, half_=vF.z, at=abs(t); vec2 w=vP.xz; vec3 V=normalize(cameraPosition-vP);
  float fall=smoothstep(.86,.5,vN.y);
  float land=smoothstep(.2*half_,half_+1.05,at*half_); float dep=max(0.,mix(.88,-.24,land)); dep=mix(dep,.5,fall);
  float sp=mix(.42,2.6,fall);
  // iki fazlı akış: ortada hızlı, kıyıda yavaş
  float v=sp*(1.-.55*min(at*at,1.)); float ph=uTime*.22; float f1=fract(ph), f2=fract(ph+.5); float wf=abs(f1*2.-1.);
  vec2 b=vec2(t*half_*.33, s*.12);
  vec2 q1=b-vec2(0.,v*f1/.22*.12), q2=b-vec2(0.,v*f2/.22*.12)+vec2(.37,.13);
  vec4 a1=nz(q1), a2=nz(q2), n=mix(a1,a2,wf);
  vec4 d1=nz(q1*vec2(3.1,2.3)+.2), d2=nz(q2*vec2(3.1,2.3)+.7), m=mix(d1,d2,wf);
  vec3 N=normalize(vec3((n.r-.5)*.30+(m.r-.5)*.34, 1., (n.g-.5)*.34+(m.g-.5)*.30)); N=normalize(mix(N,vN+N*.4,fall));
  float rf=0.;
  for(int i=0;i<8;i++){ vec4 r=uRip[i]; float age=uTime-r.z; if(age<3.2){ vec2 dd=w-r.xy; float l=length(dd); float ring=sin((l-age*1.15)*15.)*exp(-abs(l-age*1.15)*4.5)*exp(-age*1.3)*r.w; N.xz+=dd/max(l,.01)*ring*.55; rf+=max(ring,0.)*.35; } }
  if(uRain>.02){ vec2 g=w*2.6; vec2 id=floor(g); vec2 fr=fract(g)-.5; float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5); float age=fract(uTime*1.1+h*7.); vec2 o=(vec2(fract(h*17.),fract(h*41.))-.5)*.5; float l=length(fr-o); float ring=smoothstep(.05,0.,abs(l-age*.42))*(1.-age)*uRain; N.xz+=(fr-o)/max(l,.01)*ring*.5; rf+=ring*.12; }
  N=normalize(N);
  float k=1.-exp(-dep*3.1);
  vec3 shallow=vec3(.17,.56,.47), deep=vec3(.010,.185,.215); vec3 A=mix(shallow,deep,k); A=mix(A,vec3(.02,.24,.26),(n.r-.5)*.8*k);
  float sh=shadowAt(vP,vec3(0.,1.,0.))*cloudAt(vP);
  vec3 L=uSunCol*sat(uSunDir.y*.75+.15)*mix(.35,1.,sh)+ambientAt(vec3(0.,1.,0.),1.)*1.05+warmAt(vP,vec3(0.,1.,0.))*.6;
  vec3 c=A*L*.9; float al=mix(.30,.93,1.-exp(-dep*4.2));
  // yansıma
  float NV=sat(dot(N,V)), F=.035+.80*pow(1.-NV,4.2);
  vec3 R=reflect(-V,N); vec3 rc=mix(uSkyHor,uSkyCol*1.1,smoothstep(0.,.75,abs(R.y)));
  if(uReflOn>.5){ vec4 pr=uReflMat*vec4(vP,1.); vec2 uv=pr.xy/pr.w+N.xz*vec2(.055,.07); vec4 rr=texture2D(uRefl,clamp(uv,.002,.998)); rc=mix(rc,rr.rgb,rr.a*.92); F=.06+.70*pow(1.-NV,3.4); }
  c=mix(c,rc,F*(1.-fall*.8)); al=max(al,F);
  vec3 H=normalize(V+uSunDir); float sp1=pow(sat(dot(N,H)),240.)*6.+pow(sat(dot(N,H)),36.)*.10; c+=uSunCol*sp1*sh*(1.-fall);
  // köpük
  vec2 fu=vec2((vP.z-(${Z0.toFixed(1)}))/${(Z1 - Z0).toFixed(1)}, (t/${TW}+1.)*.5); float ob=texture2D(uFoam,fu).r;
  float lap=.035+.022*sin(uTime*1.1+s*.9+n.r*5.); float edge=1.-smoothstep(lap,lap+.07,dep+(m.g-.5)*.07); 
  float str=smoothstep(.60,.76,m.b*.5+n.g*.36+ob*.36+fall*.42)*(.16+ob*1.1+fall*1.1)*smoothstep(1.02,.7,at);
  float line2=smoothstep(.035,.0,abs(dep-.17-.03*sin(uTime*.8+s*.7)+(m.r-.5)*.09))*.35;
  float fo=sat(edge*.85+str+line2+rf+smoothstep(.50,.8,ob+(m.g-.5)*.5)*.75);
  float plunge=smoothstep(${(CLIFF_Z + 5.5).toFixed(1)},${(CLIFF_Z + .8).toFixed(1)},vP.z)*step(vP.y,1.)*smoothstep(1.05,.2,at); fo=sat(fo+plunge*smoothstep(.35,.7,m.g+n.r*.5+plunge*.25));
  vec3 fc=vec3(.86,.93,.92)*(uSunCol*.30*mix(.4,1.,sh)+ambientAt(vec3(0.,1.,0.),1.)*.95+warmAt(vP,vec3(0.,1.,0.)));
  c=mix(c,fc,fo*.86); al=max(al,fo*.9);
  c=mix(c,fc*vec3(.80,.9,.97),uSnow*(1.-smoothstep(.10,.34,dep+(n.r-.5)*.2))*.85); al=max(al,uSnow*(1.-smoothstep(.10,.34,dep))*.8);
  al*=smoothstep(0.,.03,dep);
  gl_FragColor=vec4(fogged(c,vP),al);
}`;
export function makeWater() {
  const P = [], A = [], Nn = [], I = [], nt = 14, zs = []; for (let z = -62; z < CLIFF_Z - 3; z += 1.2) zs.push(z); for (let z = CLIFF_Z - 3; z < CLIFF_Z + 1.2; z += .16) zs.push(z); for (let z = CLIFF_Z + 1.2; z < 40; z += .45) zs.push(z); for (let z = 40; z < 96; z += 1.5) zs.push(z);
  let s = 0, pz = zs[0], py = waterLevel(pz), px = riverX(pz);
  zs.forEach((z, k) => {
    const x = riverX(z), y = waterLevel(z), h = riverHalf(z), sl = riverSlope(z), l = Math.hypot(1, sl), nx = 1 / l, nz = -sl / l; s += Math.hypot(z - pz, y - py, x - px); pz = z; py = y; px = x;
    const e = .1, dy = (waterLevel(z + e) - waterLevel(z - e)) / (2 * e), nl = Math.hypot(1, dy);
    for (let j = 0; j <= nt; j++) { const t = ((j / nt) * 2 - 1) * TW; P.push(x + nx * t * h, y + (dy < -.3 ? .10 * Math.sin(t * 5 + 1) : 0), z + nz * t * h + (dy < -.2 ? -.25 * t * t : 0)); A.push(t, s, h); Nn.push(0, 1 / nl, -dy / nl); }
    if (k) { const a = (k - 1) * (nt + 1), b = k * (nt + 1); for (let j = 0; j < nt; j++) I.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('aFlow', new T.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const m = shader({ v: V, f: F, uniforms: RU, transparent: true, depthWrite: false, depthF: false, side: T.DoubleSide });
  const o = mesh(g, m, { cast: false, cull: false, order: 2 }); o.name = 'nehir'; return o;
}
