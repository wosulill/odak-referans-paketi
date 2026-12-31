import * as T from 'three';
import { U, SOLID_V, SOLID_F, COMMON, WINDFN, LIGHT } from './shared.js';
export const CAST = 1, REFLECT = 2;
export const casters = new Set();
const fill = (s, m) => s.replace(/\b(VDECL|VPRE|VPOST|FDECL|FEXTRA)\b/g, (k) => m[k] || '');
const DEPTH_F = 'void main(){ gl_FragColor=vec4(1.); }';
export const Q = { shTaps: 8, a2c: true };
// smoothstep ters kenarlarla tanımsızdır; her sürücüde aynı davranan sürümü kullan
const SS = 'float ss_(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); } vec3 ss_(float a,float b,vec3 x){ vec3 t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); } vec3 ss_(float a,vec3 b,vec3 x){ vec3 t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }\n';
export const safe = (s) => SS + s.replace(/\bsmoothstep\(/g, 'ss_(');
export function shader({ v, f, uniforms = {}, defines = {}, depthF, ...rest }) {
  v = safe(v); f = safe(f); if (depthF) depthF = safe(depthF);
  const m = new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, ...uniforms }, defines: { SH_TAPS: Q.shTaps, ...defines }, ...rest });
  if (depthF !== false) {
    m.userData.depth = new T.ShaderMaterial({ vertexShader: v, fragmentShader: depthF || DEPTH_F, uniforms: m.uniforms, defines: { DEPTH_PASS: 1, ...defines }, side: rest.shadowSide ?? T.DoubleSide, colorWrite: false });
    delete m.shadowSide;
  }
  return m;
}
export function solid({ build, sway, palette, ghost, plain, wrap = .18, side = T.FrontSide, inject = {}, uniforms = {}, ...rest } = {}) {
  const defines = { WRAP: wrap.toFixed(3) };
  const un = { uLit: { value: 0 }, uFlash: { value: 0 }, ...uniforms };
  if (build) { defines.BUILD = 1; un.uBuild = { value: 1 }; un.uDrop = { value: .9 }; }
  if (sway) { defines.SWAY = 1; un.uSway = { value: new T.Vector4(sway[0], sway[1], 0, 0) }; }
  if (palette) { defines.PALETTE = 1; un.uPal = { value: palette }; }
  if (plain) defines.PLAIN = 1;
  if (ghost) { defines.GHOST = 1; un.uGhost = { value: new T.Vector4(.3, 1, .5, .6) }; }
  return shader({ v: fill(SOLID_V, inject), f: fill(SOLID_F, inject), uniforms: un, defines, side, transparent: !!ghost, depthWrite: !ghost, ...rest });
}
// Gölge düşüren ve yansıyan örgüleri işaretler
export function mesh(geo, mat, { cast = true, reflect = false, order = 0, cull = true, Type = T.Mesh, count } = {}) {
  const o = count != null ? new T.InstancedMesh(geo, mat, count) : new Type(geo, mat);
  if (cast) { o.layers.enable(CAST); casters.add(o); }
  if (reflect) o.layers.enable(REFLECT);
  o.renderOrder = order; o.frustumCulled = cull;
  return o;
}
export function dispose(o) {
  o.traverse((c) => { casters.delete(c); if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); if (c.isInstancedMesh) c.dispose(); });
  o.removeFromParent();
}
export { COMMON, WINDFN, LIGHT, U };
