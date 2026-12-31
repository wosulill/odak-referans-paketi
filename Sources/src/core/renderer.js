// Görüntü hattı: gölge haritası → su yansıması → HDR sahne (MSAA) → ortam kapanması → parıltı → alan derinliği → renk
import * as T from 'three';
import { U } from './shared.js';
import { CAST, REFLECT, casters, safe } from './materials.js';
import { RU } from '../world/water.js';
import { WATER } from '../world/layout.js';
import { clamp } from './util.js';
import { sky } from '../world/sky.js';
const HF = T.HalfFloatType, FSV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const qScene = new T.Scene(), qCam = new T.OrthographicCamera(), quad = new T.Mesh(tri); quad.frustumCulled = false; qScene.add(quad);
const pass = (f, un = {}, defs = {}) => new T.ShaderMaterial({ vertexShader: FSV, fragmentShader: safe('varying vec2 vUv;\n' + f), uniforms: un, defines: defs, depthTest: false, depthWrite: false, toneMapped: false });
const u = (value) => ({ value });
export class Renderer {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: false });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.shadowMap.enabled = false;
    this.q = { pr: 1, msaa: 4, shadow: 2048, ao: true, bloom: true, dof: true, refl: true, reflSize: .4 };
    this.sunCam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200); this.sunCam.layers.set(CAST); this.mirCam = new T.PerspectiveCamera(); this.mirCam.layers.set(REFLECT);
    this.focus = new T.Vector3(); this.span = 24; this.camDist = 40; this.frame = 0; this.dofK = 1; this.fade = 0;
    this._mk();
  }
  _mk() {
    const N = 5, G = /* glsl */`uniform sampler2D tD; uniform vec4 uProj; uniform vec2 uPx; float lz(float d){ float n=d*2.-1.; return uProj.w/(n+uProj.z); } vec3 vpos(vec2 uv){ float z=lz(texture2D(tD,uv).r); return vec3((uv*2.-1.)*uProj.xy*z,-z); }`;
    // zd: view z = w/(ndc+z)
    this.un = { tD: u(null), uProj: u(new T.Vector4()), uPx: u(new T.Vector2()) };
    this.mAO = pass(G + /* glsl */`
      uniform float uRad; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ float d0=texture2D(tD,vUv).r; if(d0>=.99999){ gl_FragColor=vec4(1.,0.,0.,1.); return; }
        vec3 P=vpos(vUv); vec3 l=vpos(vUv-vec2(uPx.x,0.)), r=vpos(vUv+vec2(uPx.x,0.)), b=vpos(vUv-vec2(0.,uPx.y)), t=vpos(vUv+vec2(0.,uPx.y));
        vec3 dx=abs(l.z-P.z)<abs(r.z-P.z)?P-l:r-P, dy=abs(b.z-P.z)<abs(t.z-P.z)?P-b:t-P; vec3 N=normalize(cross(dx,dy));
        float R=uRad, pr=R/(uProj.y*2.*-P.z); float a=ign(gl_FragCoord.xy)*6.2831, s=0.;
        for(int i=0;i<AO_N;i++){ float f=(float(i)+.6)/float(AO_N); float th=float(i)*2.3999632+a; vec2 o=vec2(cos(th),sin(th))*f*pr; o.x*=uPx.x/uPx.y; vec3 v=vpos(vUv+o)-P; float vv=dot(v,v), vn=dot(v,N)-.012*-P.z*.12-.008; float w=max(1.-vv/(R*R),0.); s+=w*w*max(vn,0.)/(sqrt(vv)+.02); }
        float ao=pow(clamp(1.-s*2.35/float(AO_N),0.,1.),1.25); gl_FragColor=vec4(ao,-P.z/200.,0.,1.); }`, { ...this.un, uRad: u(.55) }, { AO_N: 11 });
    this.mAOb = pass(/* glsl */`uniform sampler2D tA; uniform vec2 uDir; void main(){ vec2 c=texture2D(tA,vUv).rg; float s=c.r, w=1.; for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texture2D(tA,vUv+uDir*float(i)).rg; float k=exp(-abs(q.g-c.g)*900./(1.+c.g*90.))*exp(-float(i*i)*.12); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`, { tA: u(null), uDir: u(new T.Vector2()) });
    this.mHalf = pass(/* glsl */`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=(vec2(float(i&1),float(i>>1))-.5)*uPx*1.0; vec3 q=min(texture2D(tA,vUv+o).rgb,vec3(14.)); float k=1./(1.+max(q.r,max(q.g,q.b))*.35); c+=q*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, { tA: u(null), uPx: u(new T.Vector2()) });
    this.mBright = pass(/* glsl */`uniform sampler2D tA; uniform float uTh; void main(){ vec3 c=texture2D(tA,vUv).rgb; float l=max(c.r,max(c.g,c.b)); float k=max(l-uTh,0.); k=k*k/(k+.6); gl_FragColor=vec4(c*k/max(l,.001),1.); }`, { tA: u(null), uTh: u(1.05) });
    this.mDown = pass(/* glsl */`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 s=texture2D(tA,vUv).rgb*4.; s+=texture2D(tA,vUv+uPx).rgb+texture2D(tA,vUv-uPx).rgb+texture2D(tA,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(tA,vUv+vec2(-uPx.x,uPx.y)).rgb; gl_FragColor=vec4(s/8.,1.); }`, { tA: u(null), uPx: u(new T.Vector2()) });
    this.mUp = pass(/* glsl */`uniform sampler2D tA; uniform vec2 uPx; uniform float uK; void main(){ vec2 h=uPx; vec3 s=(texture2D(tA,vUv+vec2(-h.x*2.,0.)).rgb+texture2D(tA,vUv+vec2(h.x*2.,0.)).rgb+texture2D(tA,vUv+vec2(0.,h.y*2.)).rgb+texture2D(tA,vUv+vec2(0.,-h.y*2.)).rgb)+2.*(texture2D(tA,vUv+vec2(-h.x,h.y)).rgb+texture2D(tA,vUv+h).rgb+texture2D(tA,vUv+vec2(h.x,-h.y)).rgb+texture2D(tA,vUv-h).rgb); gl_FragColor=vec4(s/12.*uK,1.); }`, { tA: u(null), uPx: u(new T.Vector2()), uK: u(1) });
    this.mUp.blending = T.CustomBlending; this.mUp.blendSrc = T.OneFactor; this.mUp.blendDst = T.OneFactor; this.mUp.blendEquation = T.AddEquation; this.mUp.transparent = true;
    this.fin = { tC: u(null), tAO: u(null), tB: u(null), tH: u(null), tQ: u(null), ...this.un, uExp: u(1), uBloom: u(.6), uFocus: u(new T.Vector4(40, 14, 0, 0)), uUse: u(new T.Vector4(1, 1, 1, 0)), uTintS: u(new T.Vector3(1, 1, 1)), uTintH: u(new T.Vector3(1, 1, 1)), uSat: u(1.08), uVig: u(.26), uFade: u(0), uSun: u(new T.Vector4()), uSunC: u(new T.Color()), uTime: U.uTime, uSel: u(null), uSelOn: u(0), uSelCol: u(new T.Color('#fff4d0')), uPop: u(0) };
    this.mFin = pass(G + /* glsl */`
      uniform sampler2D tC,tAO,tB,tH,tQ,uSel; uniform float uExp,uBloom,uSat,uVig,uFade,uTime,uSelOn,uPop; uniform vec4 uFocus,uUse,uSun; uniform vec3 uTintS,uTintH,uSunC,uSelCol;
      vec3 gt(vec3 x){ // Uchimura eğrisi: orta tonları canlı bırakır
        const float P=1.,a=1.02,m=.22,l=.40,c=1.30,b=0.; const float l0=((P-m)*l)/a, S0=m+l0, S1=m+a*l0, C2=(a*P)/(P-S1), CP=-C2/P;
        vec3 w0=1.-smoothstep(0.,m,x), w2=step(m+l0,x), w1=1.-w0-w2; vec3 Tt=m*pow(max(x/m,0.),vec3(c))+b, Sx=P-(P-S1)*exp(CP*(x-S0)), Lx=m+a*(x-m); return Tt*w0+Lx*w1+Sx*w2; }
      void main(){
        vec2 uv=vUv; vec3 c=texture2D(tC,uv).rgb; float z=lz(texture2D(tD,uv).r);
        if(uUse.w>.5){ // MSAA yoksa ucuz kenar yumuşatma
          vec3 n=texture2D(tC,uv+vec2(0.,uPx.y)).rgb,s=texture2D(tC,uv-vec2(0.,uPx.y)).rgb,e=texture2D(tC,uv+vec2(uPx.x,0.)).rgb,w=texture2D(tC,uv-vec2(uPx.x,0.)).rgb; vec3 W=vec3(.3,.6,.1); float lc=dot(c,W),ln=dot(n,W),ls=dot(s,W),le=dot(e,W),lw=dot(w,W); float mn=min(lc,min(min(ln,ls),min(le,lw))),mx=max(lc,max(max(ln,ls),max(le,lw))); if(mx-mn>.06+mx*.12){ vec2 d=normalize(vec2((ln-ls),(lw-le))+1e-4)*uPx; c=(c+texture2D(tC,uv+d*.6).rgb+texture2D(tC,uv-d*.6).rgb)/3.; } }
        if(uUse.x>.5){ float ao=texture2D(tAO,uv).r; vec3 a3=mix(vec3(ao),vec3(1.),c/(c+.55)*.45); c*=mix(vec3(.10,.085,.13)+.9*a3,a3,.55); }
        if(uUse.z>.01){ float coc=smoothstep(0.,1.,(abs(z-uFocus.x)-uFocus.y)/uFocus.z); coc=max(coc,smoothstep(.55,1.,abs(uv.y-.52)*2.)*uFocus.w)*uUse.z; vec3 h=texture2D(tH,uv).rgb,q=texture2D(tQ,uv).rgb; c=mix(c,h,sat2(coc*2.)); c=mix(c,q,sat2(coc*2.-1.)); }
        if(uUse.y>.5){ vec3 b=texture2D(tB,uv).rgb; c+=b*uBloom; }
        if(uSun.z>.001){ vec2 d=(uSun.xy-uv); float s=0.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058)))); for(int i=0;i<14;i++){ vec2 p=uv+d*(float(i)+j)/14.*.85; s+=step(.99999,texture2D(tD,p).r)*(1.-float(i)/14.); } c+=uSunC*s/14.*uSun.z*exp(-dot(d,d)*2.2); }
        c*=uExp; float L=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(L),c,uSat);
        float t=smoothstep(.0,.62,L); c*=mix(uTintS,uTintH,t);
        c=gt(c); 
        vec2 q=(uv-.5)*vec2(1.,.92); c*=1.-uVig*smoothstep(.18,.78,length(q)*1.18);
        if(uSelOn>.01){ vec2 o=uPx*2.; float m=texture2D(uSel,uv).r, e=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854; e=max(e,texture2D(uSel,uv+vec2(cos(a),sin(a))*o).r); } float ed=sat2(e-m); c=mix(c,uSelCol,ed*uSelOn*.95); c+=uSelCol*m*.05*uSelOn; }
        c=mix(c,vec3(.035,.062,.058),uFade);
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(.06711056,.00583715))))-.5)/255.;
        gl_FragColor=vec4(c,1.); }`.replace('void main(){\n        vec2 uv', 'float sat2(float x){ return clamp(x,0.,1.); }\n      void main(){\n        vec2 uv'), this.fin);
    this.mCopy = pass('uniform sampler2D tA; void main(){ gl_FragColor=texture2D(tA,vUv); }', { tA: u(null) });
    this.selMat = new T.ShaderMaterial({ vertexShader: 'void main(){}', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
    this.levels = N;
  }
  _rt(w, h, o = {}) { return new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); }
  resize(w, h) {
    const q = this.q, pr = q.pr; this.w = w; this.h = h; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)); this.W = W; this.H = H; this.r.setSize(W, H, false);
    for (const k of ['rt', 'ao', 'ao2', 'half', 'quart', 'refl', 'sel']) this[k]?.dispose(); this.bl?.forEach((b) => b.dispose());
    const dt = new T.DepthTexture(W, H, T.UnsignedIntType); dt.minFilter = dt.magFilter = T.NearestFilter;
    this.rt = this._rt(W, H, { samples: q.msaa, depthBuffer: true, depthTexture: dt }); const k = q.aoFull ? 1 : 2;
    if (q.ao) { this.ao = this._rt(W / k, H / k); this.ao2 = this._rt(W / k, H / k); }
    this.half = this._rt(W / 2, H / 2); this.quart = this._rt(W / 4, H / 4); this.bl = []; for (let i = 0; i < this.levels; i++) this.bl.push(this._rt(W / (4 << i), H / (4 << i)));
    if (q.refl) { this.refl = this._rt(W * q.reflSize, H * q.reflSize, { depthBuffer: true }); RU.uRefl.value = this.refl.texture; }
    if (!this.sh || this.sh.width !== q.shadow) { this.sh?.dispose(); const sd = new T.DepthTexture(q.shadow, q.shadow, T.UnsignedIntType); sd.compareFunction = T.LessEqualCompare; sd.minFilter = sd.magFilter = T.LinearFilter; this.sh = new T.WebGLRenderTarget(q.shadow, q.shadow, { format: T.RedFormat, type: T.UnsignedByteType, depthTexture: sd, generateMipmaps: false }); U.uShadowMap.value = sd; }
    this.fin.tC.value = this.rt.texture; this.un.tD.value = dt; this.dirty = true;
  }
  _blit(m, to, clear) { quad.material = m; this.r.setRenderTarget(to); if (clear) this.r.clear(); this.r.render(qScene, qCam); }
  _shadow(scene) {
    const c = this.sunCam, L = U.uSunDir.value, R = this.shR = (() => { const s = clamp(this.span, 9, 62); return Math.pow(1.16, Math.ceil(Math.log(s) / Math.log(1.16))); })();
    const tx = 2 * R / this.q.shadow, f = this.focus, up = Math.abs(L.y) > .97 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0);
    c.position.set(0, 0, 0); c.up.copy(up); c.lookAt(-L.x, -L.y, -L.z); c.updateMatrixWorld(); const inv = c.matrixWorldInverse; const p = f.clone().applyMatrix4(inv); p.x = Math.round(p.x / tx) * tx; p.y = Math.round(p.y / tx) * tx; p.applyMatrix4(c.matrixWorld);
    c.position.copy(p).addScaledVector(L, 70); c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 150; c.updateProjectionMatrix(); c.updateMatrixWorld();
    U.uShadowMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const soft = this.soft ?? .055; U.uShadowPar.value.set(Math.max(soft / (2 * R), 1.1 / this.q.shadow), .00045 + tx * .012, Math.max(.03, tx * 1.7), 1);
    const sw = []; for (const o of casters) if (o.visible && o.material.userData.depth) { sw.push(o, o.material); o.material = o.material.userData.depth; }
    this.r.setRenderTarget(this.sh); this.r.clear(true, true, false); this.r.render(scene, c); for (let i = 0; i < sw.length; i += 2) sw[i].material = sw[i + 1];
  }
  _reflect(scene, cam) {
    const m = this.mirCam, y = WATER; m.projectionMatrix.copy(cam.projectionMatrix); const M = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
    m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(M).multiply(cam.matrixWorld); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    // aynalı kamera yüzey yönünü çevirir: projeksiyonu yatay çevirip düzelt
    const P = m.projectionMatrix, pl = new T.Plane(new T.Vector3(0, 1, 0), -(y - .02)).applyMatrix4(m.matrixWorldInverse), cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = P.elements;
    const qv = new T.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    e[0] *= -1; e[4] *= -1; e[8] *= -1; e[12] *= -1; m.projectionMatrixInverse.copy(P).invert();
    RU.uReflMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(P).multiply(m.matrixWorldInverse);
    const auto = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; this.r.setRenderTarget(this.refl); this.r.setClearColor(0, 0); this.r.clear(true, true, false); this.r.render(scene, m); scene.matrixWorldAutoUpdate = auto;
  }
  select(list) { this.selList = list && list.length ? list : null; }
  _select(cam) {
    if (!this.selList) { this.fin.uSelOn.value = 0; return; } if (!this.sel || this.sel.width !== this.W) { this.sel?.dispose(); this.sel = this._rt(this.W, this.H, { type: T.UnsignedByteType }); this.fin.uSel.value = this.sel.texture; }
    this.r.setRenderTarget(this.sel); this.r.setClearColor(0, 0); this.r.clear(true, false, false); const vis = []; const keep = new Set(); this.selList.forEach((o) => o.traverse((c) => keep.add(c)));
    const sc = this.selScene ??= new T.Scene(); sc.matrixWorldAutoUpdate = false; const par = []; for (const o of this.selList) { o.traverse((c) => { if ((c.isMesh) && c.visible && c.material.userData.depth) { par.push(c, c.material, c.parent); } }); }
    for (let i = 0; i < par.length; i += 3) { const c = par[i], d = c.material.userData.depth; d.colorWrite = true; c.material = d; sc.children.push(c); } const lay = cam.layers.mask; cam.layers.enableAll(); this.r.render(sc, cam); cam.layers.mask = lay;
    for (let i = 0; i < par.length; i += 3) { par[i].material.colorWrite = false; par[i].material = par[i + 1]; } sc.children.length = 0; this.fin.uSelOn.value = 1; void vis;
  }
  render(scene, cam) {
    const r = this.r, q = this.q; r.info.reset(); scene.updateMatrixWorld(); const au = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    if (this.frame % (q.shEvery || 1) === 0) this._shadow(scene);
    if (q.refl && this.reflWanted !== false) { this._reflect(scene, cam); RU.uReflOn.value = 1; } else RU.uReflOn.value = 0;
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(scene, cam); this._select(cam);
    const e = cam.projectionMatrix.elements; this.un.uProj.value.set(1 / e[0], 1 / e[5], e[10], e[14]); // z = e14/(ndc+e10)
    // three.js: ndc = (e10*z_v + e14)/(-z_v) → dist = e14/(ndc + (-e10)...)
    this.un.uProj.value.z = e[10]; this.un.uProj.value.w = e[14]; this.un.uPx.value.set(1 / this.W, 1 / this.H);
    const F = this.fin; F.uUse.value.set(q.ao ? 1 : 0, q.bloom ? 1 : 0, q.dof ? this.dofK : 0, q.msaa ? 0 : 1);
    if (q.ao) { this.mAO.uniforms.uRad.value = clamp(this.camDist * .017, .22, .95); this._blit(this.mAO, this.ao); const b = this.mAOb.uniforms; b.tA.value = this.ao.texture; b.uDir.value.set(1 / this.ao.width, 0); this._blit(this.mAOb, this.ao2); b.tA.value = this.ao2.texture; b.uDir.value.set(0, 1 / this.ao.height); this._blit(this.mAOb, this.ao); F.tAO.value = this.ao.texture; }
    if (q.bloom || q.dof) {
      this.mHalf.uniforms.tA.value = this.rt.texture; this.mHalf.uniforms.uPx.value.set(1 / this.W, 1 / this.H); this._blit(this.mHalf, this.half); this.mDown.uniforms.tA.value = this.half.texture; this.mDown.uniforms.uPx.value.set(1.4 / this.half.width, 1.4 / this.half.height); this._blit(this.mDown, this.quart); F.tH.value = this.half.texture; F.tQ.value = this.quart.texture;
      if (q.bloom) { this.mBright.uniforms.tA.value = this.quart.texture; this._blit(this.mBright, this.bl[0]); for (let i = 1; i < this.levels; i++) { this.mDown.uniforms.tA.value = this.bl[i - 1].texture; this.mDown.uniforms.uPx.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this._blit(this.mDown, this.bl[i]); }
        for (let i = this.levels - 1; i > 0; i--) { this.mUp.uniforms.tA.value = this.bl[i].texture; this.mUp.uniforms.uPx.value.set(.5 / this.bl[i].width, .5 / this.bl[i].height); this.mUp.uniforms.uK.value = .85; this._blit(this.mUp, this.bl[i - 1]); } F.tB.value = this.bl[0].texture; }
    }
    // renk düzeni
    const n = sky.night, w = sky.warmth; F.uExp.value = sky.exposure; F.uBloom.value = .20 + .22 * n + .10 * w; F.uSat.value = 1.10 - .06 * n - .12 * Math.max(sky.rain, sky.snowfall * .5); this.mBright.uniforms.uTh.value = 1.25 - .55 * n;
    F.uTintS.value.set(.97 - .10 * n + .02 * w, .985 - .01 * n - .01 * w, 1.05 + .14 * n - .02 * w); F.uTintH.value.set(1.03 - .05 * n + .05 * w, 1.005 + .01 * n, .95 + .10 * n - .06 * w); F.uVig.value = .22 + .10 * n; F.uFade.value = this.fade;
    F.uFocus.value.set(this.camDist, this.camDist * .30, this.camDist * 1.25, .55);
    const sd = U.uSunDir.value, sp = new T.Vector3().copy(cam.position).addScaledVector(sd, 400).project(cam); const front = new T.Vector3().set(0, 0, -1).applyQuaternion(cam.quaternion).dot(sd); F.uSun.value.set(sp.x * .5 + .5, sp.y * .5 + .5, front > 0 ? clamp((front - .25) * 1.6) * .16 * (1 - n * .7) * (1 - Math.max(sky.rain, sky.snowfall) * .8) : 0, 0); F.uSunC.value.copy(U.uSunCol.value);
    this._blit(this.mFin, this.out || null); scene.matrixWorldAutoUpdate = au; this.frame++;
  }
}
