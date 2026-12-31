import * as T from 'three';
import { heightAt, riverDist, riverHalf, riverX, WATER, CLIFF_Z, inWest, WEST } from './layout.js';
import { smooth, fbm, clamp } from '../core/util.js';
import { shader, mesh, COMMON, WINDFN, LIGHT, U } from '../core/materials.js';
// Ormanın yoğunluğu: açıklıklar, kıyı ve uçurum boş kalır
export function forestAt(x, z) {
  const d = riverDist(x, z) - riverHalf(z); if (d < 1.4) return 0;
  let f = smooth(9.6, 12.4, Math.hypot(x * .89, z)) * smooth(WEST.r * .92, WEST.r * 1.25, Math.hypot((x - WEST.x) * .92, z - WEST.z));
  f *= smooth(1.4, 3.2, d) * smooth(.28, .5, fbm(x * .055 + 40, z * .055 + 13, 3) + .16);
  f *= 1 - smooth(-29.5, -31, z) * smooth(-37.5, -36, z);
  return f;
}
export const GRASSFN = /* glsl */`
uniform vec3 uGrassA, uGrassB, uGrassC; uniform sampler2D uGround, uWear; uniform vec4 uLeaf;
vec3 grassCol(vec2 w, float forest){
  float a=nz(w*.017).r, b=nz(w*.058+.4).r, c=nz(w*.23).g;
  vec3 g=mix(uGrassA,uGrassB,smoothstep(.18,.62,a*.6+b*.5)); g=mix(g,uGrassC,smoothstep(.52,.95,b*.62+c*.42)*.62);
  g=mix(g,uGrassA*vec3(.82,.86,.8),forest*.62);
  return g*(.9+.2*c);
}
vec2 mapUV(vec2 w){ return (w-uMapRect.xy)*uMapRect.zw; }
`;
const V = /* glsl */`
attribute vec2 aInfo; varying vec3 vP, vN; varying vec2 vI;
void main(){ vP=position; vN=normal; vI=aInfo; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const F = /* glsl */`
varying vec3 vP, vN; varying vec2 vI;
${COMMON}
${LIGHT}
${GRASSFN}
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP); vec2 w=vP.xz;
  vec4 n1=nz(w*.09), n2=nz(w*.41+.17), n3=nz(w*1.35+.61);
  vec2 uv=mapUV(w); vec4 G=texture2D(uGround,uv); float wr=texture2D(uWear,uv).r;
  float shade=max(G.g, vI.y*.55);
  vec3 A=grassCol(w,shade);
  // sonbaharda ağaç diplerinde yaprak halısı
  A=mix(A, mix(vec3(.42,.17,.04),vec3(.55,.32,.07),n2.g), uLeaf.z*smoothstep(.25,.8,shade+(n3.g-.5)*.7)*.75);
  // patika: önce ezik çim, sonra toprak
  float rag=(n2.g-.5)*.42+(n3.g-.5)*.25;
  float tr=smoothstep(.10,.42,wr+rag*.5), dirt=max(smoothstep(.36,.62,wr+rag), smoothstep(.35,.7,G.a+rag));
  vec3 D=mix(vec3(.235,.135,.066),vec3(.40,.262,.142),n2.r*.65+n3.g*.4); D*=.86+.3*smoothstep(.75,.95,n3.a);
  A=mix(A,mix(A,vec3(.31,.27,.10),.45)*.93,tr); A=mix(A,D,dirt);
  // taş döşeme
  float pv=smoothstep(.36,.6,G.r+rag*.7); vec4 cs=nz(w*.36+n1.rg*.02);
  float joint=smoothstep(.06,.26,cs.a); vec3 St=mix(vec3(.30,.26,.20),vec3(.52,.46,.37),nz(floor(w*2.3)*.137).g)*(.78+.4*n2.g);
  A=mix(A,mix(D*.55,St,joint),pv*.94);
  // kıyı: kum, çakıl, dip
  float bank=1.-smoothstep(.05,1.15,vI.x+(n2.r-.5)*.9);
  vec3 sand=mix(vec3(.43,.33,.19),vec3(.60,.50,.33),n2.g*.7+n3.g*.3); float peb=smoothstep(.45,.8,nz(w*.8).a)*smoothstep(.35,.7,n1.g); sand=mix(sand,vec3(.36,.35,.31)*(.7+.6*n3.g),peb*.7);
  A=mix(A,sand,bank*(1.-pv));
  float dep=max(${WATER.toFixed(2)}-vP.y,0.);
  if(vI.x<.6 && vP.y<${(WATER + .06).toFixed(2)}){
    A=mix(A,mix(vec3(.16,.21,.13),vec3(.27,.27,.16),n2.g)*(.6+.8*nz(w*.55).a),smoothstep(.0,.35,dep)*.75);
    A*=.62;
    vec2 q=w*.19; float ca=min(nz(q+vec2(uTime*.021,-uTime*.05)).a, nz(q*1.13+vec2(-uTime*.024,-uTime*.034)+.4).a);
    A+=A*uSunCol*(1.-smoothstep(.0,.26,ca))*.55*exp(-dep*1.1)*smoothstep(0.,.12,dep);
  } else A*=1.-.32*(1.-smoothstep(0.,.35,vI.x))*step(vP.y,${(WATER + .5).toFixed(2)});
  // yamaç kayası
  float rk=smoothstep(.80,.66,N.y+(n2.r-.5)*.12)*smoothstep(.6,1.4,vI.x);
  if(rk>.01){ vec3 an=abs(N); vec2 q=an.x>an.z?vP.zy:vP.xy; vec4 r1=nz(q*.12+n1.rg*.05), r2=nz(q*.5); float st=smoothstep(.35,.65,fract(vP.y*.42+r1.r*.8)); 
    vec3 R=mix(vec3(.19,.185,.175),vec3(.40,.37,.32),r1.g*.6+st*.4)*(.65+.5*r2.a+.3*r2.g); R=mix(R,uGrassA*.9,smoothstep(.55,.8,r1.r+N.y*.4)*.5); A=mix(A,R,rk); N=normalize(N+vec3(r2.g-.5,(st-.5)*.5,r2.r-.5)*.7*rk); }
  // ince kabartı
  N=normalize(N+vec3(n2.r-n2.g,0.,n2.b-n2.g)*.10*(1.-pv)+vec3(n3.g-.5,0.,n2.g-.5)*.22*max(dirt,pv));
  float occ=1.-.62*smoothstep(.0,1.,G.g)-.10*vI.y;
  float sn=uSnow*smoothstep(.55,.8,N.y+(n2.r-.5)*.25)*smoothstep(-.05,.35,vI.x+(n2.g-.5)*.3); sn*=1.-.72*smoothstep(.15,.6,wr+rag*.6)-.35*pv; 
  A=mix(A,vec3(.84,.90,.985)*(.94+.1*n1.r),sat(sn));
  float wet=uWet*(1.-sn); A*=1.-.36*wet;
  float sh=shadowAt(vP,N)*cloudAt(vP), nl=dot(N,uSunDir);
  vec3 L=uSunCol*sat((nl+.12)/1.12)*sh+ambientAt(N,occ)+warmAt(vP,N);
  vec3 c=A*L;
  // su birikintisi ve ıslak parıltı
  float pud=wet*smoothstep(.62,.72,n1.r+wr*.25)*smoothstep(.93,.99,N.y)*step(.6,vI.x);
  vec3 H=normalize(V+uSunDir); float fr=pow(1.-sat(V.y),3.);
  c=mix(c,mix(uSkyCol,uSkyHor,.5)*.75,pud*(.25+.6*fr)); c+=uSunCol*sh*(pow(sat(dot(N,H)),60.)*(wet*.25+sn*.10));
  float gl=step(.985,nz(w*2.7).g*nz(w*3.9+.3).g*1.35+pow(sat(dot(N,H)),8.)*.12); c+=uSunCol*gl*sn*sh*.5;
  gl_FragColor=vec4(fogged(c,vP),1.);
}`;
export function makeTerrain(N = 250) {
  const f = (u) => 33 * u + 70 * u ** 5, n1 = N + 1, P = new Float32Array(n1 * n1 * 3), Nn = new Float32Array(n1 * n1 * 3), I = new Float32Array(n1 * n1 * 2), cx = -3, cz = -4, xs = [], zs = [];
  for (let i = 0; i <= N; i++) { xs.push(cx + f((i / N) * 2 - 1)); zs.push(cz + f((i / N) * 2 - 1)); }
  const H = new Float32Array(n1 * n1); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * n1 + i] = heightAt(xs[i], zs[j]);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * n1 + i, x = xs[i], z = zs[j]; P[k * 3] = x; P[k * 3 + 1] = H[k]; P[k * 3 + 2] = z;
    const i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1), dx = (H[j * n1 + i1] - H[j * n1 + i0]) / (xs[i1] - xs[i0]), dz = (H[j1 * n1 + i] - H[j0 * n1 + i]) / (zs[j1] - zs[j0]), l = Math.hypot(dx, 1, dz);
    Nn[k * 3] = -dx / l; Nn[k * 3 + 1] = 1 / l; Nn[k * 3 + 2] = -dz / l; I[k * 2] = riverDist(x, z) - riverHalf(z); I[k * 2 + 1] = forestAt(x, z);
  }
  const ix = new Uint32Array(N * N * 6); let p = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; if ((i + j) & 1) { ix[p++] = a; ix[p++] = c; ix[p++] = b; ix[p++] = b; ix[p++] = c; ix[p++] = d; } else { ix[p++] = a; ix[p++] = c; ix[p++] = d; ix[p++] = a; ix[p++] = d; ix[p++] = b; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); g.setAttribute('aInfo', new T.BufferAttribute(I, 2)); g.setIndex(new T.BufferAttribute(ix, 1));
  const m = mesh(g, shader({ v: V, f: F, shadowSide: T.FrontSide }), { cast: false, cull: false }); m.name = 'arazi'; return m;
}
// Ufuk dağları
export function makeMountains() {
  const A = 180, Rr = 14, P = [], C = [], I = []; const rad = (j) => 88 + j * j * 1.15;
  for (let j = 0; j <= Rr; j++) for (let i = 0; i <= A; i++) {
    const a = (i / A) * Math.PI * 2, r = rad(j), x = Math.cos(a) * r - 3, z = Math.sin(a) * r - 8, u = Math.cos(a) * 3.1 + 9, v = Math.sin(a) * 3.1 + 9, t = j / Rr;
    const ridge = 1 - Math.abs(fbm(u * 1.35 + t * 1.6, v * 1.35, 5) * 2 - 1), big = fbm(u * .55 + 4, v * .55 + 8, 3), south = smooth(.1, .95, Math.sin(a));
    const env = smooth(0, .55, t) * (1 - smooth(.8, 1, t) * .55); const y = 4 + env * (8 + 62 * Math.pow(ridge, 2.1) * (.35 + big)) * (1 - south * .72);
    P.push(x + (fbm(u * 5, v * 5 + j, 2) - .5) * 6, j === 0 ? -6 : y, z + (fbm(v * 5, u * 5 + j, 2) - .5) * 6);
  }
  for (let j = 0; j < Rr; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = shader({
    v: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    f: `varying vec3 vP,vN; ${COMMON} ${LIGHT} uniform vec3 uGrassA; uniform vec4 uLeaf;
    void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec4 n=nz(vP.xz*.013), m=nz(vP.xz*.06+vP.y*.01);
      N=normalize(N+vec3(m.r-.5,0.,m.g-.5)*.8);
      vec3 A=mix(uGrassA*vec3(.55,.75,.62),vec3(.23,.22,.22),smoothstep(14.,30.,vP.y+n.r*16.-8.)); A*=.75+.5*m.g;
      A=mix(A,vec3(.82,.88,.96),smoothstep(mix(40.,10.,uSnow),mix(52.,22.,uSnow),vP.y+(n.r-.5)*24.+N.y*8.));
      vec3 c=A*(uSunCol*sat(dot(N,uSunDir))*.95+ambientAt(N,1.)); gl_FragColor=vec4(fogged(c,vP),1.); }`, depthF: false, side: T.DoubleSide,
  });
  const o = mesh(g, m, { cast: false, cull: false }); o.name = 'dağlar'; return o;
}
