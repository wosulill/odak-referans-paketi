// Bütün malzemelerin paylaştığı uniform nesneleri: bir kez güncellenir, her yerde değişir.
import * as T from 'three';
const v = (value) => ({ value });
export const U = {
  uTime: v(0), uNoise: v(null),
  uSunDir: v(new T.Vector3(-.5, .75, .4)), uSunCol: v(new T.Color(3, 2.7, 2.2)),
  uSkyCol: v(new T.Color(.5, .62, .8)), uHorCol: v(new T.Color(.5, .52, .5)), uGndCol: v(new T.Color(.2, .22, .12)),
  uSkyTop: v(new T.Color(.2, .45, .8)), uSkyHor: v(new T.Color(.8, .85, .85)), uFogSun: v(new T.Color(1, .8, .5)),
  uFog: v(new T.Vector4(40, .006, .03, 0)), // yakın, yoğunluk, yükseklik sönümü, nehir sisi
  uSnow: v(0), uWet: v(0), uNight: v(0), uRain: v(0),
  uWind: v(new T.Vector4(.85, .5, 1, 0)), // yön x,z, güç, birikmiş faz
  uCloud: v(new T.Vector3(.5, 0, 0)), // gölge miktarı, kayma
  uShadowMap: v(null), uShadowMat: v(new T.Matrix4()), uShadowPar: v(new T.Vector4(.0012, .0008, .05, 1)),
  uLightMap: v(null), uMapRect: v(new T.Vector4(-34, -34, 1 / 64, 1 / 64)), uLamp: v(0),
  uGround: v(null), uWear: v(null),
  uFire: v(new T.Vector4(0, .7, 0, 1)), uFireCol: v(new T.Color(1, .42, .12)),
  uGrassA: v(new T.Color()), uGrassB: v(new T.Color()), uGrassC: v(new T.Color()),
  uLeaf: v(new T.Vector4(0, 1, 0, 0)), // ilkbahar, yaz, sonbahar, kış ağırlıkları
  uFolk: v(Array.from({ length: 12 }, () => new T.Vector4(0, -99, 0, 0))), // yakın köylüler: x, z, yarıçap
};
export const COMMON = /* glsl */`
uniform float uTime; uniform sampler2D uNoise;
uniform vec3 uSunDir, uSunCol, uSkyCol, uHorCol, uGndCol, uSkyHor, uFogSun;
uniform vec4 uFog; uniform float uSnow, uWet, uNight, uLamp;
uniform vec4 uWind; uniform vec3 uCloud;
uniform vec4 uMapRect; uniform vec4 uFire; uniform vec3 uFireCol;
vec4 nz(vec2 p){ return texture2D(uNoise, p); }
float sat(float x){ return clamp(x, 0., 1.); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;
export const WINDFN = /* glsl */`
float gust(vec2 xz){ // vadiyi yalayan rüzgâr dalgası, 0..1
  vec2 q = xz*.021 - uWind.xy*uWind.w*.021;
  float a = texture2DLodEXT(uNoise, q, 0.).r, b = texture2DLodEXT(uNoise, q*2.7+.37, 0.).r;
  return smoothstep(.25,.8, a*.68+b*.32);
}
`.replace(/texture2DLodEXT/g, 'textureLod');
export const LIGHT = /* glsl */`
uniform highp sampler2DShadow uShadowMap; uniform mat4 uShadowMat; uniform vec4 uShadowPar;
uniform sampler2D uLightMap;
#ifndef SH_TAPS
#define SH_TAPS 8
#endif
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float shadowAt(vec3 P, vec3 N){
  float nl = dot(N,uSunDir);
  vec3 s = (uShadowMat*vec4(P + N*uShadowPar.z*(1.3-sat(nl)),1.)).xyz;
  vec2 b = abs(s.xy-.5); float edge = max(b.x,b.y);
  if(edge>.5 || s.z>1.) return 1.;
  float z = s.z-uShadowPar.y;
  #if SH_TAPS == 1
  float r = texture(uShadowMap, vec3(s.xy,z));
  #else
  float a = ign(gl_FragCoord.xy)*6.2831853, r = 0.;
  for(int i=0;i<SH_TAPS;i++){ float f=(float(i)+.5)/float(SH_TAPS), th=float(i)*2.3999632+a; r+=texture(uShadowMap, vec3(s.xy+sqrt(f)*uShadowPar.x*vec2(cos(th),sin(th)), z)); }
  r/=float(SH_TAPS);
  #endif
  return mix(r,1.,smoothstep(.44,.5,edge)*.999);
}
float cloudAt(vec3 P){
  vec2 q = (P.xz + uSunDir.xz/max(uSunDir.y,.2)*(14.-P.y))*.0085 - uCloud.yz;
  float c = nz(q).r*.7 + nz(q*2.3+.21).r*.3;
  return 1. - uCloud.x*smoothstep(.47,.68,c);
}
vec3 ambientAt(vec3 N, float ao){
  float u=N.y*.5+.5;
  vec3 a=mix(uGndCol,uHorCol,smoothstep(.02,.55,u)); a=mix(a,uSkyCol,smoothstep(.45,1.,u));
  return a*ao;
}
vec3 warmAt(vec3 P, vec3 N){ // fener ve pencere ışığı: zemindeki ışıma haritasından
  vec3 c = vec3(0.);
  if(uLamp>.003){
    vec2 uv=(P.xz-uMapRect.xy)*uMapRect.zw; vec2 e=vec2(.006,0.);
    vec3 l=texture2D(uLightMap,uv).rgb; float gx=lum(texture2D(uLightMap,uv+e.xy).rgb)-lum(l), gz=lum(texture2D(uLightMap,uv+e.yx).rgb)-lum(l);
    vec3 L=normalize(vec3(gx,.055+.02*lum(l),gz)); float nl=sat(dot(N,L)*.72+.28);
    c += l*l*2.6*nl*uLamp*exp(-max(P.y-1.8,0.)*.55);
  }
  vec3 d=uFire.xyz-P; float r2=dot(d,d); // kamp ateşi
  if(r2<140. && uFire.w>.01){ vec3 L=d*inversesqrt(r2); float at=1./(1.+r2*.42); at*=sat(1.-r2/140.); c+=uFireCol*uFire.w*at*sat(dot(N,L)*.8+.2); }
  return c;
}
vec3 fogged(vec3 col, vec3 P){
  vec3 v=P-cameraPosition; float d=length(v); vec3 dir=v/d;
  float f=1.-exp(-pow(max(d-uFog.x,0.)*uFog.y,1.35));
  f*=exp(-max(P.y-3.,0.)*uFog.z*(1.-sat((d-90.)*.01)*.6));
  float s=pow(sat(dot(dir,uSunDir)),5.);
  return mix(col, mix(uSkyHor,uFogSun,s*.85), sat(f));
}
`;
// Bina, eşya ve insanların ortak tepe gölgelendiricisi
export const SOLID_V = /* glsl */`
attribute vec3 aCol; attribute vec4 aMat;
varying vec3 vP, vN, vC; varying vec4 vM; varying vec3 vL;
#ifdef BUILD
attribute vec4 aPiv; uniform float uBuild, uDrop;
#endif
#ifdef PALETTE
uniform vec3 uPal[10];
#endif
#ifdef USE_SKINNING
#include <skinning_pars_vertex>
#endif
${COMMON}
${WINDFN}
#ifdef SWAY
uniform vec4 uSway;
#endif
VDECL
void main(){
  vec3 p=position, n=normal; vC=aCol; vM=aMat; vL=position;
  #ifdef PALETTE
  int pi=int(aCol.r*255.+.5); vec3 pc=uPal[pi]; vC=pc*pc*aCol.g*1.;
  #endif
  #ifdef BUILD
  float k=clamp((uBuild*1.12-aPiv.w)/.12,0.,1.); float kk=k-1.; float e=k<=0.?0.:1.+2.2*kk*kk*kk+1.2*kk*kk;
  p=aPiv.xyz+(p-aPiv.xyz)*e; p.y+=(1.-k)*(1.-k)*uDrop;
  #endif
  VPRE
  #ifdef USE_SKINNING
  #include <skinbase_vertex>
  mat4 sm=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW; sm=bindMatrixInverse*sm*bindMatrix;
  p=(sm*vec4(p,1.)).xyz; n=mat3(sm)*n;
  #endif
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=modelMatrix*instanceMatrix;
  #endif
  vec4 w=m*vec4(p,1.); vec3 wn=normalize(mat3(m)*n);
  #ifdef SWAY
  float g=gust(w.xz); float sw=pow(max(p.y,0.)*uSway.x,1.6)*uSway.y; w.xz+=uWind.xy*uWind.z*sw*(g*1.1-.15+.35*sin(uTime*1.7+w.x*.7+w.z*.5));
  #endif
  VPOST
  vP=w.xyz; vN=wn;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
// aMat: x doku türü (0 ahşap, 1 sıva, 2 taş, 3 kumaş, 4 cam, 5 düz, 6 kiremit), y ışıma, z parlaklık, w kapalılık
export const SOLID_F = /* glsl */`
varying vec3 vP, vN, vC; varying vec4 vM; varying vec3 vL;
${COMMON}
${LIGHT}
uniform float uLit, uFlash;
#ifdef GHOST
uniform vec4 uGhost;
#endif
FDECL
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 V=normalize(cameraPosition-vP);
  vec3 A=vC; float kind=vM.x, ao=vM.w, gloss=vM.z;
  #ifndef PLAIN
  // yerel uzayda en baskın eksenden örneklenen el işi doku
  vec3 an=abs(N); vec2 q=an.y>.6?vL.xz:(an.x>an.z?vL.zy:vL.xy);
  vec4 t=nz(q*.55+vL.yz*.07), t2=nz(q*1.9+.31);
  float d;
  if(kind<.5) d=mix(t2.b,t.g,.35); else if(kind<1.5) d=t.r*.55+t2.g*.45; else if(kind<2.5) d=t2.g*.6+t.g*.4; else if(kind<3.5) d=t2.g*.5+t.b*.5; else d=t2.g;
  float amp=kind<.5?.42:kind<1.5?.17:kind<2.5?.38:kind<3.5?.2:kind>5.5?.34:.1;
  if(kind<3.5||kind>5.5) A*=1.+amp*(d-.5)*2.;
  if(kind>.5&&kind<1.5) A=mix(A,A*vec3(.86,.78,.66),smoothstep(.62,.9,t.r+t2.r*.2)*.6); // sıva lekesi
  #endif
  float ex=sat(ao*1.6-.5);
  float sn=uSnow*smoothstep(.28,.72,N.y+(nz(vP.xz*.35).g-.5)*.5)*ex; 
  A=mix(A,vec3(.86,.91,.98),sn);
  A*=1.-.3*uWet*ex; gloss=max(gloss,uWet*ex*.45*sat(N.y+.2));
  float sh=shadowAt(vP,N)*cloudAt(vP), nl=dot(N,uSunDir);
  vec3 L=uSunCol*sat((nl+WRAP)/(1.+WRAP))*sh;
  L+=ambientAt(N,ao)+warmAt(vP,N)*mix(1.,ao,.5);
  vec3 c=A*L;
  vec3 H=normalize(V+uSunDir); float fr=pow(1.-sat(dot(N,V)),4.);
  c+=uSunCol*sh*gloss*pow(sat(dot(N,H)),mix(12.,90.,gloss))*.55;
  c+=uSkyCol*fr*(.10+gloss*.5)*ao*(.4+.6*sat(N.y+.5));
  FEXTRA
  if(kind>3.5&&kind<4.5){ // cam
    vec3 R=reflect(-V,N); float up=sat(R.y*.8+.35); vec3 sky=mix(uSkyHor,uSkyCol,up);
    c=mix(vec3(.018,.03,.036),sky,.18+.6*fr)+uSunCol*sh*pow(sat(dot(R,uSunDir)),60.)*.8;
    float fl=.88+.12*sin(uTime*2.1+vC.r*90.)*sin(uTime*3.7+vC.g*60.);
    vec3 lit=mix(vec3(1.,.50,.14),vec3(1.,.70,.32),vC.b*1.7)*2.7*fl;
    c=mix(c,lit*(1.+.5*sat(dot(N,V))),sat(uLit*1.35-vC.r*.7-step(.995,vC.r)*2.));
  } else c+=A*vM.y*mix(1.,3.2,uNight);
  c+=vec3(1.,.72,.3)*uFlash*(.25+fr*1.2);
  #ifdef GHOST
  float rim=pow(1.-abs(dot(N,V)),1.6); float sc=.5+.5*sin((vP.y*9.)-uTime*3.);
  gl_FragColor=vec4(mix(uGhost.rgb*(.55+.6*sat(N.y*.5+.5)),vec3(1.),rim*.45),uGhost.a*(.5+.4*rim+.12*sc)); return;
  #endif
  gl_FragColor=vec4(fogged(c,vP),1.);
}`;
