// Drawing toolbox: cartoon materials with ink outlines and pencil shading, and a kit that
// welds many painted shapes into one mesh so phones stay fast.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { THREE };
export const C = { ink: 0x1c1822, navy: 0x2a3466, navy2: 0x4a58a0, pink: 0xf28fa0, pinkD: 0xc45f78, gold: 0xf0b13c, goldD: 0xa9701c, red: 0xc9402f, redD: 0x7e2420, cream: 0xfff3d6, paper: 0xf1e2bd, paper2: 0xdcc797, grey: 0x9b958a, greyL: 0xc9c2b4, greyD: 0x6d685f, wood: 0xb5743c, woodD: 0x7d4a25, woodL: 0xd19a5b, green: 0x6f9a58, greenD: 0x3f6440, blue: 0x7fb0cc, teal: 0x3f8b8a, brass: 0xc98f34, stone: 0x8d86a0, stoneD: 0x5b5672, white: 0xffffff };
// bw: how grey the page is away from the heroes, at ha and hb. wipe: everything before this line has been rubbed out
export const U = { bw: { value: 0 }, br: { value: 7 }, ha: { value: new THREE.Vector3() }, hb: { value: new THREE.Vector3() }, wipe: { value: -1e5 }, bend: { value: new THREE.Vector2(0, 0) }, time: { value: 0 }, fogC: { value: new THREE.Color(0xe9d9b4) }, fogN: { value: 30 }, fogF: { value: 95 }, ink: { value: new THREE.Color(C.ink) }, th: { value: 0.042 } };
const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const BEND = '\n#ifdef USE_BEND\nmvPosition.y -= uBend.y*mvPosition.z*mvPosition.z; mvPosition.x += uBend.x*mvPosition.z*mvPosition.z; gl_Position = projectionMatrix*mvPosition;\n#endif\n';
function ink(m, page) {
  m.defines = Object.assign(m.defines || {}, { USE_BEND: 1 }); if (page) m.defines.USE_PAGE = 1;
  m.onBeforeCompile = s => {
    s.uniforms.uBend = U.bend; for (const k of ['bw', 'br', 'ha', 'hb', 'wipe']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uBend; varying vec3 vLP;\n#ifdef USE_PAGE\nvarying vec3 vWP;\n#endif').replace('#include <project_vertex>', '#include <project_vertex>' + BEND + '\nvLP = position;\n#ifdef USE_PAGE\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef USE_PAGE\nvarying vec3 vWP; uniform float bw, br, wipe; uniform vec3 ha, hb;\n#endif\nvarying vec3 vLP; float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }')
      .replace('#include <opaque_fragment>', `
      float lum = dot(reflectedLight.directDiffuse, vec3(.333)) / max(.02, dot(diffuseColor.rgb, vec3(.333)));
      float dk = 1. - smoothstep(.12, .34, lum);
      float hl = abs(fract((vLP.x + vLP.y*1.15 + vLP.z*.8) * 3.1 + sin(vLP.x*1.7+vLP.z*2.3)*.12) - .5) * 2.;
      float px = clamp(1. - fwidth(vLP.x + vLP.y + vLP.z) * 5., 0., 1.);
      outgoingLight *= 1. - dk * smoothstep(.62, .8, hl) * .3 * px;
      outgoingLight *= .965 + .07 * h31(floor(vLP * 26.)) ;
      #ifdef USE_PAGE
        if (-vWP.z < wipe + (h31(floor(vWP * 2.6)) - .5) * 1.7) discard;
        float hd = min(distance(vWP, ha), distance(vWP, hb)) + sin(vWP.x * 1.9 + vWP.z * 1.3) * .35, sat = 1. - bw * smoothstep(br, br + .5, hd);
        float gy = pow(clamp(dot(outgoingLight, vec3(.3, .59, .11)), 0., 1.), .62); outgoingLight = mix(vec3(gy), outgoingLight, sat);
      #endif
      #include <opaque_fragment>`);
  };
  return m;
}
export const toon = (o, page) => ink(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o }), page);
export const MAT = toon(), MATP = toon({}, 1), PAGE = { on: false }; // PAGE.on: what is built now belongs to the blank page
const outline = page => new THREE.ShaderMaterial({ defines: page ? { USE_PAGE: 1 } : {},
  side: THREE.BackSide, uniforms: { uBend: U.bend, uT: U.time, uFog: U.fogC, uN: U.fogN, uF: U.fogF, uInk: U.ink, uTh: U.th, wipe: U.wipe },
  vertexShader: `attribute vec3 onor; varying float vZ; uniform vec2 uBend; uniform float uT, uTh, uN, uF; varying float vF;
    void main(){ vec4 p = vec4(position,1.); vec3 n = onor;
    #ifdef USE_INSTANCING
      p = instanceMatrix*p; n = mat3(instanceMatrix)*n;
    #endif
      vec4 mv = modelViewMatrix*p; n = normalize(normalMatrix*n); float d = -mv.z;
      float b = 1. + .22*sin(floor(uT*8.)*2.4 + position.x*5. + position.y*7.);
      mv.xyz += n * uTh * clamp(d*.075, .55, 2.6) * b;
      mv.y -= uBend.y*mv.z*mv.z; mv.x += uBend.x*mv.z*mv.z; vF = smoothstep(uN, uF, d); vZ = -(modelMatrix*p).z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uInk, uFog; uniform float wipe; varying float vF, vZ; void main(){
    #ifdef USE_PAGE
      if (vZ < wipe) discard;
    #endif
    gl_FragColor = vec4(mix(uInk, uFog, vF),1.);
    #include <colorspace_fragment>
  }`
});
export const OUT = outline(0), OUTP = outline(1);
// ---------- Shapes ----------
const cache = {};
const memo = (k, f) => cache[k] || (cache[k] = f());
export const LITE = { on: false };
export const g = {
  box: (w, h, d, r = 0.08) => LITE.on || r <= 0.04 ? memo('B' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)) : memo('b' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01))),
  sph: (r, w = 14, h = 10) => memo('s' + [r, w, h], () => new THREE.SphereGeometry(r, w, h)),
  cyl: (a, b, h, n = 16) => memo('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n)),
  cone: (r, h, n = 14) => memo('k' + [r, h, n], () => new THREE.ConeGeometry(r, h, n)),
  tor: (r, t, a = Math.PI * 2, n = 20, m = 6) => memo('t' + [r, t, a, n, m], () => new THREE.TorusGeometry(r, t, m, n, a)),
  lathe: (pts, n = 18) => memo('l' + pts.join() + n, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n)),
  cap: (r, l) => memo('p' + [r, l], () => new THREE.CapsuleGeometry(r, l, 4, 10)),
  tube: (pts, r, n = 24, closed) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), n, r, 6, closed),
  cog: (r, h, n = 10, hole = 0.28) => memo('g' + [r, h, n, hole], () => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } if (hole) { const o = new THREE.Path(); o.absarc(0, 0, r * hole, 0, 7, true); s.holes.push(o); } const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); e.rotateX(Math.PI / 2); e.translate(0, h / 2, 0); return e; }),
  star: (r, h, n = 5) => memo('x' + [r, h, n], () => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, q = i % 2 ? r * 0.5 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: r * 0.08, bevelSegments: 1 }); e.translate(0, 0, -h / 2); return e; }),
  heart: (r, h) => memo('h' + [r, h], () => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, 0, -r * 0.9, r * 1.2, 0, r * 0.4); s.bezierCurveTo(r * 0.9, r * 1.2, r * 1.7, 0, 0, -r); const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: r * 0.1, bevelThickness: r * 0.1, bevelSegments: 1, curveSegments: 8 }); e.translate(0, 0, -h / 2); return e; })
};
function smoothN(geo) { // outline normals: shared corners push out together so the ink line has no gaps
  if (geo.userData.on) return geo.userData.on; const p = geo.attributes.position, n = geo.attributes.normal, m = new Map(), out = new Float32Array(p.count * 3), ks = [];
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 500) + '_' + Math.round(p.getY(i) * 500) + '_' + Math.round(p.getZ(i) * 500); ks.push(k); let v = m.get(k); if (!v) m.set(k, v = [0, 0, 0, []]); const q = [n.getX(i), n.getY(i), n.getZ(i)]; if (!v[3].some(o => Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) + Math.abs(o[2] - q[2]) < 0.05)) { v[3].push(q); v[0] += q[0]; v[1] += q[1]; v[2] += q[2]; } }
  for (let i = 0; i < p.count; i++) { const v = m.get(ks[i]), l = Math.hypot(v[0], v[1], v[2]) || 1; out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l; }
  return geo.userData.on = out;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color();
export class Kit {
  constructor() { this.P = []; this.N = []; this.K = []; this.O = []; this.I = []; this.n = 0; this.base = null; }
  at(x, y, z, ry = 0, s = 1) { this.base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); return this; }
  add(geo, col, x = 0, y = 0, z = 0, o = {}) {
    const s = o.s === undefined ? 1 : o.s; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s)); if (this.base) _m.premultiply(this.base); _n.getNormalMatrix(_m);
    const p = geo.attributes.position, nn = geo.attributes.normal, on = smoothN(geo); geo.boundingBox || geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, yh = geo.boundingBox.max.y - y0 || 1, gr = o.g === undefined ? 0.22 : o.g; _c.set(col); const r = _c.r, gg = _c.g, b = _c.b;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(_m); this.P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(nn, i).applyMatrix3(_n).normalize(); this.N.push(_v.x, _v.y, _v.z);
      _v.set(on[i * 3], on[i * 3 + 1], on[i * 3 + 2]).applyMatrix3(_n).normalize(); if (o.noline) _v.set(0, 0, 0); this.O.push(_v.x, _v.y, _v.z); const k = 1 - gr * (1 - (p.getY(i) - y0) / yh); this.K.push(r * k, gg * k, b * k);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.I.push(geo.index.getX(i) + this.n); else for (let i = 0; i < p.count; i++) this.I.push(this.n + i);
    this.n += p.count; return this;
  }
  geo() { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); q.setAttribute('onor', new THREE.Float32BufferAttribute(this.O, 3)); q.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1)); q.computeBoundingSphere(); return q; }
  mesh(o = {}) { return meshOf(this.geo(), o); }
}
export function meshOf(geo, o = {}) {
  const m = new THREE.Mesh(geo, o.mat || (PAGE.on ? MATP : MAT)); if (o.line !== false) { const l = new THREE.Mesh(geo, PAGE.on ? OUTP : OUT); l.raycast = () => { }; m.add(l); m.userData.line = l; }
  m.castShadow = o.shadow !== false; m.receiveShadow = o.recv !== false; return m;
}
export const flashMat = toon({ emissive: 0xffd9a0, emissiveIntensity: 0.1 });
export const ghostMat = toon({ transparent: true, opacity: 0.55 });
export function setMat(o, m) { o.traverse(q => { if (q.isMesh && q.material !== OUT && q.material !== OUTP && !q.userData.keep) q.material = m; }); }

// A rubber-hose arm or leg.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _cc = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
export class Hose {
  constructor(r = 0.055, col = C.ink, n = 7) {
    this.n = n; this.r = r; const s = 6, q = this.geo = new THREE.BufferGeometry(), c = new THREE.Color(col), cnt = (n + 1) * s, k = [], I = [];
    for (let i = 0; i < cnt; i++) k.push(c.r, c.g, c.b); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { const a = i * s + j, b = i * s + (j + 1) % s; I.push(a, a + s, b, b, a + s, b + s); }
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cnt * 3), 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cnt * 3), 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); q.setAttribute('onor', q.attributes.normal); q.setIndex(I);
    this.mesh = meshOf(q, { recv: false }); this.mesh.frustumCulled = false; this.mesh.userData.line.frustumCulled = false; this.end = new THREE.Vector3();
  }
  set(ax, ay, az, bx, by, bz, cx, cy, cz) { // from a to b, curving through control point c
    const P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array; let k = 0; _a.set(ax, ay, az); _b.set(bx, by, bz); _cc.set(cx, cy, cz);
    for (let i = 0; i <= this.n; i++) {
      const t = i / this.n, u = 1 - t; const x = u * u * ax + 2 * u * t * cx + t * t * bx, y = u * u * ay + 2 * u * t * cy + t * t * by, z = u * u * az + 2 * u * t * cz + t * t * bz;
      _t.set(2 * u * (cx - ax) + 2 * t * (bx - cx), 2 * u * (cy - ay) + 2 * t * (by - cy), 2 * u * (cz - az) + 2 * t * (bz - cz)).normalize(); _u.set(0.3, 0.1, 1).cross(_t).normalize(); _w.crossVectors(_t, _u);
      for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = _u.x * c + _w.x * s, ny = _u.y * c + _w.y * s, nz = _u.z * c + _w.z * s; N[k] = nx; P[k++] = x + nx * this.r; N[k] = ny; P[k++] = y + ny * this.r; N[k] = nz; P[k++] = z + nz * this.r; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; this.end.set(bx, by, bz);
  }
}
// ---------- Flat pictures (tune boards, tiles, markers) ----------
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; // iPhones on iOS 15 don't have it
export function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = f2 => { x.clearRect(0, 0, w, h); f2(x, w, h); t.needsUpdate = true; }; return t; }
export const SYM = ['#d8432f', '#e9ab2e', '#3f78c4', '#4e9a55'];
export function sym(x, k, cx, cy, r, dim) {
  x.save(); x.globalAlpha = dim ? 0.25 : 1; x.fillStyle = SYM[k]; x.strokeStyle = '#1c1822'; x.lineWidth = r * 0.16; x.lineJoin = 'round'; x.beginPath();
  if (k === 0) x.arc(cx, cy, r * 0.85, 0, 7); else if (k === 1) for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, q = i % 2 ? r * 0.48 : r * 1.08; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } else if (k === 2) x.rect(cx - r * 0.75, cy - r * 0.75, r * 1.5, r * 1.5); else { x.moveTo(cx, cy - r); x.lineTo(cx + r, cy + r * 0.75); x.lineTo(cx - r, cy + r * 0.75); }
  x.closePath(); x.fill(); x.stroke(); x.restore();
}
// ---------- Sky: an old title card with sunburst rays ----------
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, t: U.time, st: { value: 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 v; uniform vec3 a,b,c; uniform float t, st; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      void main(){ vec3 d = normalize(v); float y = d.y; vec3 col = mix(a, b, smoothstep(-.12,.55,y)); vec2 q = vec2(d.x/(abs(d.z)+.0001), (y+.05)/(abs(d.z)+.0001)); float an = atan(q.y, q.x); float r = step(0., sin(an*14. + t*.12)); col = mix(col, c, r*.2*smoothstep(-.05,.2,y)*step(d.z,0.));
      if(st>.5){ vec2 e = d.xy*70.; vec2 g = floor(e); float s = step(.988, h(g))*(1.-smoothstep(.12,.22,length(fract(e)-.5))); col += s*step(.05,y)*.7*(.6+.4*sin(t*3.+h(g)*40.)); }
      gl_FragColor = vec4(col,1.);
      #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
export const inkSea = () => { // the spilled ink far below everything
  const m = new THREE.ShaderMaterial({ uniforms: { t: U.time, f: U.fogC, a: { value: new THREE.Color(C.navy) }, uN: U.fogN, uF: U.fogF, uBend: U.bend, off: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec3 w; varying float d; uniform vec2 uBend; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; vec4 mv = viewMatrix*p; d = -mv.z; mv.y -= uBend.y*mv.z*mv.z; mv.x += uBend.x*mv.z*mv.z; gl_Position = projectionMatrix*mv; }',
    fragmentShader: `varying vec3 w; varying float d; uniform vec3 f,a; uniform float t,uN,uF; uniform vec2 off; void main(){ vec2 p = (w.xz+off)*.16; float n = sin(p.x*2.+t*.5+sin(p.y*1.7+t*.3)*1.5)+sin(p.y*2.6-t*.4+sin(p.x*1.3)*1.6); float l = smoothstep(.9,.98,abs(fract(n*.5)-.5)*2.); vec3 c = a*(.8+.14*n) + l*(a*1.1+.012); c = mix(c, f, smoothstep(uN*1.1,uF*1.05,d)); gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 40, 40).rotateX(-Math.PI / 2), m); s.frustumCulled = false; return s;
};
