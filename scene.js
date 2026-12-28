{
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const T = window.THREE, stage = document.getElementById('stage');

let gl = null;
try { gl = T && new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { gl = null; }
if (gl) {
gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
stage.append(gl.domElement);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 90);
scene.fog = new T.Fog(0xffe1cc, 14, 42);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1), sun = new T.DirectionalLight(0xffffff, 2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -6, near: 1, far: 40 });
scene.add(hemi, sun, sun.target);

const mats = {};
const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const add = (geo, c, x = 0, y = 0, z = 0, p = scene, o) => {
  const m = new T.Mesh(geo, c.isMaterial ? c : mat(c, o));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
};
const box = (w, h, d, c, x, y, z, p, o) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, p, o);
const cyl = (r1, r2, h, c, x, y, z, p, n = 24) => add(new T.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z, p);
const ball = (r, c, x, y, z, p) => add(new T.SphereGeometry(r, 32, 24), c, x, y, z, p);
const cap = (r, l, c, x, y, z, p) => add(new T.CapsuleGeometry(r, l, 8, 20), c, x, y, z, p);
const group = (x, y, z, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };

/* Character: faces +z, feet at y 0 */
const SKIN = 0xf2ccae, HAIR = 0x14100f, JEAN = 0x1e2027, WHITE = 0xffffff, HIP = 1.07;
const cloth = (draw, u, v, o) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d'));
  const x = new T.CanvasTexture(c); x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(u, v); x.anisotropy = 8;
  return new T.MeshStandardMaterial({ side: T.DoubleSide, bumpMap: x, ...o });
};
const creases = g => { g.fillStyle = '#888'; g.fillRect(0, 0, 128, 128); g.filter = 'blur(5px)'; g.lineWidth = 9; for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? '#aaa' : '#666'; g.beginPath(); g.moveTo(-10, i * 16 - 6); g.quadraticCurveTo(64, i * 16 + (i % 3) * 12 - 12, 138, i * 16 - 6); g.stroke(); } };
const ribs = g => { for (let i = 0; i < 128; i += 16) { const q = g.createLinearGradient(i, 0, i + 16, 0); q.addColorStop(0, '#111'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#111'); g.fillStyle = q; g.fillRect(i, 0, 16, 128); } };
const TAUPE = 0x84766a, BLACK = 0x17181c;
const SHELL = cloth(creases, 3, 1.6, { color: TAUPE, roughness: .62, bumpScale: 2.2 }), SLEEVE = cloth(creases, 1, 1.5, { color: TAUPE, roughness: .62, bumpScale: 3 });
const BAND = cloth(ribs, 1, 1, { color: 0x6f6258, roughness: .75, bumpScale: 0 }), CORD = cloth(ribs, 9, 9, { color: 0x453a33, roughness: 1, bumpScale: 3 });
const me = group(0, 0, 0), hips = group(0, HIP, 0, me), chest = group(0, 0, 0, hips);
const lathe = (pts, c, gap) => { const m = add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 48, gap, Math.PI * 2 - gap * 2), c, 0, 0, 0, chest); m.scale.z = .74; return m; };
lathe([[0, -.1], [.31, -.1], [.325, .15], [.335, .45], [.33, .6], [.26, .7], [.145, .79], [.13, .8], [0, .8]], BLACK, 0);
const crew = add(new T.TorusGeometry(.135, .022, 12, 40), BLACK, 0, .8, .005, chest); crew.rotation.x = Math.PI / 2 + .12;
const OPEN = .2, cut = [[.35, -.03], [.385, .02], [.395, .15], [.395, .4], [.39, .57], [.325, .71], [.19, .81]];
lathe(cut, SHELL, OPEN); lathe([[.352, -.12], [.36, -.075], [.352, -.03]], BAND, OPEN);
for (const s of [-1, 1]) {
  const edge = [[.352, -.12], ...cut.slice(0, 6)].map(([q, y]) => new T.Vector3(s * q * Math.sin(OPEN), y, q * Math.cos(OPEN) * .74 + .004));
  add(new T.TubeGeometry(new T.CatmullRomCurve3(edge), 40, .009, 8), mat(0x4b4a4c, { metalness: .6, roughness: .4 }), 0, 0, 0, chest);
  const welt = box(.022, .19, .02, BAND, s * .27, .06, .2, chest); welt.rotation.set(0, s * .85, s * .22);
}
box(.02, .055, .012, mat(0xb9bcc4, { metalness: .7, roughness: .3 }), .075, -.17, .27, chest);
const nape = add(new T.TorusGeometry(.185, .055, 14, 40, Math.PI * 1.24), CORD, 0, .81, -.02, chest); nape.rotation.set(Math.PI / 2 - .2, 0, -Math.PI * 1.12); nape.scale.set(1.05, .9, 1);
for (const s of [-1, 1]) {
  const f = new T.Shape(); [[.09, -.05], [.12, .12], [.19, .15], [.3, .03], [.255, -.075]].forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](s * x, y)); f.closePath();
  const l = add(new T.ExtrudeGeometry(f, { depth: .02, bevelSize: .012, bevelThickness: .01, bevelSegments: 3 }), CORD, 0, .71, .215, chest); l.rotation.x = -.62;
}

const head = group(0, .85, 0, chest); head.scale.setScalar(.8); cyl(.15, .175, .28, SKIN, 0, -.12, -.01, head);
/* Sculpted head: a dense sphere, displaced and painted per vertex. u is the unit direction, +z is the face. */
const R = .33, skull = group(0, .37, .02, head);
const step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const bell = (v, w) => Math.exp(-(v * v) / (w * w));
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, k) => a + (b - a) * k;
const sculpt = u => {
  const { x, y, z } = u, m = Math.abs(x), front = step(.1, .5, z), n = hash(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)) - .5, ang = Math.atan2(m, z) + n * .09;
  const line = mix(mix(.61 - m * .05 + Math.sin(x * 17) * .012, .1, step(.76, 1.08, ang)), -.42, step(1.5, 1.9, ang));
  const hair = step(line - .04, line + .07, y + n * .1);
  const jaw = mix(mix(-.8, -.56, step(.2, .72, ang)), .16, step(.7, 1.22, ang));
  const beard = (1 - step(jaw - .1, jaw + .12, y + n * .14)) * (1 - step(1.5, 1.75, ang));
  const lipY = -.605 + x * x * 1.25;
  const tache = bell(y + .487 + m * .08 + Math.max(0, m - .22) * .5, .03) * (1 - step(.24, .31, m)) * (.6 + .4 * step(0, .05, m)) * front;
  const link = bell(m - .29 - (y + .55) * -.12, .04) * (1 - step(-.6, -.5, y)) * step(-.95, -.8, y) * .8 * front;
  const soul = bell(x, .05) * bell(y + .735, .04) * .85 * front;
  const browY = .25 + .035 * Math.sin(Math.min(1, Math.max(0, (m - .1) / .46)) * 2.3);
  const brow = step(.09, .15, m) * (1 - step(.48, .58, m)) * bell(y - browY, mix(.044, .022, step(.28, .54, m))) * front;
  const fuzz = Math.min(1, Math.max(beard, tache, link, soul) * (1 + n * .3));
  const mouth = 1 - step(.17, .25, m), lip = Math.max(bell(y - lipY - .03, .026), bell(y - lipY + .038, .034)) * mouth * front;
  let r = 1;
  r += front * (.075 * bell(x, .062) * step(-.36, .02, y) * (1 - step(.02, .24, y)) + .12 * bell(x, .075) * bell(y + .3, .09) + .055 * bell(m - .088, .042) * bell(y + .345, .045));
  r += front * (.022 * bell(y - .24, .07) * bell(m - .28, .25) - .065 * bell(m - .33, .16) * bell(y - .05, .1));
  r += front * (.026 * bell(x, .2) * bell(y - lipY - .03, .032) + .034 * bell(x, .17) * bell(y - lipY + .042, .04) - .018 * bell(x, .2) * bell(y - lipY, .014) - .025 * bell(x, .16) * bell(y + .71, .045) - .01 * bell(x, .02) * bell(y + .47, .05));
  r += front * (.032 * bell(m - .55, .15) * bell(y + .1, .11) - .035 * bell(m - .5, .16) * bell(y + .42, .17) + .085 * bell(x, .2) * bell(y + .88, .13));
  r += fuzz * .01 + brow * .006;
  const top = step(.46, .8, y), strand = Math.sin((x - z * .45) * 47 + Math.sin(z * 9 + x * 4) * 2.2);
  r += hair * (.02 + top * (.055 + .05 * step(-.4, .5, z) + .02 * x));
  const wide = (1 - .06 * (1 - step(-.4, .2, y))) * (1 + .06 * bell(y - .6, .3) + .08 * bell(y + .62, .16));
  return { beard, link, ang, tache, soul, brow, top, hair, strand, lip, n, p: [x * r * wide * .9 * R, y * r * 1.11 * R, z * r * .97 * R],
    fuzz: Math.max(fuzz * .92, Math.min(1, brow * .95)), seam: bell(y - lipY, .013) * (1 - step(.18, .25, m)) * front, nostril: bell(m - .058, .026) * bell(y + .392, .02) * front,
    blush: (bell(m - .5, .2) * bell(y + .2, .17) + bell(x, .09) * bell(y + .3, .1)) * front, under: bell(m - .33, .17) * bell(y - .05, .1) * front };
};
{
  const geo = new T.SphereGeometry(1, 360, 300), pos = geo.attributes.position, col = new Float32Array(pos.count * 3), u = new T.Vector3();
  const skin = new T.Color(SKIN), dark = new T.Color(HAIR), lipC = new T.Color(0xc4837a), red = new T.Color(0xe59b80), deep = new T.Color(0x6e3a32), shade = new T.Color(0xb98262), c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const f = sculpt(u.fromBufferAttribute(pos, i)); pos.setXYZ(i, ...f.p);
    c.copy(skin).lerp(red, f.blush * .22 + (f.n + .5) * .05).lerp(shade, f.under * .26).lerp(lipC, Math.min(1, f.lip)).lerp(deep, Math.min(1, f.seam * .85 + f.nostril * .9)).lerp(dark, Math.max(f.fuzz * .9, f.hair)).toArray(col, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
  add(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), 0, 0, 0, skull);
}
/* Strands rooted on the sculpted surface: long curved ones for the swept top, short straight ones elsewhere */
{
  let grain = 11; const rnd = () => (grain = grain * 16807 % 2147483647) / 2147483647, near = k => (rnd() - .5) * k;
  const long = new T.ConeGeometry(1, 1, 3, 5, true); long.translate(0, .5, 0);
  for (let i = 0, q = long.attributes.position; i < q.count; i++) { const y = q.getY(i), w = 1 - y ** 3; q.setXYZ(i, q.getX(i) / Math.max(.02, 1 - y) * w * (y > .99 ? 0 : 1), y - .3 * y * y, q.getZ(i) / Math.max(.02, 1 - y) * w * .006 * (y > .99 ? 0 : 1) + .62 * y * y); }
  long.computeVertexNormals();
  const short = new T.ConeGeometry(1, 1, 3, 1, true); short.translate(0, .5, 0);
  const cast = (geo, n, rough) => { const h = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: rough, side: T.DoubleSide }), n); h.count = 0; h.frustumCulled = false; skull.add(h); return h; };
  const locks = cast(long, 13000, .6), stubble = cast(short, 30000, .8), full = h => h.count >= h.instanceMatrix.count;
  const o = new T.Object3D(), up = new T.Vector3(0, 1, 0), u = new T.Vector3(), nrm = new T.Vector3(), d = new T.Vector3(), comb = new T.Vector3(), side = new T.Vector3(), M = new T.Matrix4(), c = new T.Color();
  const tint = (h, tone) => { h.setMatrixAt(h.count, o.matrix); h.setColorAt(h.count++, c.setHSL(.06, .22, tone)); };
  const put = (f, len, wid, tone = .005 + rnd() * .01) => { if (full(stubble)) return; d.normalize(); o.position.set(...f.p).addScaledVector(nrm, -.004); o.quaternion.setFromUnitVectors(up, d); o.scale.set(wid, len, wid); o.updateMatrix(); tint(stubble, tone); };
  const dense = (n, x0, x1, y0, y1, key, fn) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x = s * mix(x0, x1, rnd()), y = mix(y0, y1, rnd()); u.set(x, y, Math.sqrt(Math.max(.01, 1 - x * x - y * y))); nrm.copy(u); const f = sculpt(u); if (rnd() < f[key] * 1.1 - .15) fn(f, s, Math.abs(x)); } };
  dense(1500, 0, .32, -.66, -.4, 'tache', (f, s, m) => { d.set(s * (.6 + m) + near(.3), -.45 + near(.3), 0).addScaledVector(nrm, .2); put(f, .012 + rnd() * .007, .0019); });
  dense(260, 0, .1, -.82, -.66, 'soul', f => { d.set(near(.3), -1, 0).addScaledVector(nrm, .3); put(f, .013, .002); });
  dense(1700, .08, .6, .16, .36, 'brow', (f, s, m) => { d.set(s, mix(.7, -.25, step(.1, .42, m)) + near(.2), 0).addScaledVector(nrm, .15); put(f, .015 + rnd() * .005, .0017); });
  dense(700, .2, .42, -.95, -.5, 'link', (f, s) => { d.set(s * .1 + near(.3), -1, 0).addScaledVector(nrm, .3); put(f, .013 + rnd() * .006, .0021); });
  /* Cropped top: strands gather into clumps that share a tip, swept up at the front and across the crown */
  const clumps = [];
  while (clumps.length < 230) {
    const y = mix(.44, 1, rnd()), a = rnd() * Math.PI * 2, q = Math.sqrt(1 - y * y); u.set(q * Math.cos(a), y, q * Math.sin(a)); const f = sculpt(u); if (f.hair < .5) continue;
    nrm.copy(u); const fr = step(.05, .75, u.z), edge = step(.44, .7, y), len = mix(.05, mix(.085, .115, fr), edge) * (.85 + rnd() * .35);
    comb.set(.85 + near(.5), .15, mix(-.4, -.15, fr) + near(.5)).addScaledVector(nrm, -comb.dot(nrm)).normalize();
    const rise = nrm.clone().multiplyScalar(mix(.18, .72, fr) * (.85 + rnd() * .3)).addScaledVector(comb, .75).add(side.set(0, fr * .25, 0)).normalize().multiplyScalar(len);
    clumps.push({ u: u.clone(), rise, tip: new T.Vector3(...f.p).addScaledVector(rise, .72).addScaledVector(comb, len * .55) });
  }
  const tip = new T.Vector3(), bend = new T.Vector3();
  for (let i = 0; i < 160000 && !(full(locks) && full(stubble)); i++) {
    const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - y * y); u.set(q * Math.cos(a), y, q * Math.sin(a)); nrm.copy(u);
    const f = sculpt(u), s = Math.sign(u.x) || 1, pick = rnd();
    if (f.hair > .3 && y > .42 && !full(locks)) {
      let best = clumps[0], near1 = 9; for (const k of clumps) { const g = k.u.distanceToSquared(u); if (g < near1) { near1 = g; best = k; } }
      o.position.set(...f.p).addScaledVector(nrm, -.006); const l = .68 + rnd() * .42;
      d.copy(best.rise).multiplyScalar(l); tip.copy(best.tip).lerp(o.position.clone().add(bend.copy(best.tip).sub(o.position).normalize().multiplyScalar(best.rise.length())), .52);
      bend.copy(tip).sub(o.position).multiplyScalar(l).addScaledVector(d, -.7).divideScalar(.62);
      side.crossVectors(d, bend); if (side.lengthSq() < 1e-9) continue; side.normalize().multiplyScalar(.0029);
      M.makeBasis(side, d, bend); o.matrix.copy(M).setPosition(o.position); tint(locks, .005 + rnd() * .012);
    }
    if (f.hair > .3 && y < .62 && f.ang > .78 && pick < .75) {
      d.set(s * .12 + near(.35), -.85 + near(.35), -.45 + near(.3)).addScaledVector(nrm, .4); put(f, mix(.012, .042, step(0, .55, y)), .0025, .005 + rnd() * .01);
    } else if (f.beard > .15 && pick < f.beard) {
      d.set(s * .1 + near(.45), -1 + near(.4), .12 + near(.4)).addScaledVector(nrm, .42); put(f, mix(.017, .009, step(-.6, .1, y)) * (.8 + rnd() * .5), .0024, .005 + rnd() * .01);
    }
  }
}
const lids = [], part = (r, a, b, c, p) => add(new T.SphereGeometry(r, 40, 20, 0, Math.PI * 2, a * Math.PI, (b - a) * Math.PI), mat(c, { side: T.DoubleSide, roughness: .6 }), 0, 0, 0, p);
for (const s of [-1, 1]) {
  const ear = ball(.07, SKIN, s * .292, -.02, -.015, skull); ear.scale.set(.34, 1.1, .64); ear.rotation.y = s * .35;
  const fold = add(new T.TorusGeometry(.038, .009, 8, 24), 0xdba98a, s * .312, -.008, .018, skull); fold.rotation.y = s * .8; fold.scale.set(.85, 1.25, 1);
  const e = group(s * .104, .017, .243, skull); e.scale.set(1.42, 1.2, 1.12); e.rotation.y = s * .14;
  add(new T.SphereGeometry(.044, 32, 24), mat(0xefe7e0, { roughness: .25 }), 0, 0, 0, e);
  const iris = add(new T.SphereGeometry(.0215, 24, 16), mat(0x3b2317, { roughness: .2 }), -s * .001, .001, .033, e); iris.scale.z = .62; const pupil = ball(.0105, 0x080504, -s * .001, .001, .0425, e); pupil.scale.z = .5;
  ball(.0038, new T.MeshBasicMaterial({ color: 0xffffff }), .006, .009, .0465, e).castShadow = false;
  const LID = 0xedc5a6, upper = part(.0475, 0, .36, LID, e), lash = part(.0482, .346, .378, HAIR, e); upper.rotation.x = lash.rotation.x = .02;
  part(.0468, .645, 1, LID, e); lids.push(e);
}

const arm = s => {
  const sh = group(s * .335, .6, 0, chest); ball(.118, SLEEVE, 0, 0, 0, sh); cap(.106, .22, SLEEVE, 0, -.17, 0, sh);
  const el = group(0, -.33, 0, sh); cap(.098, .15, SLEEVE, 0, -.11, 0, el);
  cyl(.09, .094, .06, BAND, 0, -.26, 0, el); cyl(.052, .056, .11, SKIN, 0, -.34, 0, el);
  const h = ball(.077, SKIN, 0, -.39, 0, el); h.scale.set(.75, 1.15, 1);
  cap(.022, .05, SKIN, -s * .045, -.365, .05, el);
  return [sh, el];
};
const leg = s => {
  const h = group(s * .163, -.05, 0, hips); cap(.15, .3, JEAN, 0, -.2, 0, h);
  const k = group(0, -.45, 0, h); ball(.148, JEAN, 0, 0, 0, k); cyl(.147, .163, .47, JEAN, 0, -.48, 0, k);
  const shoe = cap(.092, .13, WHITE, 0, -.49, .07, k); shoe.rotation.x = Math.PI / 2; shoe.scale.z = .85;
  box(.17, .035, .31, 0xcfc8c2, 0, -.575, .07, k);
  return [h, k];
};
const [sL, eL] = arm(1), [sR, eR] = arm(-1), [hL, kL] = leg(1), [hR, kR] = leg(-1);

/* World: one landmark per stop, GAP apart */
const GAP = 15, ticks = [], WIN = new T.MeshStandardMaterial({ color: 0xffe9b8, emissive: 0xffc46b, emissiveIntensity: .1 });
const groundMat = new T.MeshStandardMaterial({ roughness: 1 }), pathMat = new T.MeshStandardMaterial({ roughness: 1 });
const ground = add(new T.PlaneGeometry(260, 120), groundMat, 45, -.02, -20); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
const path = add(new T.PlaneGeometry(260, 2.3), pathMat, 45, 0, 0); path.rotation.x = -Math.PI / 2; path.castShadow = false;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const tree = (x, z, s) => { const g = group(x, 0, z); g.scale.setScalar(s); cyl(.09, .13, .9, 0x6b4636, 0, 0, 0, g, 8); const c = [0x4f7d5c, 0x6b9464, 0xd9764a][Math.floor(rnd() * 3)]; ball(.62, c, 0, 1.35, 0, g); ball(.44, c, .36, 1.05, .12, g); ball(.42, c, -.36, 1.1, 0, g); };
for (let x = 6; x < 104; x += 5) { tree(x + rnd() * 2, -9 - rnd() * 4, 1.2 + rnd() * .8); if (Math.abs(((x + GAP / 2) % GAP + GAP) % GAP - GAP / 2) > 4.4) tree(x, -2.8 - rnd(), .8 + rnd() * .3); }
const lamp = x => { cyl(.04, .06, 2.7, 0x2c3550, x, 0, -1.7, scene, 10); ball(.15, WIN, x, 2.8, -1.7, scene); };
for (let i = 0; i < 7; i++) lamp(i * GAP + 5.6);
const windows = (w, h, d, nx, ny, g, y0 = .5) => { const geo = new T.BoxGeometry(w / nx * .5, h / ny * .5, .06), im = new T.InstancedMesh(geo, WIN, nx * ny), m = new T.Matrix4(); let i = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) im.setMatrixAt(i++, m.setPosition((a + .5) / nx * w - w / 2, y0 + (b + .5) / ny * h, d / 2 + .01)); g.add(im); };
const tower = (x, z, w, h, c) => { const g = group(x, 0, z); box(w, h, w * .8, c, 0, 0, 0, g); windows(w, h - .8, w * .8, 3, Math.round(h * 1.3), g); return g; };

let campus;
{ // campus
  campus = group(1.9, 0, -6); box(4.6, 2.5, 2, 0xf4f0ee, 1, 0, 0, campus); const f = group(1, 0, 0, campus); windows(4.4, 2, 2, 6, 2, f, .4); box(1.5, 3.1, 2.2, 0xb9674a, -1.6, 0, .1, campus);
}
{ // sensor car
  const g = group(GAP * 6 + 1.9, 0, -2.9); const c = 0xe8402a;
  const b = cap(.42, 2.1, c, 0, .62, 0, g); b.rotation.z = Math.PI / 2; b.scale.z = 1.5; b.scale.x = .85;
  const t = ball(.8, 0x2c3a5e, -.1, .95, 0, g); t.scale.set(1.05, .72, .72); box(.95, .07, .85, c, -.1, 1.47, 0, g);
  for (const x of [-.85, .85]) for (const z of [-.5, .5]) { const w = cyl(.31, .31, .2, 0x191c26, x, .2, z, g); w.rotation.x = Math.PI / 2; const h = cyl(.15, .15, .22, 0xdfe3ec, x, .2, z, g); h.rotation.x = Math.PI / 2; }
  cyl(.12, .16, .2, WHITE, -.1, 1.53, 0, g);
  for (let i = 0; i < 3; i++) { const m = new T.MeshBasicMaterial({ color: 0xe8402a, transparent: true }), r = new T.Mesh(new T.TorusGeometry(1, .02, 8, 60), m); r.rotation.x = Math.PI / 2; r.position.set(-.1, 1.72, 0); g.add(r); ticks.push(t => { const k = (t * .4 + i / 3) % 1; r.scale.setScalar(.2 + k * 1.7); m.opacity = 1 - k; }); }
}
{ // Frankfurt towers
  const x = GAP * 5 + .8; tower(x - 2.2, -7, 1.7, 5.2, 0x3e5c8a); tower(x, -8, 1.8, 7.6, 0x2b3f6b); tower(x + 2.2, -6.6, 1.6, 4.4, 0xc7604a); tower(x + 3.9, -8.4, 1.6, 6.2, 0x54749e); cyl(.03, .06, 1.6, WHITE, x, 7.6, -8, scene, 8);
}
{ // clustered publications
  const g = group(GAP * 4 + 2.3, 0, -3.4); cyl(1.5, 1.6, .25, 0x2b3f6b, 0, 0, 0, g, 40);
  [0xe8402a, 0x3e7cb1, 0xf2b84b].forEach((c, k) => { const q = group(0, 0, 0, g); for (let i = 0; i < 16; i++) { const a = rnd() * 6.3, r = rnd() * .5; const m = box(.24, .32, .05, c, (k - 1) * 1.15 + Math.cos(a) * r, .8 + (k % 2) * 1 + rnd() * 1.1, Math.sin(a) * r, q); m.rotation.y = rnd() * 2 - 1; ticks.push(t => m.rotation.y = Math.sin(t * .8 + i) * .6); } ticks.push(t => q.position.y = Math.sin(t + k * 2) * .1); });
}
{ // cloud and racks
  const g = group(GAP * 3 + 2.5, 0, -3.8);
  for (let i = -1; i < 2; i++) { box(.8, 1.9, .8, 0x24335c, i * 1.05, 0, 0, g); for (let j = 0; j < 5; j++) { box(.6, .07, .04, 0x6f86b8, i * 1.05, .3 + j * .32, .4, g); const l = ball(.035, new T.MeshBasicMaterial({ color: 0xff7a5c }), i * 1.05 + .22, .5 + j * .32, .41, g); l.castShadow = false; ticks.push(t => l.visible = Math.sin(t * 4 + i * 3 + j * 1.7) > -.4); } }
  const c = group(0, 3.2, 0, g); [[0, 0, .75], [-.8, -.15, .55], [.8, -.12, .58], [.35, .35, .6], [-.4, .28, .55], [1.35, -.25, .36], [-1.3, -.27, .34]].forEach(([x, y, r]) => ball(r, WHITE, x, y, 0, c)); ticks.push(t => { c.position.y = 3.2 + Math.sin(t) * .12; });
}
{ // bank and Berlin TV tower
  const g = group(GAP * 1 + 1.2, 0, -4.8), S = 0xf3e6da; box(5, .3, 2.4, 0xd9c4b4, 0, 0, 0, g); box(4.4, 2.3, 1.4, 0xe3d0c1, 0, .3, -.3, g);
  for (let i = 0; i < 6; i++) cyl(.17, .2, 2.3, S, -2 + i * .8, .3, .75, g); box(4.9, .35, 2.2, S, 0, 2.6, 0, g);
  const sh = new T.Shape(); sh.moveTo(-2.45, 0); sh.lineTo(2.45, 0); sh.lineTo(0, 1.05); add(new T.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false }), S, 0, 2.95, -1.05, g); box(.8, 1.5, .1, 0x24335c, 0, .3, .42, g);
  const t = group(GAP * 1 + 5.1, 0, -9); t.scale.setScalar(.66); cyl(.16, .42, 6, 0xd8d3d6, 0, 0, 0, t); add(new T.SphereGeometry(.75, 32, 24), mat(0xc4cad6, { metalness: .5, roughness: .35 }), 0, 6.3, 0, t); cyl(.1, .14, 1, 0xd8d3d6, 0, 7, 0, t); cyl(.02, .07, 2, 0xe8402a, 0, 8, 0, t);
}
{ // restaurant
  const g = group(GAP * 2 + 1.2, 0, -4.2); box(4.6, 3.4, 2, 0xffd9b8, 0, 0, 0, g); box(4.8, .2, 2.2, 0x24335c, 0, 3.4, 0, g); box(1.7, 1.2, .1, WIN, -1, .65, 1, g); box(.95, 1.9, .1, 0x24335c, 1.2, 0, 1, g); box(.6, .8, .12, WIN, 1.2, .9, 1.01, g);
  for (let i = 0; i < 9; i++) { const a = box(.51, .07, 1, i % 2 ? WHITE : 0xe8402a, -2.05 + i * .5125, 2.05, 1.4, g); a.rotation.x = .42; }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const q = cv.getContext('2d'); q.fillStyle = '#24335c'; q.fillRect(0, 0, 512, 112); q.fillStyle = '#fff'; q.font = '800 76px Figtree,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Ordinny', 256, 60);
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; add(new T.BoxGeometry(2.7, .6, .1), new T.MeshStandardMaterial({ map: tx }), 0, 2.93, 1.05, g);
  const tb = group(-2.9, 0, 2, g); cyl(.5, .5, .06, WHITE, 0, .8, 0, tb); cyl(.05, .05, .8, 0x24335c, 0, 0, 0, tb, 10); cyl(.26, .26, .05, 0xf2b84b, 0, .86, 0, tb); cyl(.21, .21, .03, 0xe8402a, 0, .9, 0, tb);
}

/* Theme */
const mq = matchMedia('(prefers-color-scheme:dark)');
const theme = () => {
  const d = document.documentElement.dataset.theme, dark = d ? d === 'dark' : mq.matches;
  scene.fog.color.set(dark ? 0x6b3f73 : 0xffe1cc);
  groundMat.color.set(dark ? 0x4a3866 : 0xf2a582); pathMat.color.set(dark ? 0x7a5f8e : 0xffe9da);
  hemi.color.set(dark ? 0xd9ccff : 0xfff3ea); hemi.groundColor.set(dark ? 0x6b3f73 : 0xe79a7c); hemi.intensity = dark ? 2.5 : 1.9;
  sun.color.set(dark ? 0xffd9cc : 0xfff0de); sun.intensity = dark ? 1.7 : 2.5; WIN.emissiveIntensity = dark ? 1.3 : .15; kick();
};

/* Scroll to position */
const steps = [...document.querySelectorAll('.step')]; let mids = [], small = false;
const measure = () => {
  const w = stage.clientWidth, h = stage.clientHeight; small = w <= 680; gl.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = small ? 38 : 32;
  cam.setViewOffset(w, h, small ? 0 : -w * .22, 0, w, h); cam.updateProjectionMatrix();
  mids = steps.map((s, i) => { const r = s.getBoundingClientRect(); return scrollY + (small && i ? r.bottom - h / 2 : r.top + r.height / 2); }); kick();
};
const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const goal = () => {
  const y = scrollY + 56 + stage.clientHeight / 2; let i = 0; while (i < mids.length - 2 && y > mids[i + 1]) i++;
  return (i + smooth(.15, .85, (y - mids[i]) / (mids[i + 1] - mids[i]))) * GAP;
};

/* Timeline: the marker sits wherever the character is */
const line = document.getElementById('line'), stops = [...line.querySelectorAll('a')]; let here = -1;
const track = () => {
  const p = x / GAP, i = Math.max(0, Math.min(stops.length - 1, Math.round(p)));
  line.style.setProperty('--p', p / (stops.length - 1)); line.style.setProperty('--r', Math.sin(ph) * 9 * Math.min(1, Math.abs(speed) / 2.2) + 'deg');
  line.classList.toggle('start', p < .5);
  stops.forEach((a, n) => a.classList.toggle('past', n <= p + .02));
  if (i !== here) { here = i; stops.forEach((a, n) => { a.classList.toggle('now', n === i); if (n === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); }
};
stops.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); stopTour(); scrollTo({ top: i ? stopAt(i) : 0, behavior: still ? 'instant' : 'smooth' }); }));
line.hidden = false;

/* Animation */
let x = 0, ph = 0, yaw = 0, act = '', at = 0, t = 1, last = 0, on = true, raf = 0, idle = 0, view = 0, px = 0, py = 0, first = true;
const J = {}, WAVE = 2.4;
const wave = () => { act = still ? '' : 'wave'; at = 0; kick(); };
const pose = dt => {
  const q = { hL: 0, hR: 0, kL: 0, kR: 0, sL: 0, sR: 0, zL: .17, zR: -.17, eL: -.22, eR: -.22, wR: 0, wL: 0, y: 0, tilt: 0, sway: 0, hy: px * .5, hx: py * .22 };
  const v = Math.min(1, Math.abs(q.v = speed) / 2.2);
  if (v > .04) {
    const s = Math.sin(ph), c = Math.cos(ph);
    Object.assign(q, { hL: -s * .62 * v, hR: s * .62 * v, kL: Math.max(0, c) * .95 * v, kR: Math.max(0, -c) * .95 * v, sL: s * .6 * v, sR: -s * .6 * v, eL: -.22 - .5 * v, eR: -.22 - .5 * v, y: (Math.abs(c) - .6) * .05 * v, tilt: .07 * v, hy: 0, hx: 0 });
  } else {
    q.y = Math.sin(t * 2) * .006;
    Object.assign(q, { sL: 0.191, zL: 0.464, eL: -0.99, wL: -0.999, sR: 0.191, zR: -0.464, eR: -0.99, wR: 0.999 });
    if (act === 'wave') { q.sR = 0; q.zR = -2.35; q.eR = 0; q.wR = -.25 + Math.sin(at * 11) * .42; q.sway = .05; }
  }
  const k = first || still ? 1 : 1 - Math.exp(-dt * 16); for (const n in q) J[n] = (J[n] ?? q[n]) + (q[n] - (J[n] ?? q[n])) * k;
  hL.rotation.x = J.hL; hR.rotation.x = J.hR; kL.rotation.x = J.kL; kR.rotation.x = J.kR;
  sL.rotation.set(J.sL, 0, J.zL); sR.rotation.set(J.sR, 0, J.zR); eL.rotation.set(J.eL, 0, J.wL); eR.rotation.set(J.eR, 0, J.wR);
  hips.position.y = HIP + J.y; chest.rotation.set(J.tilt, 0, J.sway); head.rotation.set(J.hx, J.hy, -J.sway * .6);
  const bl = t % 3.7 < .12 ? .12 : 1.2; for (const e of lids) e.scale.y = bl;
};
let speed = 0;
const frame = now => {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!still) t += dt;
  const g = goal(), old = x; x = first || still ? g : x + Math.max(-14 * dt, Math.min(14 * dt, (g - x) * (1 - Math.exp(-dt * 5))));
  if (Math.abs(g - x) > GAP * 1.6) x = g - Math.sign(g - x) * GAP * 1.6;
  speed += ((still || first ? 0 : (x - old) / dt) - speed) * .3; ph += (x - old) * 2.7;
  const moving = Math.abs(speed) > .25; if (moving) { act = ''; idle = 0; } else idle += dt;
  if (act && (at += dt) > WAVE) { act = ''; idle = 0; }
  if (!act && idle > 9 && !still) wave();
  const face = moving ? Math.sign(speed) * 1.35 : small ? 0 : -.3; yaw += (face - yaw) * (still ? 1 : 1 - Math.exp(-dt * 8));
  me.position.x = x; me.rotation.y = yaw; pose(dt); track();
  const wide = smooth(.15, .85, x / GAP); view = wide; campus.visible = !small; const D = small ? 10.8 + wide * 1.2 : 7 + wide * 3.6;
  const ty = small ? (2.3 - wide * 2.35) + (stage.clientHeight < 640 ? .3 * (1 - wide) : 0) : 1.35 + wide * .35;
  cam.position.set(x + (small ? .5 : .2) * wide, ty + .75 + wide * .5, D); cam.lookAt(x + .5 * wide, ty, 0);
  sun.position.set(x - 6, 9, 8); sun.target.position.set(x, 0, -2);
  for (const f of ticks) f(t);
  gl.render(scene, cam); first = false; if (on && !still) kick();
};
function kick() { if (!raf && on) raf = requestAnimationFrame(frame); }

/* Guided walk: scrolls through every stop, pausing to read. Any input from the visitor hands control back. */
let tour = 0;
const stopTour = () => { cancelAnimationFrame(tour); tour = 0; };
const stopAt = i => mids[i] - 56 - stage.clientHeight / 2;
document.getElementById('walk-me').addEventListener('click', e => {
  if (still) return;
  e.preventDefault(); stopTour();
  const TRAVEL = 2600, READ = 3200; let i = 1, from = scrollY, t0 = performance.now();
  const go = now => {
    const k = (now - t0) / TRAVEL; scrollTo({ top: mix(from, stopAt(i), smooth(0, 1, k)), behavior: 'instant' });
    if (now - t0 > TRAVEL + READ) { if (i === steps.length - 1) return stopTour(); from = stopAt(i++); t0 = now; }
    tour = requestAnimationFrame(go);
  };
  tour = requestAnimationFrame(go);
});
for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, stopTour, { passive: true });
const ray = new T.Raycaster();
gl.domElement.addEventListener('click', e => { const r = gl.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (ray.intersectObject(me, true).length) wave(); });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; px = (e.clientX / innerWidth - (small ? .5 : .72)) * 1.6; py = (e.clientY / innerHeight - .4) * 1.4; }, { passive: true });
addEventListener('scroll', kick, { passive: true });
mq.addEventListener('change', theme);
const themeWatch = new MutationObserver(theme); themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const sizeWatch = new ResizeObserver(measure); sizeWatch.observe(stage); sizeWatch.observe(document.getElementById('steps'));
const seen = new IntersectionObserver(([e]) => { on = e.isIntersecting; kick(); }); seen.observe(stage);
gl.domElement.addEventListener('webglcontextlost', e => e.preventDefault());
theme(); measure(); wave();
}
}
