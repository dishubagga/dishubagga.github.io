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
const SKIN = 0xecba99, JEAN = 0x1e2027, WHITE = 0xffffff, HIP = 1.07;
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

const head = group(0, .85, 0, chest); head.scale.setScalar(.88); cyl(.145, .142, .28, SKIN, 0, -.12, -.01, head);
/* Head: shaped to the photo's proportions and wrapped in face.js, a texture baked from it. Rows are photo pixels (y down), columns the angle round the head, 0 = face. */
const skull = group(0, .37, .02, head), PX = 1 / 980, TOP = 88, BOTTOM = 948, MID = 587;
const mix = (a, b, k) => a + (b - a) * k, bell = (v, w) => Math.exp(-(v * v) / (w * w));
const curve = pts => y => {
  let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++;
  const at = n => pts[Math.min(pts.length - 1, Math.max(0, n))], [y0, a] = at(i), [y1, b] = at(i + 1), h = y1 - y0, k = Math.min(1, Math.max(0, (y - y0) / h));
  const slope = n => n <= 0 || n >= pts.length - 1 ? (at(Math.min(n + 1, pts.length - 1))[1] - at(Math.max(n - 1, 0))[1]) / (at(Math.min(n + 1, pts.length - 1))[0] - at(Math.max(n - 1, 0))[0]) : (at(n + 1)[1] - at(n - 1)[1]) / (at(n + 1)[0] - at(n - 1)[0]);
  const k2 = k * k, k3 = k2 * k; return Math.max(0, (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * slope(i) + (3 * k2 - 2 * k3) * b + (k3 - k2) * h * slope(i + 1));
};
let inner;
const halfWidth = curve([[88, 0], [96, 70], [115, 125], [150, 172], [200, 208], [300, 268], [400, 274], [500, 264], [560, 246], [620, 236], [700, 229], [750, 218], [800, 198], [850, 162], [900, 106], [930, 60], [948, 0]]);
const front = curve([[88, 0], [96, 85], [115, 150], [150, 208], [200, 246], [260, 266], [350, 278], [450, 284], [522, 270], [600, 274], [712, 284], [790, 276], [850, 276], [900, 246], [930, 180], [948, 40]]);
const back = curve([[88, 0], [96, 90], [115, 160], [150, 222], [200, 266], [300, 312], [400, 322], [500, 306], [600, 262], [700, 190], [800, 130], [900, 80], [948, 40]]);
const surface = (a, y) => {
  const s = Math.sin(a), c = Math.cos(a), x = halfWidth(y) * s, f = Math.max(0, c);
  let z = c > 0 ? front(y) * c ** .82 : back(y) * c;
  const on = f * f, m = Math.abs(x);
  z += on * (62 * bell(x, 30) * bell(y - 612, 34) + 34 * bell(x, 24) * bell(y - 555, 50) + 16 * bell(m - 44, 20) * bell(y - 620, 22) + 9 * bell(y - 462, 26) * bell(m - 100, 90) - 13 * bell(m - 99, 46) * bell(y - 524, 26) + 9 * bell(x, 80) * bell(y - 690, 22) + 7 * bell(x, 60) * bell(y - 742, 16) + 12 * bell(x, 70) * bell(y - 850, 45) + 9 * bell(m - 150, 45) * bell(y - 610, 45));
  return [x * PX, (MID - y) * PX, z * PX];
};
{
  const ROWS = 150, COLS = 180, pos = [], uv = [], idx = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const v = (1 - Math.cos(j / ROWS * Math.PI)) / 2, a = (i / COLS * 2 - 1) * Math.PI; pos.push(...surface(a, mix(TOP, BOTTOM, v))); uv.push(i / COLS, 1 - v);
    if (j < ROWS && i < COLS) { const p = j * (COLS + 1) + i, q = p + COLS + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const face = new T.TextureLoader().load(window.HEAD, () => kick()); face.colorSpace = T.SRGBColorSpace; face.anisotropy = 8;
  inner = add(geo, new T.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: 0xffffff, emissiveIntensity: .45, color: 0xb0b0b0, roughness: .75 }), 0, 0, 0, skull);
}
/* Illustrated face curved over the front of the head. Eyes, brows and mouth are drawn live, so it can blink, look around and grin. */
let express;
{
  const W = 620, H = 920, X0 = 190, Y0 = 40, geo = new T.PlaneGeometry(W * PX, H * PX, 90, 130), q = geo.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i) / PX + X0 + W / 2 - 500, y = Y0 + H / 2 - q.getY(i) / PX, w = halfWidth(Math.min(870, Math.max(230, y))) * 1.04, a = Math.asin(Math.max(-1, Math.min(1, x / w)));
    q.setXYZ(i, x * PX, (MID - y) * PX, surface(a * .97, Math.min(880, Math.max(230, y)))[2] - bell(y - 40, 130) * .1 + .014);
  }
  geo.computeVertexNormals();
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), base = new Image(); cv.width = W; cv.height = H;
  const cut = new T.CanvasTexture(cv); cut.colorSpace = T.SRGBColorSpace; cut.anisotropy = 8;
  const INK = '#1a1416', fill = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); }, line = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(new Path2D(d)); };
  const tache = 'M500 662C478 638 448 640 420 652C384 658 358 670 358 696C358 712 364 724 374 732C380 716 392 706 410 703C444 698 470 682 500 686C530 682 556 698 594 704C606 706 618 716 624 732C634 724 640 712 640 696C640 670 616 658 580 652C552 640 522 638 500 662Z';
  const brow = 'M306 490C326 452 366 434 412 435C440 436 458 446 462 462C462 474 452 480 438 478C392 468 346 474 306 490Z';
  let was = '';
  express = (blink, grin, gx, gy) => {
    const key = [blink * 12, grin * 14, gx * 1.5, gy * 1.5].map(Math.round).join(); if (key === was || !base.complete || !base.naturalWidth) return; was = key;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0); g.translate(-X0, -Y0);
    const lip = 760 + grin * 30, gap = 736 + grin * 36, teeth = 727 + grin * 6;
    fill('#c96a64', `M396 700C440 694 470 684 498 692C526 684 560 694 606 700C584 ${lip - 18} 546 ${lip} 500 ${lip}S416 ${lip - 18} 396 700Z`);
    g.save(); g.clip(new Path2D(`M412 704C460 708 540 708 590 704C570 ${gap - 7} 540 ${gap} 500 ${gap}S432 ${gap - 7} 412 704Z`));
    g.fillStyle = '#5a2226'; g.fillRect(380, 690, 240, 120); g.fillStyle = '#e0776f'; g.beginPath(); g.ellipse(500, gap + 8, 52, 24, 0, 0, 7); g.fill();
    fill('#fff8f1', `M400 700H602V706C566 ${teeth - 2} 540 ${teeth + 2} 500 ${teeth + 2}S436 ${teeth - 2} 400 706Z`); g.restore();
    fill(INK, tache);
    for (const s of [0, 1]) {
      g.save(); if (s) { g.translate(996, 0); g.scale(-1, 1); }
      g.save(); g.translate(0, -grin * 12); fill(INK, brow); g.restore();
      g.translate(396, 525); g.scale(1.16, 1.22); g.translate(-396, -525);
      const lid = mix(496, 545, blink), low = mix(540, 546, blink) - grin * 3, eye = `M340 530C362 ${lid} 418 ${lid - 1} 448 529`;
      g.save(); g.clip(new Path2D(eye + `C418 ${low} 372 ${low} 340 530Z`)); g.fillStyle = '#fffaf5'; g.fillRect(330, 480, 130, 80);
      const ix = 398 + (s ? -gx : gx), iy = 519 + gy, dot = (c, x, y, q) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
      dot('#4a2c21', ix, iy, 18); dot('#120b0a', ix, iy, 10); dot('#fff', ix + (s ? -7 : 7), iy - 7, 5.5); g.restore();
      line(INK, 10, eye); line('#b06f5244', 6, 'M360 548C384 557 412 556 432 546'); g.restore();
    }
    cut.needsUpdate = true;
  };
  base.onload = () => { was = ''; express(0, 0, 0, 0); kick(); }; base.src = window.FACE;
  add(geo, new T.MeshStandardMaterial({ map: cut, emissiveMap: cut, emissive: 0xffffff, emissiveIntensity: .5, color: 0xa0a0a0, roughness: .9, transparent: true, alphaTest: .04 }), 0, 0, 0, skull).castShadow = false;
  inner.scale.set(.94, .96, .96); inner.position.z = -.012;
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
  const g = group(GAP * 4 + 1.9, 0, -2.9); const c = 0xe8402a;
  const b = cap(.42, 2.1, c, 0, .62, 0, g); b.rotation.z = Math.PI / 2; b.scale.z = 1.5; b.scale.x = .85;
  const t = ball(.8, 0x2c3a5e, -.1, .95, 0, g); t.scale.set(1.05, .72, .72); box(.95, .07, .85, c, -.1, 1.47, 0, g);
  for (const x of [-.85, .85]) for (const z of [-.5, .5]) { const w = cyl(.31, .31, .2, 0x191c26, x, .2, z, g); w.rotation.x = Math.PI / 2; const h = cyl(.15, .15, .22, 0xdfe3ec, x, .2, z, g); h.rotation.x = Math.PI / 2; }
  cyl(.12, .16, .2, WHITE, -.1, 1.53, 0, g);
  for (let i = 0; i < 3; i++) { const m = new T.MeshBasicMaterial({ color: 0xe8402a, transparent: true }), r = new T.Mesh(new T.TorusGeometry(1, .02, 8, 60), m); r.rotation.x = Math.PI / 2; r.position.set(-.1, 1.72, 0); g.add(r); ticks.push(t => { const k = (t * .4 + i / 3) % 1; r.scale.setScalar(.2 + k * 1.7); m.opacity = 1 - k; }); }
}
{ // Frankfurt towers
  const x = GAP * 3 + .8; tower(x - 2.2, -7, 1.7, 5.2, 0x3e5c8a); tower(x, -8, 1.8, 7.6, 0x2b3f6b); tower(x + 2.2, -6.6, 1.6, 4.4, 0xc7604a); tower(x + 3.9, -8.4, 1.6, 6.2, 0x54749e); cyl(.03, .06, 1.6, WHITE, x, 7.6, -8, scene, 8);
}
{ // clustered publications
  const g = group(GAP * 6 + 2.3, 0, -3.4); cyl(1.5, 1.6, .25, 0x2b3f6b, 0, 0, 0, g, 40);
  [0xe8402a, 0x3e7cb1, 0xf2b84b].forEach((c, k) => { const q = group(0, 0, 0, g); for (let i = 0; i < 16; i++) { const a = rnd() * 6.3, r = rnd() * .5; const m = box(.24, .32, .05, c, (k - 1) * 1.15 + Math.cos(a) * r, .8 + (k % 2) * 1 + rnd() * 1.1, Math.sin(a) * r, q); m.rotation.y = rnd() * 2 - 1; ticks.push(t => m.rotation.y = Math.sin(t * .8 + i) * .6); } ticks.push(t => q.position.y = Math.sin(t + k * 2) * .1); });
}
{ // cloud and racks
  const g = group(GAP * 2 + 2.5, 0, -3.8);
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
  const g = group(GAP * 5 + 1.2, 0, -4.2); box(4.6, 3.4, 2, 0xffd9b8, 0, 0, 0, g); box(4.8, .2, 2.2, 0x24335c, 0, 3.4, 0, g); box(1.7, 1.2, .1, WIN, -1, .65, 1, g); box(.95, 1.9, .1, 0x24335c, 1.2, 0, 1, g); box(.6, .8, .12, WIN, 1.2, .9, 1.01, g);
  for (let i = 0; i < 9; i++) { const a = box(.51, .07, 1, i % 2 ? WHITE : 0xe8402a, -2.05 + i * .5125, 2.05, 1.4, g); a.rotation.x = .42; }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const q = cv.getContext('2d'); q.fillStyle = '#24335c'; q.fillRect(0, 0, 512, 112); q.fillStyle = '#fff'; q.font = '800 76px Figtree,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Ordinny', 256, 60);
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; add(new T.BoxGeometry(2.7, .6, .1), new T.MeshStandardMaterial({ map: tx }), 0, 2.93, 1.05, g);
  const tb = group(-2.9, 0, 2, g); cyl(.5, .5, .06, WHITE, 0, .8, 0, tb); cyl(.05, .05, .8, 0x24335c, 0, 0, 0, tb, 10); cyl(.26, .26, .05, 0xf2b84b, 0, .86, 0, tb); cyl(.21, .21, .03, 0xe8402a, 0, .9, 0, tb);
}

/* One funny moment per job. Props pop up when he stops there and vanish when he walks on; `play` moves them, `act` poses him. */
const props = [], gags = {}; let gag = 0, gt = 0;
/* phone: [x, scale] for narrow screens, where there is little room beside him. On tablets the card covers his right side, so props mirror to his left */
const prop = (stop, x, y, z, p, phone) => { const g = group(x, y, z, p); g.scale.setScalar(.001); g.visible = false; props.push({ stop, g, s: 0, x, phone }); return g; };
const sign = (text, w, h, x, y, z, p, bg = '#24335c', size = 64) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const q = c.getContext('2d');
  q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); q.fillStyle = '#fff'; q.font = `800 ${size}px Figtree,system-ui,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
  const rows = text.split('\n'); rows.forEach((r, i) => q.fillText(r, 256, c.height / 2 + (i - (rows.length - 1) / 2) * size * 1.15));
  const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; return add(new T.BoxGeometry(w, h, .04), new T.MeshStandardMaterial({ map: m }), x, y, z, p);
};
const GOLD = mat(0xf2b84b, { metalness: .45, roughness: .35 });
{ // Berlin: a bot fires off flat applications until one of them lands the key
  const X = GAP, flat = prop(1, X - 2.1, 0, -.9, scene, [X - 1.4, .62]); box(1.3, 1.9, .9, 0xd98a5c, 0, 0, 0, flat); box(1.42, .12, 1.02, 0x24335c, 0, 1.9, 0, flat); windows(1.2, 1, .9, 3, 2, flat, .75); box(.3, .55, .06, 0x24335c, .3, 0, .45, flat); sign('FLAT\nTO RENT', .78, .42, -.15, 2.3, .1, flat, '#d2331d', 104);
  const move = prop(1, X - 1.05, 0, .35, scene, [X - .9, .72]); box(.55, .4, .42, 0xc99a6b, 0, 0, 0, move); box(.4, .32, .36, 0xd8ad80, .03, .4, 0, move).rotation.y = .3; sign('CHEMNITZ\n→ BERLIN', .5, .24, 0, .2, .215, move, '#a8763f', 88);
  const lap = prop(1, 0, 1.36, .5, me); box(.56, .03, .36, 0xb9bcc4, 0, 0, 0, lap); const lid = box(.56, .37, .025, 0xb9bcc4, 0, .01, .19, lap); lid.rotation.x = .3; ball(.035, 0xe8402a, 0, .22, .245, lap).scale.z = .3;
  const key = prop(1, 0, -.5, .03, eR), ring = add(new T.TorusGeometry(.085, .026, 10, 28), GOLD, 0, -.2, 0, key); ring.castShadow = false; cyl(.022, .022, .24, GOLD, 0, -.13, 0, key, 10); box(.08, .035, .03, GOLD, .045, .05, 0, key); box(.06, .035, .03, GOLD, .035, -.02, 0, key);
  const mail = Array.from({ length: 6 }, () => { const g = prop(1, 0, 0, 0); box(.3, .2, .02, WHITE, 0, -.1, 0, g); const v = new T.Shape(); v.moveTo(-.15, .1); v.lineTo(.15, .1); v.lineTo(0, -.02); add(new T.ExtrudeGeometry(v, { depth: .03, bevelEnabled: false }), 0xf0b49a, 0, 0, -.015, g); ball(.024, 0xe8402a, 0, -.01, .012, g); return g; });
  const LOOP = 8, WIN_AT = 5; gags[1] = {
    play: a => {
      const k = a % LOOP, won = k > WIN_AT; key.visible = won;
      mail.forEach((g, i) => { const q = (k - i * .7) / 1.2; g.visible = q > 0 && q < 1; g.position.set(mix(X - .1, flat.position.x + .3, q), mix(1.6, 1, q) + Math.sin(q * Math.PI) * 1.1, mix(.7, -.3, q)); g.rotation.z = q * 5; });
    },
    act: (q, a) => {
      const k = a % LOOP; Object.assign(q, { sL: -.55, zL: .12, eL: -1.05 + Math.sin(a * 23) * .1, wL: -.3, sR: -.55, zR: -.12, eR: -1.05 + Math.cos(a * 27) * .1, wR: .3, hx: .16, nod: Math.sin(a * 9) * .02 });
      if (k > WIN_AT) Object.assign(q, { sR: 0, zR: -2.75, eR: 0, wR: 0, hx: -.06, sway: .05, roll: .1, y: Math.abs(Math.sin((k - WIN_AT) * 6)) * .16 });
      return k > WIN_AT ? { grin: 1, gx: -6, gy: -5 } : { grin: 0, gx: Math.sin(a * 8) * 4, gy: 6 };
    } };
}
{ // Two AWS badges in the air, and the coffee it took
  const coin = src => { const g = prop(2, 0, 0, 0, me), m = new T.TextureLoader().load(src, () => kick()); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; const b = add(new T.PlaneGeometry(.62, .62), new T.MeshBasicMaterial({ map: m, transparent: true, alphaTest: .1, side: T.DoubleSide }), 0, 0, 0, g); b.castShadow = false; return g; };
  const badges = [coin('badge-ccp.png'), coin('badge-saa.png')], TOSS = 1.5;
  const cups = [0, 1, 2, 3, 4, 5, 6].map(i => { const g = prop(2, GAP * 2 - 1.15 + Math.sin(i * 2.1) * .035, i * .2, .3, scene, [GAP * 2 - 1.15 + Math.sin(i * 2.1) * .035, 1]); cyl(.12, .09, .22, WHITE, 0, 0, 0, g); cyl(.118, .1, .1, 0xb9674a, 0, .06, 0, g); cyl(.127, .127, .03, 0x3a2a22, 0, .21, 0, g); return g; });
  gags[2] = {
    play: a => {
      badges.forEach((g, i) => { const k = (a / TOSS + i / 2) % 1, up = k < .7, q = up ? k / .7 : (k - .7) / .3, dir = up ? 1 : -1; g.position.set(dir * mix(-.62, .62, q), up ? 1.45 + Math.sin(q * Math.PI) * 1.75 : 1.45 - Math.sin(q * Math.PI) * .12, .62); g.rotation.z = Math.sin(a * 3 + i) * .25; });
      cups.forEach((g, i) => { g.visible = still || a > i * .9; g.rotation.z = Math.sin(a * 2.2) * .012 * i; });
    },
    act: (q, a) => {
      const w = a / TOSS * Math.PI * 4; Object.assign(q, { sL: -.35 + Math.sin(w) * .16, zL: .42, eL: -1.1, wL: 0, sR: -.35 - Math.sin(w) * .16, zR: -.42, eR: -1.1, wR: 0, hx: -.12, roll: Math.sin(w / 2) * .08, y: Math.abs(Math.sin(w / 2)) * .02 });
      return { grin: .5, gx: Math.sin(w / 2) * 9, gy: -6 };
    } };
}
{ // One-man army: helmet on, salute, march, deploy
  const OLIVE = 0x5d6b3a, hat = prop(3, 0, .23, -.012, skull), dome = add(new T.SphereGeometry(1, 36, 18, 0, 7, 0, Math.PI / 2), OLIVE, 0, 0, 0, hat); dome.scale.set(.335, .345, .375); const rim = add(new T.TorusGeometry(1, .06, 10, 48), 0x4c5830, 0, 0, 0, hat); rim.rotation.x = Math.PI / 2; rim.scale.set(.345, .385, .4); sign('</>', .2, .12, 0, .15, .36, hat, '#4c5830', 190).rotation.x = -.35;
  const pad = prop(3, GAP * 3 - 1.7, 0, .1, scene, [GAP * 3 - 1.2, .66]); cyl(.5, .56, .1, 0x2b3f6b, 0, 0, 0, pad, 32); sign('DEPLOY', .72, .2, 0, .13, .56, pad, '#d2331d', 100);
  const ship = prop(3, GAP * 3 - 1.7, .1, .1, scene, [GAP * 3 - 1.2, .66]); cyl(.17, .2, .7, WHITE, 0, .16, 0, ship); add(new T.ConeGeometry(.17, .32, 24), 0xe8402a, 0, 1.02, 0, ship); ball(.075, 0x3e7cb1, 0, .62, .15, ship); for (let i = 0; i < 3; i++) { const f = group(0, 0, 0, ship); f.rotation.y = i * 2.09 + .5; box(.18, .28, .03, 0xe8402a, .24, .08, 0, f); }
  const fire = add(new T.ConeGeometry(.13, .5, 16), new T.MeshBasicMaterial({ color: 0xffa63d }), 0, -.1, 0, ship); fire.rotation.x = Math.PI; fire.castShadow = false;
  gags[3] = {
    play: a => { const k = still ? 0 : a % 4.5, up = Math.max(0, k - 1.8); ship.position.y = .1 + up * up * 1.6; ship.position.x = pad.position.x + (k > 1 && !up ? Math.sin(a * 60) * .012 : 0); ship.visible = up < 2.2; fire.visible = k > 1; fire.scale.y = .8 + Math.sin(a * 40) * .25; },
    act: (q, a) => {
      const m = still ? 0 : Math.sin(a * 5), l = Math.max(0, m), r = Math.max(0, -m);
      Object.assign(q, { hL: -l * .85, kL: l * 1.15, hR: -r * .85, kR: r * 1.15, y: Math.abs(m) * .03, sR: -.25, zR: -2.55, eR: 0, wR: -.95, sL: m * .35, zL: .14, eL: -.1, wL: 0, nod: 0, roll: 0, hx: -.05 });
      return { grin: 0, gx: 0, gy: 0 };
    } };
}
{ // Sensor head: his hands play the live chart
  const cap4 = prop(4, 0, .3, -.02, skull), band = add(new T.TorusGeometry(1, .07, 10, 48), 0x24335c, 0, 0, 0, cap4); band.rotation.x = Math.PI / 2; band.scale.set(.31, .345, .6); cyl(.014, .014, .4, 0x9aa3b8, 0, .2, 0, cap4, 8); ball(.06, 0xe8402a, 0, .64, 0, cap4);
  const waves = [0, 1].map(() => { const m = new T.MeshBasicMaterial({ color: 0xe8402a, transparent: true }), r = new T.Mesh(new T.TorusGeometry(1, .03, 8, 48), m); r.position.y = .64; cap4.add(r); return r; });
  const board = prop(4, GAP * 4 - 1.75, 1.75, .1, scene, [GAP * 4 - 1.2, .56]), c = document.createElement('canvas'), q2 = c.getContext('2d'); c.width = 384; c.height = 256; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  box(1.74, 1.18, .05, WHITE, 0, -.59, -.03, board); add(new T.PlaneGeometry(1.62, 1.08), new T.MeshBasicMaterial({ map }), 0, 0, .01, board).castShadow = false; const post = group(0, -.55, -.04, board); cyl(.03, .03, 1.2, 0x9aa3b8, 0, -1.2, 0, post, 10); const foot = cyl(.32, .36, .05, 0x24335c, 0, -1.2, 0, post);
  const hand = a => Math.sin(a * 2.1) * .65 + Math.sin(a * 5.3) * .35;
  gags[4] = {
    play: a => {
      const drop = small || flip ? 1.75 / .56 - .55 : 1.2; post.children[0].scale.y = drop / 1.2; post.children[0].position.y = -drop / 2; foot.position.y = -drop + .025;
      waves.forEach((r, i) => { const k = (a * .9 + i / 2) % 1; r.scale.setScalar(.08 + k * .38); r.material.opacity = 1 - k; });
      q2.fillStyle = '#16213d'; q2.fillRect(0, 0, 384, 256); q2.fillStyle = '#fff'; q2.font = '700 24px Figtree,system-ui,sans-serif'; q2.fillText('Sensor 01', 20, 38); q2.fillStyle = Math.sin(a * 6) > 0 ? '#ff7a5c' : '#5a3440'; q2.beginPath(); q2.arc(286, 30, 8, 0, 7); q2.fill(); q2.fillStyle = '#fff'; q2.fillText('LIVE', 302, 38);
      for (let i = 0; i < 12; i++) { const v = 22 + 20 * (1 + hand(a - (11 - i) * .22)); q2.fillStyle = '#3e5c8a'; q2.fillRect(20 + i * 29.2, 240 - v, 20, v); }
      q2.strokeStyle = '#ff7a5c'; q2.lineWidth = 6; q2.lineJoin = 'round'; q2.beginPath(); for (let i = 0; i <= 86; i++) q2.lineTo(20 + i * 4, 112 - hand(a - (86 - i) * .035) * 44); q2.stroke(); map.needsUpdate = true;
    },
    act: (q, a) => {
      const v = hand(a); Object.assign(q, { sR: -.15, zR: -1.35 - v * .5, eR: 0, wR: -.25 - v * .2, sL: -.5, zL: .3, eL: -1.2 + Math.sin(a * 7) * .12, wL: -.2, roll: v * .09, sway: v * .03 });
      if (flip) for (const [l, r, d] of [['sL', 'sR', 1], ['zL', 'zR', -1], ['eL', 'eR', 1], ['wL', 'wR', -1]]) [q[l], q[r]] = [q[r] * d, q[l] * d];
      return { grin: .6 + v * .3, gx: flip ? 9 : -9, gy: -v * 4 };
    } };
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
const steps = [...document.querySelectorAll('.step')]; let mids = [], small = false, flip = false;
const measure = () => {
  const w = stage.clientWidth, h = stage.clientHeight; small = w <= 680; flip = !small && w < 1090; gl.setSize(w, h, false);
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

/* Speech bubble: beside the head, or above it when the screen is too narrow, until the walk starts. It returns at each stop to say he is waiting */
const say = document.getElementById('say'), skullBox = new T.Box3(), spot = new T.Vector3(); let headAt = null, waiting = false, tourStop = 1;
const sayText = say.querySelector('span'), sayGo = say.querySelector('b'); let said = '';
const speak = (text, go, href, wait, story) => {
  const key = text + go + wait; if (key === said) return; said = key;
  sayText.textContent = text; sayGo.textContent = go; say.setAttribute('href', href); say.classList.toggle('wait', wait); say.classList.toggle('story', !!story);
};
const speakAt = (i, wait) => {
  const next = steps[i + 1], d = steps[i].dataset, story = !small ? d.story : stage.clientHeight < 640 && d.tiny || d.short;
  speak(story || (small ? 'Take your time' : 'Take your time, I’ll wait while you read.'), !next ? 'More projects' : next.id === 'ordinny' ? 'See my projects' : 'Next stop', next ? '#' + next.id : '#projects', wait, story);
};
const talk = () => {
  const start = scrollY < 40 && x < GAP * .1, tell = !start && gag > 0, show = start || waiting || tell; say.classList.toggle('off', !show); if (!show) return;
  if (waiting) speakAt(tourStop, true); else if (tell) speakAt(gag, false); else speak('Hi! Let me walk you through my career.', 'Let’s go', '#career', false);
  if (!headAt) { skullBox.setFromObject(skull); headAt = { y: (skullBox.min.y + skullBox.max.y) / 2, top: skullBox.max.y, r: (skullBox.max.x - skullBox.min.x) / 2 }; }
  const w = stage.clientWidth, h = stage.clientHeight, sw = say.offsetWidth, sh = say.offsetHeight, edge = w - sw - 10;
  const at2d = (wx, wy) => { spot.set(wx, wy, 0).project(cam); return [(spot.x + 1) / 2 * w, (1 - spot.y) / 2 * h]; };
  let [left, top] = at2d(x + headAt.r, headAt.y); left += 16; top -= sh / 2;
  const above = left > edge + 14; say.classList.toggle('above', above);
  if (above) { [left, top] = at2d(x, headAt.top + (gag === 2 || gag === 4 ? .7 : 0)); left -= sw / 2; if (!small && show && !start) left = Math.max(left, w * .464 + 12); /* clear of the card, badges and antenna */ top = Math.max(8, top - sh - 16); }
  if (small && (waiting || tell)) top = Math.max(94, top); /* clear of the timeline panel */
  say.style.left = Math.min(left, edge) + 'px'; say.style.top = top + 'px';
};
say.hidden = false;

/* Animation */
let x = 0, ph = 0, yaw = 0, act = '', at = 0, t = 1, last = 0, on = true, raf = 0, idle = 0, view = 0, px = 0, py = 0, first = true;
const J = {}, WAVE = 2.4;
const wave = () => { act = still ? '' : 'wave'; at = 0; kick(); };
const pose = dt => {
  const q = { hL: 0, hR: 0, kL: 0, kR: 0, sL: 0, sR: 0, zL: .17, zR: -.17, eL: -.22, eR: -.22, wR: 0, wL: 0, y: 0, tilt: 0, sway: 0, nod: 0, roll: 0, hy: px * .5, hx: py * .22 };
  let mood = null; const v = Math.min(1, Math.abs(q.v = speed) / 2.2);
  if (v > .04) {
    const s = Math.sin(ph), c = Math.cos(ph);
    Object.assign(q, { hL: -s * .62 * v, hR: s * .62 * v, kL: Math.max(0, c) * .95 * v, kR: Math.max(0, -c) * .95 * v, sL: s * .6 * v, sR: -s * .6 * v, eL: -.22 - .5 * v, eR: -.22 - .5 * v, y: (Math.abs(c) - .6) * .05 * v, tilt: .07 * v, nod: Math.cos(ph * 2) * .05 * v, roll: s * .05 * v, hy: 0, hx: 0 });
  } else {
    q.y = Math.sin(t * 2) * .006; if (!still) { q.nod = Math.sin(t * 1.3) * .025; q.roll = Math.sin(t * .8) * .045; }
    Object.assign(q, { sL: 0.191, zL: 0.464, eL: -0.99, wL: -0.999, sR: 0.191, zR: -0.464, eR: -0.99, wR: 0.999 });
    if (gag && !act) mood = gags[gag].act(q, gt);
    if (act === 'wave') { q.sR = 0; q.zR = -2.35; q.eR = 0; q.wR = -.25 + Math.sin(at * 11) * .42; q.sway = .05; q.roll = .1 + Math.sin(at * 5.5) * .05; q.nod = Math.max(0, Math.sin(at * 5.5)) * .08; q.y = Math.abs(Math.sin(at * 5.5)) * .025; }
  }
  const k = first || still ? 1 : 1 - Math.exp(-dt * 16); for (const n in q) J[n] = (J[n] ?? q[n]) + (q[n] - (J[n] ?? q[n])) * k;
  hL.rotation.x = J.hL; hR.rotation.x = J.hR; kL.rotation.x = J.kL; kR.rotation.x = J.kR;
  sL.rotation.set(J.sL, 0, J.zL); sR.rotation.set(J.sR, 0, J.zR); eL.rotation.set(J.eL, 0, J.wL); eR.rotation.set(J.eR, 0, J.wR);
  hips.position.y = HIP + J.y; chest.rotation.set(J.tilt, 0, J.sway); head.rotation.set(J.hx * .6, gaze - yaw, -J.sway * .6); skull.rotation.set(J.nod, 0, J.roll);
  const b = t % 3.7, look = mood ? mood.gx : v > .04 ? Math.sign(speed) * 7 : Math.max(-9, Math.min(9, px * 12));
  smile += ((mood ? mood.grin : act === 'wave' ? .55 + .45 * Math.sin(at * 9) : v > .04 ? .25 : .1) - smile) * k; eyeX += (look - eyeX) * k; eyeY += ((mood ? mood.gy : Math.max(-5, Math.min(5, py * 6))) - eyeY) * k;
  express(!still && b < .2 ? Math.sin(b / .2 * Math.PI) : 0, still ? .1 : smile, eyeX, eyeY);
};
let speed = 0, gaze = 0, smile = 0, eyeX = 0, eyeY = 0;
const frame = now => {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!still) t += dt;
  const g = goal(), old = x; x = first || still ? g : x + Math.max(-14 * dt, Math.min(14 * dt, (g - x) * (1 - Math.exp(-dt * 5))));
  if (Math.abs(g - x) > GAP * 1.6) x = g - Math.sign(g - x) * GAP * 1.6;
  speed += ((still || first ? 0 : (x - old) / dt) - speed) * .3; ph += (x - old) * 2.7;
  const moving = Math.abs(speed) > .25; if (moving) { act = ''; idle = 0; } else idle += dt;
  if (act && (at += dt) > WAVE) { act = ''; idle = 0; }
  if (!act && !gag && idle > 9 && !still) wave();
  const near = Math.round(x / GAP), stand = !moving && gags[near] && Math.abs(x / GAP - near) < .04 ? near : 0;
  if (stand !== gag) { gag = stand; gt = 0; } gt = still ? 5.6 : gt + dt;
  const face = moving ? Math.sign(speed) * 1.35 : small ? 0 : -.3; yaw += (face - yaw) * (still ? 1 : 1 - Math.exp(-dt * 8));
  /* The face stays towards the visitor, so the drawn face is never seen edge-on */
  gaze += ((moving ? Math.sign(speed) * .24 : Math.max(-.24, Math.min(.24, px * .3))) - gaze) * (still ? 1 : 1 - Math.exp(-dt * 6));
  me.position.x = x; me.rotation.y = yaw; pose(dt); track();
  const wide = smooth(.15, .85, x / GAP); view = wide; campus.visible = !small; const D = small ? 10.8 + wide * 1.2 : 7 + wide * 3.6;
  const ty = small ? (2.3 - wide * 2.35) + (stage.clientHeight < 640 ? .3 * (1 - wide) : 0) : 1.35 + wide * .35;
  cam.position.set(x + (small ? .5 : .2) * wide, ty + .75 + wide * .5, D); cam.lookAt(x + .5 * wide, ty, 0);
  sun.position.set(x - 6, 9, 8); sun.target.position.set(x, 0, -2);
  for (const f of ticks) f(t);
  for (const o of props) { o.s += ((o.stop === gag ? 1 : 0) - o.s) * (still ? 1 : 1 - Math.exp(-dt * 9)); const m = (small || flip) && o.phone; if (o.phone) o.g.position.x = m ? flip ? 2 * o.stop * GAP - m[0] : m[0] : o.x; o.g.scale.setScalar(Math.max(.001, o.s * (m ? m[1] : 1))); o.g.visible = o.s > .02; }
  if (gag) gags[gag].play(gt);
  gl.render(scene, cam); talk(); first = false; if (on && !still) kick();
};
function kick() { if (!raf && on) raf = requestAnimationFrame(frame); }

/* Guided walk: scrolls through every stop, pausing to read. Any input from the visitor hands control back. */
let tour = 0, skip = false;
const stopTour = () => { cancelAnimationFrame(tour); tour = 0; waiting = false; };
const stopAt = i => mids[i] - 56 - stage.clientHeight / 2;
const TRAVEL = 2600, readTime = steps.map(s => 1500 + (s.textContent.trim() + ' ' + (s.dataset.story || '')).trim().split(/\s+/).length * 230);
const startTour = e => {
  if (still) return;
  e.preventDefault(); stopTour(); skip = false;
  let i = 1, from = scrollY, t0 = performance.now();
  const go = now => {
    const gone = now - t0, last = i === steps.length - 1; scrollTo({ top: mix(from, stopAt(i), smooth(0, 1, gone / TRAVEL)), behavior: 'instant' });
    if (gone > TRAVEL) {
      waiting = true; tourStop = i;
      say.style.setProperty('--t', Math.min(1, (gone - TRAVEL) / readTime[i]));
      if (skip || gone > TRAVEL + readTime[i]) { if (last) return stopTour(); waiting = skip = false; from = stopAt(i++); t0 = now; }
    }
    tour = requestAnimationFrame(go);
  };
  tour = requestAnimationFrame(go);
};
document.getElementById('walk-me').addEventListener('click', startTour);
say.addEventListener('click', e => {
  if (!waiting && !gag) return startTour(e);
  if (say.getAttribute('href') === '#projects') return stopTour();
  e.preventDefault(); if (waiting) skip = true; else scrollTo({ top: stopAt(gag + 1), behavior: still ? 'instant' : 'smooth' });
});
for (const n of ['wheel', 'touchmove']) addEventListener(n, stopTour, { passive: true });
for (const n of ['touchstart', 'pointerdown', 'keydown']) addEventListener(n, e => { if (n === 'keydown' ? e.key === 'Tab' || (e.key === 'Enter' && say.contains(e.target)) : say.contains(e.target)) return; stopTour(); }, { passive: true });
const ray = new T.Raycaster();
gl.domElement.addEventListener('click', e => { const r = gl.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (ray.intersectObject(me, true).length) { if (still || scrollY >= 40) wave(); else startTour(e); } });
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
