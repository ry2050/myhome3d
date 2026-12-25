// 「跟著走」的人物：身體是連續曲面，用骨架帶動，走路時髖、膝、踝、肘都會彎。尺寸單位是公尺，含頭髮高 1.75。
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const rand = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// 兩個人物的差別：臉型、髮型、身形和配色。身高另外在介面調整
const LOOK = {
  m: { skin: '#d9a486', top: '#1b6b63', pants: '#3b424c', hair: '#33231b', lip: '#b4605a', jaw: 0.3, chin: 0, nose: 1, lips: 1, lid: 1.1, lash: 0.0009, brow: 1, arm: 1, armIn: 0, neck: 1, calf: 1, shoe: 1,
    body: [[0.905, 0.15, 0.105], [0.915, 0.164, 0.117], [0.94, 0.163, 0.116], [1, 0.156, 0.109, 0, -0.002], [1.08, 0.15, 0.104, 0, 0.002], [1.17, 0.158, 0.111, 0, 0.004], [1.26, 0.171, 0.118, 0, 0.002], [1.33, 0.179, 0.114, 0, -0.003], [1.375, 0.176, 0.101, 0, -0.008], [1.405, 0.156, 0.088, 0, -0.012], [1.43, 0.118, 0.075, 0, -0.014], [1.452, 0.084, 0.068, 0, -0.013], [1.468, 0.066, 0.062, 0, -0.012]] },
  f: { skin: '#e3b298', top: '#c4826b', pants: '#5b7087', hair: '#4a2f22', lip: '#bb4f52', jaw: 0.37, chin: -0.004, nose: 0.78, lips: 1.25, lid: 1.0, lash: 0.0014, brow: 0.7, arm: 0.86, armIn: 0.021, neck: 0.86, calf: 0.93, shoe: 0.9,
    body: [[0.905, 0.152, 0.108], [0.915, 0.166, 0.12], [0.94, 0.166, 0.12], [1, 0.154, 0.109, 0, -0.002], [1.08, 0.134, 0.094, 0, 0.002], [1.17, 0.138, 0.1, 0, 0.006], [1.25, 0.15, 0.119, 0, 0.011], [1.32, 0.156, 0.111, 0, 0.004], [1.37, 0.155, 0.095, 0, -0.007], [1.402, 0.138, 0.084, 0, -0.011], [1.428, 0.106, 0.073, 0, -0.013], [1.452, 0.075, 0.065, 0, -0.013], [1.468, 0.06, 0.059, 0, -0.012]] },
};
let look = LOOK.m; // 正在做的人物

/* ── 骨架：[名稱, 上一節, x, y, z]，右邊是 +x ── */
const JOINTS = [['hips', null, 0, 0.95, 0], ['spine', 'hips', 0, 1.08, 0], ['head', 'spine', 0, 1.5, -0.008], ['tail', 'head', 0, 1.672, -0.105]];
for (const [n, s] of [['L', -1], ['R', 1]]) JOINTS.push(['arm' + n, 'spine', s * 0.17, 1.4, 0], ['fore' + n, 'arm' + n, s * 0.208, 1.135, 0], ['thigh' + n, 'hips', s * 0.09, 0.9, 0], ['shin' + n, 'thigh' + n, s * 0.095, 0.475, 0], ['foot' + n, 'shin' + n, s * 0.097, 0.085, 0]);
const ID = Object.fromEntries(JOINTS.map((j, i) => [j[0], i]));

// 把一圈圈的橢圓連成曲面。rings：[位置, 半寬, 半深, 中心 x, 中心 z]，由小到大；中間用平滑曲線補足
function loft(rings, { n = 40, steps = 40, power = 2, push, along = 'y' } = {}) {
  const pos = [], uv = [], idx = [], last = rings.length - 1;
  const at = (t) => { const f = clamp(t, 0, 1) * last, i = Math.min(last - 1, Math.floor(f)), u = f - i, P = [rings[Math.max(0, i - 1)], rings[i], rings[i + 1], rings[Math.min(last, i + 2)]]; return [0, 1, 2, 3, 4].map((k) => { const [a, b, c, d] = P.map((r) => r[k] || 0); const m0 = (c - a) / 2, m1 = (d - b) / 2, v = (2 * u ** 3 - 3 * u * u + 1) * b + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * c + (u ** 3 - u * u) * m1; return k === 1 || k === 2 ? Math.max(0.0005, v) : v; }); };
  for (let i = 0; i <= steps; i++) {
    const [y, rx, rz, cx, cz] = at(i / steps);
    for (let j = 0; j <= n; j++) {
      const a = j / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), q = (Math.abs(s) ** power + Math.abs(c) ** power) ** (-1 / power), e = push ? push(y, a) : 0;
      const u = cx + s * q * (rx + e), v = cz + c * q * (rz + e); pos.push(...(along === 'y' ? [u, y, v] : [u, v, y])); uv.push(a * (rx + rz) / 2, y);
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; idx.push(...(along === 'y' ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, v3 = new THREE.Vector3(); // 接縫兩側的法線取平均，才看不出接縫
  for (let i = 0; i <= steps; i++) { const a = i * (n + 1), b = a + n; v3.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v3.x, v3.y, v3.z); N.setXYZ(b, v3.x, v3.y, v3.z); }
  return g;
}

/* ── 頭：從球面推出顱骨、下巴和五官 ── */
const HEAD = new THREE.Vector3(0, 1.612, 0.006);
function skull(d) { // d 是單位方向，回傳相對於頭部中心的位置
  const low = ease(0.05, -1, d.y), back = ease(0.2, -0.7, d.z);
  return new THREE.Vector3(d.x * 0.0755 * (1 - look.jaw * low * low) * (1 + 0.04 * back), d.y * (0.112 + look.chin * low), d.z * 0.095 * (1 - (d.z < 0 ? 0.42 : 0.1) * low) + 0.012 * low * (d.z > 0 ? 1 : 0));
}
const FACE = [ // x、y、寬、高、凸出（公釐）；x 不為 0 的左右各一
  [0.031, 0.004, 14, 8.5, -9], [0.027, 0.021, 17, 6, 3], [0, 0.002, 6, 15, 8], [0, -0.028, 8, 9, 17], [0.0105, -0.033, 5, 4.5, 6], [0.044, -0.022, 17, 17, 3.5],
  [0, -0.0535, 15, 3.4, 4.5], [0, -0.0645, 13, 4, 5], [0, -0.0588, 19, 1.5, -3.2], [0, -0.076, 14, 5, -2.5], [0, -0.095, 16, 10, 6],
];
function headGeo(skin, lip) {
  const W = 132, H = 120, pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= H; i++) for (let j = 0; j <= W; j++) {
    const t = j / W * 2 - 1, a = Math.PI * (0.42 * t + 0.58 * t ** 3), p = i / H * Math.PI; // 臉部的格線比較密
    const d = new THREE.Vector3(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a)), v = skull(d), front = ease(0.15, 0.55, d.z); let z = 0;
    for (const [x, y, sx, sy, mm] of FACE) for (const s of x ? [-1, 1] : [1]) z += (y < -0.02 && y > -0.04 && x < 0.02 ? look.nose : y < -0.05 && y > -0.07 ? look.lips : 1) * bell(v.x - s * x, sx / 1000) * bell(v.y - y - (y < -0.05 && y > -0.07 ? 6 * v.x * v.x : 0), sy / 1000) * mm / 1000;
    const m = front * ease(0.0265, 0.02, Math.abs(v.x)) * ease(0.0095, 0.0055, Math.abs(v.y + 0.0592 - 6 * v.x * v.x) + Math.abs(v.x) * 0.17), blush = 0.16 * front * (bell(Math.abs(v.x) - 0.044, 0.014) * bell(v.y + 0.026, 0.014) + 0.8 * bell(v.x, 0.012) * bell(v.y + 0.032, 0.01));
    c.copy(skin).lerp(lip, clamp(m * 0.75 + blush, 0, 1)); if (m > 0.5) c.multiplyScalar(1 - 0.45 * bell(v.y + 0.0588 - 6 * v.x * v.x, 0.0011)); col.push(c.r, c.g, c.b);
    v.z += z * front; pos.push(v.x + HEAD.x, v.y + HEAD.y, v.z + HEAD.z);
  }
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + 1, e = a + W + 1; idx.push(a, e, b, b, e, e + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ── 頭髮：貼著頭皮的底層，加上從髮旋往外梳的髮束 ── */
const CROWN = new THREE.Vector3(0.12, 0.86, -0.5).normalize();
const hairline = (d) => { const a = Math.abs(Math.atan2(d.x, d.z)); return a < 0.75 ? 0.6 - 0.12 * ease(0.3, 0.75, a) : a < 1.35 ? 0.48 - 0.38 * ease(0.75, 1.3, a) : 0.1 - 0.72 * ease(1.45, 2.3, a); }; // 各方向的髮際高度
const thick = (d) => 0.006 + 0.012 * ease(0.1, 0.8, d.y) + 0.004 * ease(0, -0.8, d.z) * ease(-0.15, 0.4, d.y);
function hairGeo(color, tied) {
  const pole = tied ? new THREE.Vector3(0, 0.42, -0.9).normalize() : CROWN;
  const pos = [], col = [], idx = [], c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), side = up.clone().cross(pole).normalize(), fwd = pole.clone().cross(side), W = 120, H = 70, d = new THREE.Vector3();
  const shade = (k) => { c.copy(color).multiplyScalar(k); col.push(c.r, c.g, c.b); };
  for (let i = 0; i <= H; i++) for (let j = 0; j <= W; j++) { // 以髮旋為中心的球面，溝紋順著梳理方向
    const a = j / W * Math.PI * 2, p = i / H * Math.PI; d.copy(pole).multiplyScalar(Math.cos(p)).addScaledVector(side, Math.sin(p) * Math.sin(a)).addScaledVector(fwd, Math.sin(p) * Math.cos(a));
    const on = ease(-0.05, 0.1, d.y - hairline(d)), g = Math.sin(a * 30 + Math.sin(p * 5) * 1.6) * 0.5 + Math.sin(a * 47 + 2) * 0.5, v = skull(d).addScaledVector(d, -0.006 + on * (thick(d) * (tied ? 0.75 : 1) + 0.005 + g * 0.0009 * ease(0, 0.3, p))); pos.push(v.x + HEAD.x, v.y + HEAD.y, v.z + HEAD.z); shade(0.8 + 0.2 * g);
  }
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + 1, e = a + W + 1; idx.push(a, b, e, b, e + 1, e); }
  for (let k = 0; k < 1300; k++) {
    const y = 1 - 1.75 * (k + 0.5) / 1300, r = Math.sqrt(1 - y * y), a = k * 2.399963; d.set(Math.sin(a) * r, y, Math.cos(a) * r); const over = d.y - hairline(d); if (over < (tied ? 0.05 : 0.03)) continue;
    const flow = tied ? pole.clone() : d.clone().addScaledVector(pole, -d.dot(pole)); flow.addScaledVector(d, -flow.dot(d)); if (!tied) { if (d.z > 0.1) flow.x += 0.5 * ease(0.1, 0.7, d.z); flow.y -= 0.35; } flow.addScaledVector(d, -flow.dot(d)).normalize(); // 前面往旁邊撥
    const across = d.clone().cross(flow), len = Math.min(tied ? 0.95 * d.angleTo(pole) : 9, (0.34 + 0.26 * rand(k)) * (tied ? 1.7 : d.y > 0.5 ? 1.2 : 0.85)), wide = 0.0026 + 0.0026 * rand(k + 9), lift = (0.001 + 0.004 * rand(k + 5)) * (tied ? 0.4 : 1), tone = 0.8 + 0.4 * rand(k + 3), base = pos.length / 3, S = 6, q = new THREE.Vector3();
    for (let i = 0; i <= S; i++) { const t = i / S, w = wide * Math.sin(Math.PI * (tied ? 0.02 + 0.95 * t : 0.18 + 0.8 * t)) ** 0.8; q.copy(d).addScaledVector(flow, t * len).normalize(); const v = skull(q).addScaledVector(q, thick(d) * (tied ? 0.75 : 1) + 0.0005 + lift * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) - 0.004 * t * t); for (const [x, h] of [[-1, 0], [0, 0.0014], [1, 0]]) { pos.push(v.x + HEAD.x + across.x * w * x + q.x * h, v.y + HEAD.y + across.y * w * x + q.y * h, v.z + HEAD.z + across.z * w * x + q.z * h); shade(tone * (h ? 1.12 : 0.8)); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < 2; j++) { const a0 = base + i * 3 + j; idx.push(a0, a0 + 3, a0 + 1, a0 + 1, a0 + 3, a0 + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 一束頭髮：沿著中心線掃出去，兩端收細
function lock(path, w, n = 90, seed = 0) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))), pos = [], idx = [], col = [], S = 16, c = new THREE.Color(), p = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  for (let k = 0; k < n; k++) {
    const a = k * 2.399963, r0 = Math.sqrt((k + 0.5) / n), len = 0.8 + 0.2 * rand(k + seed), half = w * (0.16 + 0.1 * rand(k + 7)), tone = (0.72 + 0.4 * rand(k + 3)) * (0.7 + 0.3 * r0), base = pos.length / 3;
    for (let i = 0; i <= S; i++) {
      const q = i / S * len, fat = w * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, 0.1 + q * 0.75)) ** 0.8) * (1 - 0.45 * ease(0.75, 1, q)); curve.getPoint(q, p); curve.getTangent(q, t); u.copy(X).addScaledVector(t, -X.dot(t)).normalize(); v.crossVectors(t, u); const g = a + 0.5 * Math.sin(q * 5 + k), ca = Math.cos(g), sa = Math.sin(g), e = half * (1 - 0.8 * ease(0.7, 1, i / S));
      for (const [o, b] of [[-1, 0], [0, 0.3], [1, 0]]) { const x = ca * (fat * r0 + e * b) - sa * e * o, y = sa * (fat * r0 + e * b) + ca * e * o; pos.push(p.x + u.x * x + v.x * y, p.y + u.y * x + v.y * y, p.z + u.z * x + v.z * y); c.set(look.hair).multiplyScalar(tone * (b ? 1.12 : 0.85)); col.push(c.r, c.g, c.b); }
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < 2; j++) { const q = base + i * 3 + j; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function knit() { // 毛衣的針織紋
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#555'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round';
  for (const y of [-16, 0, 16, 32]) { g.beginPath(); g.moveTo(4, y); g.lineTo(16, y + 12); g.lineTo(28, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(110, 110); t.anisotropy = 8; return t;
}

export function makePerson(kind = 'm') {
  look = LOOK[kind]; const { skin, top, pants, hair } = look, girl = kind === 'f';
  const group = new THREE.Group(), joints = JOINTS.map(([n, up, x, y, z]) => [n, up, /^(arm|fore)/.test(n) ? x - Math.sign(x) * look.armIn : x, y, z]), bones = joints.map(([name]) => Object.assign(new THREE.Bone(), { name })), B = (n) => bones[ID[n]];
  joints.forEach(([, up, x, y, z], i) => { if (!up) { group.add(bones[i]); bones[i].position.set(x, y, z); } else { const p = joints[ID[up]]; bones[ID[up]].add(bones[i]); bones[i].position.set(x - p[2], y - p[3], z - p[4]); } });
  group.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones), M = (color, roughness, o) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const skinC = new THREE.Color(skin), m = { skin: M(skin, 0.58), face: M('#fff', 0.55, { vertexColors: true }), hair: M('#fff', 0.5, { vertexColors: true, side: THREE.DoubleSide }), top: M(top, 0.95, { bumpMap: knit(), bumpScale: 1.2, side: THREE.DoubleSide }), pants: M(pants, 0.9), shoe: M('#ece8e1', 0.6), sole: M('#fbfaf7', 0.75), lace: M('#cfc9bf', 0.8), white: M('#f4f1ec', 0.25), iris: M('#6b4128', 0.2), black: M('#0c0908', 0.15), brow: M(hair, 0.9) };
  // weight(x, y, z) 回傳 [骨頭, 骨頭, 第二根的比重]
  const put = (geo, mat, weight) => {
    const P = geo.attributes.position, si = [], sw = []; for (let i = 0; i < P.count; i++) { const [a, b = a, w = 0] = typeof weight === 'string' ? [weight] : weight(P.getX(i), P.getY(i), P.getZ(i)); si.push(ID[a], ID[b], 0, 0); sw.push(1 - w, w, 0, 0); }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const o = new THREE.SkinnedMesh(geo, mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; group.add(o); o.bind(skeleton, new THREE.Matrix4()); return o;
  };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, rot = [0, 0, 0], arc = []) => new THREE.SphereGeometry(r, 24, 18, ...arc).scale(sx, sy, sz).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(x, y, z);

  /* 身體 */
  const body = (x, y) => ['hips', 'spine', ease(0.98, 1.16, y)];
  const wrinkle = (y, a) => 0.0035 * bell(y - 0.965, 0.05) * Math.sin(y * 130 + 2.2 * Math.sin(a * 2)) * (0.6 + 0.4 * Math.cos(a * 3)) + 0.0025 * bell(y - 1.3, 0.07) * Math.sin(a * 6 + y * 45) - 0.004 * bell(Math.sin(a), 0.16) * (Math.cos(a) < 0 ? 1 : 0.3) * ease(1.0, 1.15, y) * ease(1.42, 1.3, y);
  put(loft(look.body, { n: 80, steps: 120, power: 2.25, push: wrinkle }), m.top, body);
  put(loft([[1.452, 0.062, 0.06, 0, -0.011], [1.46, 0.068, 0.066, 0, -0.011], [1.478, 0.065, 0.063, 0, -0.01], [1.487, 0.061, 0.059, 0, -0.01], [1.48, 0.056, 0.054, 0, -0.01]], { n: 120, steps: 14, push: (y, a) => 0.0009 * Math.sin(a * 40) }), m.top, 'spine');
  put(loft([[0.886, 0.163, 0.117], [0.89, 0.169, 0.123], [0.912, 0.17, 0.124], [0.93, 0.169, 0.123], [0.937, 0.162, 0.115]], { n: 160, steps: 14, power: 2.25, push: (y, a) => 0.001 * Math.sin(a * 64) }), m.top, body);
  put(loft([[0.785, 0.01, 0.03, 0, -0.004], [0.8, 0.05, 0.062, 0, -0.005], [0.83, 0.095, 0.082, 0, -0.007], [0.865, 0.138, 0.1, 0, -0.008], [0.9, 0.155, 0.112, 0, -0.008], [0.96, 0.148, 0.102]], { n: 48, steps: 24, power: 2.3 }), m.pants, 'hips');
  put(loft([[1.43, 0.058, 0.058, 0, -0.012], [1.47, 0.053, 0.055, 0, -0.01], [1.51, 0.05, 0.054, 0, -0.006], [1.555, 0.05, 0.056, 0, -0.004]].map(([y, a, b, x, z]) => [y, a * look.neck, b * look.neck, x, z]), { n: 40, steps: 16 }), m.skin, (x, y) => ['spine', 'head', ease(1.47, 1.54, y)]);
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const arm = (x, y) => (y > 1.25 ? ['spine', 'arm' + n, 0.55 + 0.45 * ease(1.44, 1.36, y)] : ['arm' + n, 'fore' + n, ease(1.185, 1.09, y)]);
    put(loft([[0.898, 0.029, 0.03, 0.236, 0.016], [0.893, 0.034, 0.036, 0.236, 0.016], [0.92, 0.035, 0.037, 0.234, 0.014], [0.935, 0.036, 0.038, 0.232, 0.012], [1, 0.0395, 0.043, 0.225, 0.007], [1.08, 0.044, 0.047, 0.216, 0.002], [1.135, 0.044, 0.047, 0.209, -0.002], [1.22, 0.048, 0.052, 0.199, -0.003], [1.3, 0.051, 0.057, 0.187, -0.004], [1.355, 0.049, 0.058, 0.174, -0.005], [1.392, 0.041, 0.051, 0.158, -0.008], [1.415, 0.027, 0.036, 0.139, -0.011], [1.424, 0.004, 0.006, 0.125, -0.012]].map(([y, a, b, x, z]) => [y, a * look.arm, b * look.arm, (x - look.armIn) * s, z]), { n: 44, steps: 110, push: (y, a) => 0.0021 * bell(y - 1.13, 0.05) * Math.sin(y * 150 + 1.5 * Math.cos(a)) + 0.0015 * bell(y - 0.96, 0.03) * Math.sin(y * 210 + Math.sin(a) * 2) + 0.002 * bell(y - 1.33, 0.05) * Math.sin(y * 95 + a * 2) }), m.top, arm);
    // 手
    const hand = (g) => put(g.translate(-s * 0.24, -0.9, -0.018).scale(look.arm, girl ? 0.94 : 1, look.arm).translate(s * (0.24 - look.armIn), 0.9, 0.018), m.skin, 'fore' + n);
    hand(loft([[0.795, 0.0105, 0.034, 0.243, 0.022], [0.815, 0.0135, 0.039, 0.243, 0.022], [0.845, 0.0155, 0.037, 0.241, 0.021], [0.872, 0.0165, 0.028, 0.239, 0.018], [0.905, 0.019, 0.025, 0.236, 0.016]].map(([y, a, b, x, z]) => [y, a, b, x * s, z]), { n: 28, steps: 20, power: 2.4 }));
    [[-0.0045, 0.05], [0.0125, 0.062], [0.03, 0.066], [0.0465, 0.058]].forEach(([z, l]) => { for (const [k, y] of [[0, 0], [1, 1]]) hand(new THREE.CapsuleGeometry(0.0082 - k * 0.0008, l * 0.5, 6, 12).rotateZ(s * (-0.08 - k * 0.3)).rotateX(0.02).translate(s * (0.2425 - k * 0.0065), 0.792 - l * (0.24 + y * 0.52), z)); });
    hand(new THREE.CapsuleGeometry(0.0095, 0.045, 6, 12).rotateX(-0.42).rotateZ(s * -0.12).translate(s * 0.236, 0.822, 0.063));
    // 褲管
    const leg = (x, y) => (y > 0.7 ? ['hips', 'thigh' + n, ease(0.96, 0.82, y)] : ['thigh' + n, 'shin' + n, ease(0.53, 0.42, y)]);
    put(loft([[0.082, 0.038, 0.042, 0.097, -0.004], [0.072, 0.044, 0.05, 0.097, -0.003], [0.1, 0.0445, 0.05, 0.097, -0.004], [0.16, 0.0435, 0.048, 0.097, -0.007], [0.26, 0.047, 0.053, 0.097, -0.011], [0.36, 0.053, 0.06, 0.096, -0.012], [0.44, 0.0525, 0.058, 0.095, -0.004], [0.49, 0.054, 0.06, 0.095, 0], [0.58, 0.061, 0.067, 0.094, 0], [0.7, 0.07, 0.079, 0.09, -0.001], [0.8, 0.077, 0.09, 0.085, -0.004], [0.88, 0.079, 0.1, 0.08, -0.007], [0.94, 0.07, 0.094, 0.077, -0.006]].map(([y, a, b, x, z]) => { const k = 1 + (look.calf - 1) * ease(0.75, 0.5, y); return [y, a * k, b * k, x * s, z]; }), { n: 52, steps: 140, push: (y, a) => 0.0035 * bell(y - 0.12, 0.04) * Math.sin(y * 170 + Math.sin(a + s) * 2) + 0.0018 * bell(y - 0.46, 0.05) * Math.sin(y * 120 + 1.8 * Math.cos(a)) + 0.0025 * bell(y - 0.8, 0.06) * Math.sin(y * 75 + a * 2 * s) + 0.0012 * bell(Math.abs(Math.sin(a)) - 1, 0.012) }), m.pants, leg);
    // 鞋
    const X = s * 0.099, shoe = (g, k) => put(g.translate(-X, 0, 0).scale(look.shoe, 1, look.shoe).translate(X, 0, 0), k, 'foot' + n), out = [[-0.0785, 0], [-0.077, 0.014], [-0.072, 0.029], [-0.045, 0.037], [0.01, 0.0375], [0.07, 0.043], [0.12, 0.0455], [0.155, 0.04], [0.177, 0.027], [0.184, 0.01], [0.185, 0]];
    const tall = [0, 0.024, 0.037, 0.045, 0.044, 0.034, 0.025, 0.02, 0.015, 0.006, 0];
    shoe(loft(out.map(([z, w], i) => [z, w, tall[i], X + s * ease(0, 0.18, z) * 0.006, Math.max(0.03, 0.018 + tall[i] * 0.8)]), { n: 40, steps: 48, along: 'z', power: 2.3 }), m.shoe);
    shoe(loft(out.map(([z, w]) => [z * 1.03, w && w + 0.004, w && 0.013, X + s * ease(0, 0.18, z) * 0.006, 0.013]), { n: 40, steps: 40, along: 'z', power: 5 }), m.sole);
    for (let i = 0; i < 4; i++) shoe(new THREE.CapsuleGeometry(0.0028, 0.03, 4, 8).rotateZ(Math.PI / 2 + (i % 2 ? 0.16 : -0.16)).translate(X, 0.089 - i * 0.0075 - 0.0008 * i * i, 0.034 + i * 0.016), m.lace);
  }

  /* 頭 */
  const head = (g, k) => { const o = put(g, k, 'head'); if (k === m.iris || k === m.black || k === m.white) o.castShadow = o.receiveShadow = false; }; // 眼睛不吃眼皮的影子，才看得到瞳孔
  head(headGeo(skinC, new THREE.Color(look.lip)), m.face); head(hairGeo(new THREE.Color(hair), girl), m.hair);
  for (const s of [-1, 1]) {
    const x = s * 0.031, y = HEAD.y + 0.004, z = HEAD.z + 0.0665, r = 0.0125, aim = [Math.PI / 2, 0, 0];
    head(ball(r, x, y, z), m.white); head(ball(r * 1.012, x, y, z, 1, 1, 1, aim, [0, 7, 0, 0.45]), m.iris); head(ball(r * 1.022, x, y, z, 1, 1, 1, aim, [0, 7, 0, 0.14]), m.black);
    head(ball(r * 1.09, x, y, z, 1.06, 1, 1, [0.12, 0, s * -0.06], [0, 7, 0, look.lid]), m.skin); head(ball(r * 1.07, x, y, z, 1.06, 1, 1, [Math.PI - 0.1, 0, 0], [0, 7, 0, 1.14]), m.skin);
    head(new THREE.TorusGeometry(r * 1.04, look.lash, 6, 24, Math.PI).rotateX(Math.PI / 2 - 0.3).scale(1.06, 1, 1).translate(x, y + 0.0032, z + 0.0012), m.black);
    head(loft([[-0.019, 0.001, 0.0016, 0, -0.0028], [-0.01, 0.0017, 0.0031, 0, -0.0008], [0.004, 0.0017, 0.0027, 0, 0.0024], [0.0205, 0.0006, 0.0007, 0, 0.0005]], { n: 10, steps: 12, along: 'z' }).scale(1, look.brow, 0.95).rotateY(Math.PI / 2 * s).rotateY(s * 0.3).translate(x + s * 0.001, y + 0.0205, HEAD.z + 0.0835), m.brow);
    head(ball(0.026, s * 0.0765, HEAD.y - 0.008, HEAD.z - 0.01, 0.26, 1.12, 0.66, [-0.14, s * 0.32, 0]), m.skin); head(new THREE.TorusGeometry(0.0205, 0.0034, 8, 28, 4.7).rotateZ(-0.9).rotateY(Math.PI / 2).scale(1, 1.22, 0.74).rotateX(-0.14).rotateY(s * 0.32).translate(s * 0.0815, HEAD.y - 0.006, HEAD.z - 0.013), m.skin);
  }

  if (girl) {
    const y = HEAD.y, z = HEAD.z; put(lock([[0, y + 0.05, z - 0.1], [0, y + 0.058, z - 0.135], [0, y + 0.01, z - 0.168], [0, y - 0.09, z - 0.163], [0, y - 0.2, z - 0.148], [0.004, y - 0.285, z - 0.15]], 0.036, 150), m.hair, 'tail'); // 馬尾
    put(new THREE.TorusGeometry(0.0165, 0.0075, 10, 24).rotateX(0.35).translate(0, y + 0.056, z - 0.118), M('#8c4a3e', 0.8), 'head');
    for (const s of [-1, 1]) head(lock([[s * 0.034, y + 0.07, z + 0.058], [s * 0.054, y + 0.058, z + 0.066], [s * 0.071, y + 0.02, z + 0.05], [s * 0.076, y - 0.03, z + 0.036], [s * 0.07, y - 0.075, z + 0.036]], 0.0055, 22, 40), m.hair); // 臉側的髮絲
  }

  /* 走路：phase 每 2π 走兩步，amp 0 是站著、1 是正常走。髖部高度跟著著地的腳算，腳才不會浮起或踩進地板 */
  function pose(phase, amp) {
    let low = 0;
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const p = phase + (s > 0 ? Math.PI : 0), hip = -(0.38 * Math.sin(p) + 0.05) * amp, knee = 0.03 + (0.09 + 0.92 * Math.max(0, Math.cos(p + 0.4)) ** 1.7) * amp, foot = (0.06 - 0.32 * Math.sin(p)) * amp;
      B('thigh' + n).rotation.x = hip - 0.015; B('shin' + n).rotation.x = knee; B('foot' + n).rotation.x = foot - (hip - 0.015 + knee);
      const a = hip - 0.015, b = a + knee, y = -0.425 * Math.cos(a) - 0.39 * Math.cos(b) - 0.085 * Math.cos(foot); low = Math.min(low, y + 0.075 * Math.sin(foot), y - 0.14 * Math.sin(foot));
      const w = Math.sin(p) * amp; B('arm' + n).rotation.set(0.36 * w + 0.03, 0, s * -0.045); B('fore' + n).rotation.x = -(0.16 + 0.16 * amp + 0.14 * Math.max(0, -w));
    }
    const t = Math.sin(phase) * amp, h = B('hips'); h.position.y = 0.95 - (0.9 + low); h.rotation.set(0, 0.07 * t, 0.02 * Math.cos(phase) * amp); B('spine').rotation.set(0.035 * amp, -0.15 * t, -0.025 * Math.cos(phase) * amp); B('head').rotation.set(-0.03 * amp, 0.075 * t, 0); B('tail').rotation.set(0.05 * amp * (1 + Math.cos(phase * 2)), 0, -0.2 * Math.sin(phase - 0.6) * amp);
    group.updateMatrixWorld(true); skeleton.update(); // 不靠 three.js 自動更新，它會慢一格，調完身高人會停在舊的大小
  }
  pose(0, 0); return { group, pose, limbs: [[B('thighL'), 1], [B('thighR'), -1], [B('armL'), -1], [B('armR'), 1]] };
}
