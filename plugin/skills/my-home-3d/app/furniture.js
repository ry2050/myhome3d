// 家具的 3D 造型。每件家具都用程式畫出來，尺寸（公尺）可以改成實際家具的尺寸。
// 造型的正面朝 +z，底部在 y = 0，中心在原點。
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { CATALOG } from './catalog.js';

export const ARTS = { sun: '日出', arches: '拱形', hills: '山丘', leaf: '葉影', bloom: '花', lines: '線條', mono: '留白' };

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const shade = (hex, k) => {
  const c = new THREE.Color(hex), t = new THREE.Color(k > 0 ? '#ffffff' : '#000000');
  return '#' + c.lerp(t, Math.abs(k)).getHexString();
};

/* ── 地板材質，一張貼圖對應 2.4 公尺見方 ───────── */
const FLOORS = {
  oak: ['淺橡木', '#c8a57a', 'plank'], pale: ['白橡木', '#dccdb4', 'plank'], walnut: ['胡桃木', '#7d5238', 'plank'],
  grey: ['灰橡木', '#a79d90', 'plank'], herring: ['人字拼', '#b5804e', 'herring'], stone: ['灰石磚', '#c9c7c2', 'tile'], terrazzo: ['水磨石', '#e4dfd6', 'terrazzo'],
};
export const FLOOR_NAMES = Object.fromEntries(Object.entries(FLOORS).map(([k, v]) => [k, v[0]]));
export const FLOOR_COLORS = Object.fromEntries(Object.entries(FLOORS).map(([k, v]) => [k, v[1]]));
const floorCache = {};
export function floorTexture(kind, color) {
  const key = kind + (color || '');
  if (floorCache[key]) return floorCache[key];
  seed = 7;
  const [, base, pattern] = FLOORS[kind] || ['', color || '#d9d6cf', kind === 'deck' ? 'deck' : 'tile'];
  const t = canvas(1024, 1024, (g, S) => {
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    const plank = (x, y, w, h, horiz) => {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = shade(base, (rnd() - 0.5) * 0.16); g.fillRect(x, y, w, h);
      g.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = `rgba(60,35,15,${0.03 + rnd() * 0.07})`;
        const p = rnd(), a = (rnd() - 0.5) * 10;
        g.beginPath();
        if (horiz) { g.moveTo(x, y + p * h); g.bezierCurveTo(x + w / 3, y + p * h + a, x + w / 1.5, y + p * h - a, x + w, y + p * h); }
        else { g.moveTo(x + p * w, y); g.bezierCurveTo(x + p * w + a, y + h / 3, x + p * w - a, y + h / 1.5, x + p * w, y + h); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(40,22,10,.32)'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h);
      g.restore();
    };
    if (pattern === 'plank') {
      const n = 16, h = S / n;
      for (let i = 0; i < n; i++) {
        const cut = Math.floor(rnd() * S);
        plank(cut - S, i * h, S * 0.55, h, true); plank(cut - S * 0.45, i * h, S * 0.45, h, true);
        plank(cut, i * h, S * 0.55, h, true); plank(cut + S * 0.55, i * h, S * 0.45, h, true);
      }
    } else if (pattern === 'herring') {
      const u = S / 16;
      for (let r = -4; r < 20; r++) for (let c = -2; c < 4; c++) {
        const x = c * 8 * u + (r % 8) * u, y = r * u;
        plank(x, y, 4 * u, u, true); plank(x + 4 * u, y, u, 4 * u, false);
      }
    } else if (pattern === 'deck') {
      for (let i = 0; i < 20; i++) plank(0, i * S / 20, S, S / 20, true);
    } else {
      if (pattern === 'terrazzo') for (let i = 0; i < 2600; i++) {
        g.fillStyle = ['#b9a58c', '#8f8a82', '#cf9f7c', '#f6f3ec', '#6f7a78'][i % 5];
        g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 2 + rnd() * 7, 2 + rnd() * 5, rnd() * 3, 0, 7); g.fill();
      } else for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '90,85,78'},.05)`;
        g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 10 + rnd() * 60, 6 + rnd() * 26, rnd() * 3, 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(90,85,78,.4)'; g.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const p = i * S / 4; g.strokeRect(p, -9, S / 4, S + 18); g.strokeRect(-9, p, S + 18, S / 4); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (floorCache[key] = t);
}

/* ── 掛畫 ───────────────────────────────── */
export function drawArt(g, w, h, kind) {
  seed = 11;
  const fill = (c) => { g.fillStyle = c; }, disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  fill('#f1e8d6'); g.fillRect(0, 0, w, h);
  if (kind === 'sun') {
    fill('#e8b98a'); g.fillRect(0, 0, w, h); fill('#d9552f'); disc(w * 0.56, h * 0.46, h * 0.24);
    ['#7c93a0', '#4e6b78', '#28424d'].forEach((c, i) => { fill(c); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.6 + i * 0.13) + Math.sin(x / w * 5 + i * 1.7) * h * 0.045); g.lineTo(w, h); g.fill(); });
  } else if (kind === 'arches') {
    [['#c0622f', 0.3, 0.44], ['#e0a54a', 0.3, 0.32], ['#f1e8d6', 0.3, 0.2], ['#3f6470', 0.72, 0.3], ['#a9bdbb', 0.72, 0.18]].forEach(([c, x, r]) => { fill(c); g.beginPath(); g.arc(w * x, h * 0.62, h * r, Math.PI, 0); g.rect(w * x - h * r, h * 0.62, h * r * 2, h * 0.38); g.fill(); });
  } else if (kind === 'hills') {
    fill('#cfe0e2'); g.fillRect(0, 0, w, h); fill('#fff6df'); disc(w * 0.25, h * 0.3, h * 0.12);
    ['#a5c1a4', '#7da07d', '#54785b'].forEach((c, i) => { fill(c); g.beginPath(); g.ellipse(w * (0.2 + i * 0.33), h * 1.05, w * 0.5, h * (0.5 - i * 0.07), 0, 0, 7); g.fill(); });
  } else if (kind === 'leaf') {
    g.strokeStyle = '#2f5b48'; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(w * 0.5, h * 0.95); g.quadraticCurveTo(w * 0.46, h * 0.5, w * 0.52, h * 0.08); g.stroke();
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, y = h * (0.86 - i * 0.053); fill(i % 3 ? '#3e7560' : '#79a08b'); g.save(); g.translate(w * 0.5, y); g.rotate(s * 0.95); g.beginPath(); g.ellipse(0, -h * 0.13, w * 0.055, h * 0.13, 0, 0, 7); g.fill(); g.restore(); }
  } else if (kind === 'bloom') {
    fill('#20443f'); g.fillRect(0, 0, w, h);
    [[0.35, 0.36, '#e4572e'], [0.68, 0.5, '#f0a93b'], [0.4, 0.74, '#e9a6a0']].forEach(([x, y, c]) => { fill(c); for (let i = 0; i < 9; i++) { const a = i * 0.698; g.beginPath(); g.ellipse(w * x + Math.cos(a) * h * 0.09, h * y + Math.sin(a) * h * 0.09, h * 0.085, h * 0.05, a, 0, 7); g.fill(); } fill('#f6e6b8'); disc(w * x, h * y, h * 0.04); });
  } else if (kind === 'lines') {
    g.strokeStyle = '#2a3a3d'; g.lineWidth = h * 0.008;
    for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = w * 0.1; x <= w * 0.9; x += 6) { const y = h * (0.12 + i * 0.03) - Math.exp(-(((x / w - 0.5) * 5) ** 2)) * h * 0.1 * Math.abs(Math.sin(i * 0.9 + x * 0.03)); x === w * 0.1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  } else {
    fill('#f3f1ec'); g.fillRect(0, 0, w, h); fill('#2b2b2a'); g.beginPath(); g.ellipse(w * 0.45, h * 0.52, w * 0.2, h * 0.26, 0.5, 0, 7); g.fill(); fill('#bdb6aa'); g.fillRect(w * 0.5, h * 0.3, w * 0.24, h * 0.4);
  }
}

/* ── 共用材質 ─────────────────────────────── */
const mats = new Map();
export function mat(color, rough = 0.8, extra) {
  const key = color + rough + (extra ? JSON.stringify(extra) : '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  return mats.get(key);
}
let weave, grain;
function cloth(color) {
  weave ||= canvas(128, 128, (g) => { seed = 3; g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { const v = 226 + rnd() * 29 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, (x / 4 + y / 4) % 2 ? 4 : 3); } });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(3, 3);
  const key = 'cloth' + color;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.95, map: weave }));
  return mats.get(key);
}
function timber(color) {
  grain ||= canvas(256, 256, (g) => { seed = 5; g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(80,45,20,${0.04 + rnd() * 0.12})`; g.lineWidth = 0.6 + rnd() * 1.6; const y = rnd() * 256, a = (rnd() - 0.5) * 14; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(85, y + a, 170, y - a, 256, y); g.stroke(); } });
  const key = 'timber' + color;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, map: grain }));
  return mats.get(key);
}
export const glass = new THREE.MeshPhysicalMaterial({ color: '#dfeeee', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });
export const glow = new THREE.MeshStandardMaterial({ color: '#fff3dc', roughness: 0.9, emissive: '#ffcf8f', emissiveIntensity: 0 });
const white = mat('#fbfbf9', 0.25), screen = mat('#101314', 0.18), water = mat('#b9d3d6', 0.1);

/* ── 造型 ──────────────────────────────── */
class Kit {
  constructor() { this.g = new THREE.Group(); }
  add(geo, m, x, y, z) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = m !== glass; o.receiveShadow = true;
    this.g.add(o);
    return o;
  }
  // 方塊：y 是底面高度
  box(w, h, d, m, x = 0, y = 0, z = 0, r = 0.012) {
    const q = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
    return this.add(q > 0.004 ? new RoundedBoxGeometry(w, h, d, 3, q) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
  }
  cyl(r1, r2, h, m, x = 0, y = 0, z = 0, seg = 28) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y + h / 2, z); }
  ball(r, m, x, y, z, sx = 1, sy = 1, sz = 1) { const o = this.add(new THREE.SphereGeometry(r, 20, 14), m, x, y, z); o.scale.set(sx, sy, sz); return o; }
  legs(w, d, h, m, r = 0.018, inset = 0.06, splay = 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const l = this.cyl(r, r * 0.65, h, m, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 12);
      l.rotation.set(-sz * splay, 0, sx * splay);
    }
  }
}

const cushion = (k, w, h, d, m, x, y, z, rx = 0, ry = 0) => { const c = k.box(w, h, d, m, x, y, z, Math.min(h, d) * 0.45); c.rotation.x = rx; c.rotation.y = ry; return c; };

const BUILD = {
  sofa(k, { w, d, h }, s, c) {
    const f = cloth(c || s.fabric), arm = s.legs ? 0.1 : 0.17, leg = s.legs ? 0.16 : 0.07, n = w > 1.95 ? 3 : 2, iw = w - arm * 2;
    k.legs(w, d, leg, timber(s.legs ? s.wood : s.dark), s.legs ? 0.022 : 0.03, 0.09, s.legs ? 0.12 : 0);
    k.box(w, 0.2, d, s.legs ? timber(s.wood) : f, 0, leg, 0, 0.03);
    k.box(w, h - leg - 0.12, 0.2, f, 0, leg + 0.08, -d / 2 + 0.1, 0.07);
    for (const sx of [-1, 1]) k.box(arm, 0.36, d, f, sx * (w / 2 - arm / 2), leg + 0.06, 0, 0.06);
    for (let i = 0; i < n; i++) {
      const x = -iw / 2 + iw / n * (i + 0.5);
      cushion(k, iw / n - 0.01, 0.17, d - 0.24, f, x, leg + 0.18, 0.1);
      cushion(k, iw / n - 0.02, 0.38, 0.18, f, x, leg + 0.31, -d / 2 + 0.27, -0.16);
    }
    cushion(k, 0.42, 0.42, 0.13, cloth(s.fabric2), -iw / 2 + 0.24, leg + 0.34, -d / 2 + 0.43, -0.3, 0.2);
    cushion(k, 0.4, 0.4, 0.13, cloth(shade(s.rug[1], 0.1)), iw / 2 - 0.23, leg + 0.34, -d / 2 + 0.43, -0.3, -0.25);
  },
  lounge(k, { w, d, h }, s, c) {
    const f = cloth(c || s.fabric2), t = timber(s.wood);
    k.legs(w, d, 0.3, t, 0.018, 0.09, 0.14);
    cushion(k, w - 0.1, 0.16, d - 0.12, f, 0, 0.27, 0.03);
    cushion(k, w - 0.1, h - 0.3, 0.15, f, 0, 0.34, -d / 2 + 0.14, -0.22);
    for (const sx of [-1, 1]) { k.box(0.045, 0.035, d - 0.12, t, sx * (w / 2 - 0.03), 0.55, 0, 0.015); k.box(0.035, 0.28, 0.035, t, sx * (w / 2 - 0.03), 0.28, d / 2 - 0.16); }
  },
  coffee(k, { w, d, h }, s, c, it) {
    const t = timber(c || s.wood);
    if (it.form === 'round' || it.form === 'oval') {
      const top = k.cyl(0.5, 0.48, 0.035, t, 0, h - 0.035, 0, 48); top.scale.set(w, 1, d);
      if (it.form === 'round') { const b = k.cyl(0.26, 0.32, h - 0.035, timber(shade(c || s.wood, -0.18)), 0, 0, 0, 36); b.scale.set(w, 1, d); } else k.legs(w * 0.75, d * 0.8, h - 0.03, t, 0.02, 0.03, 0.16);
    } else { k.box(w, 0.035, d, t, 0, h - 0.035, 0); k.box(w - 0.12, 0.02, d - 0.1, t, 0, 0.12, 0); k.legs(w, d, h - 0.03, mat(s.metal, 0.4), 0.014, 0.045); }
    k.box(0.24, 0.025, 0.17, mat(s.fabric2), w * 0.16, h, 0.04, 0.004).rotation.y = 0.3;
    k.box(0.2, 0.02, 0.15, mat('#f2ead9'), w * 0.16, h + 0.025, 0.04, 0.004).rotation.y = 0.1;
    k.cyl(0.05, 0.035, 0.09, mat(s.accent, 0.4), -w * 0.18, h, -0.03);
  },
  tv(k, { w, d, h }, s, c) {
    const t = timber(c || s.wood), n = Math.max(2, Math.round(w / 0.6));
    k.box(w, h - 0.12, d, t, 0, 0.12, 0); k.legs(w, d, 0.13, mat(s.metal, 0.4), 0.014, 0.08);
    for (let i = 0; i < n; i++) k.box(w / n - 0.015, h - 0.16, 0.018, mat(i % 2 ? s.cabinet : shade(s.wood, 0.06), 0.6), -w / 2 + w / n * (i + 0.5), 0.14, d / 2 + 0.004, 0.005);
    const sw = Math.min(1.35, w * 0.78);
    k.box(sw, sw * 0.57, 0.035, screen, 0, h + 0.08, -0.04, 0.008); k.box(0.3, 0.09, 0.12, mat('#1b1d1e', 0.5), 0, h, -0.04);
    k.cyl(0.05, 0.065, 0.2, mat(s.fabric2, 0.5), -w / 2 + 0.12, h, 0);
  },
  rug(k, { w, d }, s, c) {
    const [a, b, p] = s.rug, key = [a, b, p, c, w > d].join();
    if (!mats.has('rug' + key)) {
      const t = canvas(512, 384, (g, W, H) => {
        seed = 9; g.fillStyle = c || a; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = b;
        if (p === 'border') { g.lineWidth = 7; g.strokeRect(26, 26, W - 52, H - 52); g.lineWidth = 2; g.strokeRect(40, 40, W - 80, H - 80); }
        if (p === 'lines') { g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(0, i * 26 + 6); g.lineTo(W, i * 26 + 6); g.stroke(); } }
        if (p === 'arcs') for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) for (let r = 3; r > 0; r--) { g.fillStyle = r % 2 ? b : a; g.beginPath(); g.arc(x * 128 + 64, y * 128 + 128, r * 20, Math.PI, 0); g.fill(); }
        if (p === 'bloom') { for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, r = 14 + rnd() * 18, col = ['#e9b44c', '#1f6b52', '#f1d9b4', '#d9622b'][i % 4]; for (let q = 0; q < 6; q++) { g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(q * 1.05) * r, y + Math.sin(q * 1.05) * r, r * 0.7, r * 0.4, q * 1.05, 0, 7); g.fill(); } } g.lineWidth = 20; g.strokeStyle = '#6d2219'; g.strokeRect(10, 10, W - 20, H - 20); }
        for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},.06)`; g.fillRect(rnd() * W, rnd() * H, 2, 3); }
      });
      mats.set('rug' + key, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
    }
    k.box(w, 0.014, d, mats.get('rug' + key), 0, 0.002, 0, 0).castShadow = false;
  },
  lamp(k, { w, h }, s) {
    const m = mat(s.metal, 0.35, { metalness: 0.6 });
    k.cyl(w * 0.38, w * 0.4, 0.025, m); k.cyl(0.011, 0.011, h - 0.25, m); k.cyl(w * 0.36, w * 0.5, 0.28, glow, 0, h - 0.29, 0).castShadow = false;
  },
  plant(k, { w, h }, s) {
    const pot = Math.min(0.34, h * 0.28), leafs = [mat('#4b7a4f', 0.7), mat('#5f8f58', 0.7), mat('#376343', 0.7)];
    k.cyl(w * 0.34, w * 0.25, pot, mat(s.accent, 0.7)); k.cyl(w * 0.31, w * 0.31, 0.01, mat('#4a382a'), 0, pot - 0.01, 0);
    seed = Math.round(h * 100) + 3;
    const n = Math.round(12 + h * 14);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, t = i / n, y = pot + (h - pot) * (0.18 + t * 0.72), r = w * (0.42 - 0.2 * t) * (0.75 + rnd() * 0.5), L = Math.min(0.42, h * 0.27) * (1 - t * 0.35);
      const l = k.ball(0.5, leafs[i % 3], Math.cos(a) * r * 0.8, y, Math.sin(a) * r * 0.8, L * 0.42, L, 0.03);
      l.rotation.set(Math.sin(a) * (1 - t * 0.6), -a + 1.57, -Math.cos(a) * (1 - t * 0.6), 'XZY');
    }
    k.cyl(0.012, 0.022, (h - pot) * 0.75, mat('#6b5238'), 0, pot, 0, 8);
  },
  table(k, { w, d, h }, s, c) {
    const t = timber(c || s.wood);
    k.box(w, 0.038, d, t, 0, h - 0.038, 0, 0.015); k.box(w - 0.2, 0.07, d - 0.2, t, 0, h - 0.105, 0); k.legs(w, d, h - 0.03, t, 0.03, 0.08, s.legs ? 0.08 : 0);
    k.cyl(0.14, 0.08, 0.06, mat(s.fabric2, 0.4), 0, h, 0);
    [[0, 0], [0.07, 0.03], [-0.05, 0.05]].forEach(([x, z], i) => k.ball(0.045, mat(['#d98032', '#c7452d', '#dfb23f'][i], 0.5), x, h + 0.065, z));
  },
  chair(k, { w, d, h }, s, c) {
    const t = timber(s.legs ? s.dark : s.wood), f = cloth(c || s.fabric2);
    k.legs(w, d, 0.43, t, 0.016, 0.045, 0.06); cushion(k, w - 0.02, 0.055, d - 0.05, f, 0, 0.42, 0.02);
    for (const sx of [-1, 1]) k.box(0.028, h - 0.44, 0.028, t, sx * (w / 2 - 0.04), 0.43, -d / 2 + 0.045);
    k.box(w - 0.03, 0.2, 0.03, t, 0, h - 0.2, -d / 2 + 0.045, 0.014);
  },
  pendant(k, { w }, s, c) {
    k.cyl(0.004, 0.004, 1.12, mat('#222'), 0, 1.68, 0, 6); const o = k.cyl(w * 0.14, w * 0.5, 0.22, mat(c || s.metal, 0.45, { side: THREE.DoubleSide }), 0, 1.5, 0, 36);
    o.geometry.dispose(); o.geometry = new THREE.CylinderGeometry(w * 0.14, w * 0.5, 0.22, 36, 1, true); k.ball(0.07, glow, 0, 1.54, 0).castShadow = false;
  },
  shoes(k, z, s, c) { doors(k, z, c || s.cabinet, s, 2); k.cyl(0.055, 0.04, 0.17, mat(s.fabric2, 0.5), z.w * 0.3, z.h, 0); k.box(0.26, 0.035, 0.18, timber(s.wood), -z.w * 0.2, z.h, 0.02); },
  sink(k, z, s, c) {
    counter(k, z, s, c); const st = mat('#b9bfc0', 0.25, { metalness: 0.7 });
    k.box(0.6, 0.012, 0.4, st, 0, z.h - 0.002, 0.03); k.box(0.52, 0.01, 0.32, mat('#6e7576', 0.35, { metalness: 0.6 }), 0, z.h + 0.007, 0.03);
    k.cyl(0.013, 0.013, 0.26, st, 0, z.h, -0.21); k.box(0.022, 0.022, 0.17, st, 0, z.h + 0.25, -0.135);
    k.box(0.24, 0.26, 0.2, mat('#e7e4dc', 0.35), z.w / 2 - 0.25, z.h, -0.1, 0.03);
  },
  hob(k, z, s, c) {
    counter(k, z, s, c); k.box(0.72, 0.012, 0.42, screen, 0, z.h, 0.03);
    for (const x of [-0.18, 0.18]) k.cyl(0.085, 0.085, 0.02, mat('#33383a', 0.4), x, z.h + 0.01, 0.03);
    k.cyl(0.11, 0.1, 0.12, mat(s.fabric2, 0.35), 0.18, z.h + 0.03, 0.03);
    k.box(0.8, 0.09, 0.45, mat('#c9cdcd', 0.3, { metalness: 0.6 }), 0, 1.6, -0.06); k.box(0.28, 1.0, 0.25, mat('#c9cdcd', 0.3, { metalness: 0.6 }), 0, 1.68, -0.16);
  },
  fridge(k, { w, d, h }, s, c) { const m = mat(c || '#d5d9d9', 0.32, { metalness: 0.35 }); k.box(w, h, d - 0.04, m, 0, 0, -0.02, 0.02); k.box(w - 0.01, h * 0.62, 0.035, m, 0, h * 0.375, d / 2 - 0.02); k.box(w - 0.01, h * 0.36, 0.035, m, 0, 0.01, d / 2 - 0.02); for (const [y, l] of [[h * 0.45, 0.5], [h * 0.2, 0.22]]) k.box(0.02, l, 0.02, mat('#7d8485', 0.3), -w / 2 + 0.06, y, d / 2 + 0.01); },
  bed(k, { w, d, h }, s, c) {
    const t = s.legs || s === undefined ? timber(s.wood) : cloth(shade(s.fabric, -0.05)), sheet = cloth(s.bed), q = cloth(c || s.fabric2);
    k.box(w, 0.22, d, timber(s.wood), 0, 0.08, 0, 0.03); k.box(w + 0.04, h, 0.09, t, 0, 0, -d / 2 + 0.045, 0.04);
    k.box(w - 0.06, 0.24, d - 0.12, sheet, 0, 0.26, 0.04, 0.08); k.box(w + 0.01, 0.13, d * 0.62, sheet, 0, 0.42, d * 0.17, 0.06); k.box(w + 0.03, 0.12, d * 0.27, q, 0, 0.445, d * 0.3, 0.055);
    const n = w > 1.3 ? 2 : 1, pw = Math.min(0.7, (w - 0.12) / n);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (pw + 0.04); cushion(k, pw, 0.16, 0.44, sheet, x, 0.5, -d / 2 + 0.36, 0.28); cushion(k, pw * 0.62, 0.14, 0.32, q, x, 0.53, -d / 2 + 0.56, 0.5); }
  },
  nightstand(k, z, s, c) { doors(k, z, c || s.wood, s, 1, true); k.cyl(0.05, 0.06, 0.14, mat(s.accent, 0.4), 0, z.h, -0.03); k.cyl(0.085, 0.13, 0.16, glow, 0, z.h + 0.14, -0.03).castShadow = false; },
  wardrobe(k, z, s, c) { doors(k, z, c || s.cabinet, s, Math.max(2, Math.round(z.w / 0.5))); },
  dresser(k, z, s, c) { doors(k, z, c || s.wood, s, 2, true); k.cyl(0.24, 0.24, 0.02, mat('#dfe7e8', 0.06, { metalness: 0.9 }), 0, z.h + 0.25, -0.12, 40).rotation.x = Math.PI / 2 - 0.1; k.cyl(0.045, 0.055, 0.16, mat(s.fabric2, 0.5), z.w * 0.34, z.h, 0); },
  desk(k, { w, d, h }, s, c) {
    k.box(w, 0.03, d, timber(c || s.wood), 0, h - 0.03, 0); for (const x of [-1, 1]) { for (const z of [-1, 1]) k.box(0.035, h - 0.03, 0.035, mat(s.metal, 0.4), x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.004); k.box(0.03, 0.03, d - 0.1, mat(s.metal, 0.4), x * (w / 2 - 0.05), 0.04, 0, 0.004); }
    const sw = Math.min(0.62, w * 0.45); k.box(sw, sw * 0.58, 0.022, screen, 0, h + 0.12, -d / 2 + 0.16); k.box(0.05, 0.16, 0.03, mat(s.metal, 0.4), 0, h, -d / 2 + 0.14); k.box(0.2, 0.01, 0.15, mat(s.metal, 0.4), 0, h, -d / 2 + 0.15, 0.003);
    k.box(0.42, 0.015, 0.13, mat('#e9e7e2', 0.5), 0, h, 0.06, 0.004); k.box(0.17, 0.05, 0.23, mat(s.fabric2), w / 2 - 0.2, h, 0, 0.004); k.cyl(0.04, 0.035, 0.09, mat(s.accent, 0.4), -w / 2 + 0.17, h, 0);
  },
  office(k, { w, d, h }, s, c) {
    const m = mat(s.metal, 0.45), f = cloth(c || s.fabric2);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = k.box(0.045, 0.035, w * 0.46, m, Math.sin(a) * w * 0.22, 0.05, Math.cos(a) * w * 0.22); b.rotation.y = a; k.ball(0.028, m, Math.sin(a) * w * 0.44, 0.03, Math.cos(a) * w * 0.44); }
    k.cyl(0.024, 0.024, 0.34, m, 0, 0.07, 0); cushion(k, w - 0.1, 0.08, d - 0.1, f, 0, 0.42, 0.02); cushion(k, w - 0.14, h - 0.52, 0.06, f, 0, 0.54, -d / 2 + 0.07, -0.08); k.box(0.05, 0.25, 0.025, m, 0, 0.4, -d / 2 + 0.03);
  },
  shelf(k, { w, d, h }, s, c) {
    const t = timber(c || s.wood), n = Math.max(2, Math.round(h / 0.38)), cols = Math.max(1, Math.round(w / 0.7)); seed = 21;
    for (const x of [-1, 1]) k.box(0.025, h, d, t, x * (w / 2 - 0.0125), 0, 0, 0.003); k.box(w - 0.04, h - 0.02, 0.01, mat(shade(s.wood, -0.25)), 0, 0.01, -d / 2 + 0.008, 0);
    for (let i = 0; i <= n; i++) k.box(w - 0.04, 0.022, d - 0.01, t, 0, i * (h - 0.022) / n, 0, 0.003);
    const pal = [s.fabric2, s.accent, s.rug[1], '#efe6d3', s.dark, s.fabric];
    for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) {
      const y = i * (h - 0.022) / n + 0.022, cw = (w - 0.08) / cols; let x = -w / 2 + 0.05 + j * cw; const end = x + cw * (0.45 + rnd() * 0.45);
      if ((i + j) % 4 === 3) { k.cyl(0.06, 0.045, 0.15, mat(pal[j % 5], 0.45), x + cw / 2, y, 0.02); continue; }
      while (x < end) { const bw = 0.018 + rnd() * 0.026, bh = Math.min(h / n - 0.06, 0.17 + rnd() * 0.12); k.box(bw, bh, d * 0.62, mat(pal[rnd() * 6 | 0]), x + bw / 2, y, 0.01, 0); x += bw + 0.002; }
    }
  },
  curtain(k, { w, h, d }, s, c) {
    k.cyl(0.012, 0.012, w + 0.1, mat(s.metal, 0.4), 0, h, 0, 10).geometry.rotateZ(Math.PI / 2);
    const f = cloth(c || shade(s.fabric, 0.35)), pw = Math.min(0.55, w * 0.2);
    for (const sx of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(pw, h - 0.03, 36, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / pw * Math.PI * 11) * d * 0.33); geo.computeVertexNormals();
      const m = f.clone(); m.side = THREE.DoubleSide; k.add(geo, m, sx * (w / 2 - pw / 2), h / 2 + 0.01, 0);
    }
  },
  art(k, { w, h }, s, c, it) {
    const key = 'art' + (it.img ? it.img.length + it.img.slice(-40) : it.art) + (w / h).toFixed(1);
    if (!mats.has(key)) {
      const t = canvas(Math.round(400 * Math.min(1.6, w / h)), 400, (g, W, H) => { if (!it.img) return drawArt(g, W, H, it.art); const im = new Image(); im.onload = () => { const q = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * q) / 2, (H - im.height * q) / 2, im.width * q, im.height * q); t.needsUpdate = true; dispatchEvent(new Event('studio-redraw')); }; im.src = it.img; });
      mats.set(key, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
    }
    const y = (it.y || 1.55) - h / 2; k.box(w, h, 0.025, timber(c || s.dark), 0, y, 0, 0.004); k.add(new THREE.PlaneGeometry(w - 0.045, h - 0.045), mats.get(key), 0, y + h / 2, 0.0135);
  },
  toilet(k, { w, d, h }) { k.box(w, h - 0.42, 0.18, white, 0, 0.42, -d / 2 + 0.09, 0.03); k.box(w * 0.7, 0.4, d * 0.8, white, 0, 0, -d * 0.08, 0.06); const b = k.cyl(0.5, 0.36, 0.14, white, 0, 0.3, d * 0.12, 32); b.scale.set(w, 1, d * 0.72); const l = k.cyl(0.5, 0.5, 0.03, mat('#f0f0ee', 0.3), 0, 0.44, d * 0.12, 32); l.scale.set(w, 1, d * 0.72); },
  vanity(k, z, s, c) { const { w, d, h } = z; k.box(w, h - 0.33, d, timber(c || s.wood), 0, 0.28, 0); k.box(w + 0.01, 0.035, d + 0.01, mat(s.top, 0.35), 0, h - 0.05, 0); k.cyl(0.2, 0.15, 0.11, white, 0, h - 0.02, 0.03, 36); k.cyl(0.17, 0.17, 0.004, water, 0, h + 0.082, 0.03, 36); k.cyl(0.012, 0.012, 0.24, mat('#a9afb0', 0.25, { metalness: 0.8 }), 0, h - 0.02, -0.19); k.box(w * 0.85, 0.75, 0.02, mat('#dfe7e8', 0.05, { metalness: 0.95 }), 0, 1.15, -d / 2 + 0.02, 0.01); },
  shower(k, { w, d, h }) { k.box(w, 0.05, d, mat('#eceae5', 0.5)); k.box(w * 0.55, h, 0.012, glass, -w * 0.22, 0.05, d / 2 - 0.01, 0); const m = mat('#a9afb0', 0.25, { metalness: 0.8 }); k.cyl(0.011, 0.011, 1.1, m, -w / 2 + 0.06, 1.0, 0); k.box(0.24, 0.018, 0.018, m, -w / 2 + 0.17, 2.09, 0, 0.004); k.cyl(0.1, 0.1, 0.015, m, -w / 2 + 0.28, 2.06, 0); k.box(0.02, 0.02, 0.02, m, 0, h + 0.03, d / 2 - 0.01); },
  bath(k, { w, d, h }) { k.box(w, h, d, white, 0, 0, 0, 0.09); k.box(w - 0.16, 0.012, d - 0.16, water, 0, h - 0.008, 0, 0.005); k.cyl(0.016, 0.016, 0.2, mat('#a9afb0', 0.25, { metalness: 0.8 }), w / 2 - 0.07, h, 0); },
  washer(k, { w, d, h }) { k.box(w, h, d, white, 0, 0, 0, 0.02); const r = k.cyl(0.2, 0.2, 0.03, mat('#8f9899', 0.3, { metalness: 0.5 }), 0, 0.4, d / 2, 36); r.rotation.x = Math.PI / 2; const q = k.cyl(0.15, 0.15, 0.035, mat('#26313a', 0.1), 0, 0.4, d / 2 + 0.003, 36); q.rotation.x = Math.PI / 2; k.box(0.18, 0.05, 0.01, screen, 0.15, h - 0.1, d / 2, 0.002); },
};
function counter(k, { w, d, h }, s, c) {
  const n = Math.max(2, Math.round(w / 0.5)); k.box(w, h - 0.13, d - 0.04, mat(c || s.cabinet, 0.6), 0, 0.09, -0.02, 0.005); k.box(w, 0.09, d - 0.1, mat('#4c4a47'), 0, 0, -0.05, 0); k.box(w + 0.01, 0.04, d, mat(s.top, 0.3), 0, h - 0.04, 0, 0.006);
  for (let i = 0; i < n; i++) { const x = -w / 2 + w / n * (i + 0.5); k.box(w / n - 0.008, h - 0.15, 0.018, mat(c || s.cabinet, 0.55), x, 0.1, d / 2 - 0.035, 0.004); k.box(w / n * 0.4, 0.012, 0.018, mat(s.metal, 0.35), x, h - 0.12, d / 2 - 0.02, 0.003); }
}
function doors(k, { w, d, h }, color, s, n, drawers) {
  const leg = h < 1.5 ? 0.09 : 0.05, m = color === s.wood ? timber(color) : mat(color, 0.6); k.box(w, h - leg, d - 0.02, m, 0, leg, -0.01, 0.008);
  if (leg > 0.06) k.legs(w, d, leg + 0.01, timber(s.dark), 0.015, 0.05); else k.box(w - 0.04, leg, d - 0.08, mat('#4c4a47'), 0, 0, -0.02, 0);
  const face = color === s.wood ? timber(shade(color, 0.07)) : mat(shade(color, 0.12), 0.55), pull = mat(s.metal, 0.35);
  if (drawers) { const rows = h > 0.6 ? 3 : 2; for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const rh = (h - leg - 0.02) / rows, x = -w / 2 + w / n * (j + 0.5), y = leg + 0.01 + i * rh; k.box(w / n - 0.014, rh - 0.01, 0.016, face, x, y, d / 2 - 0.014, 0.004); k.ball(0.012, pull, x, y + rh / 2, d / 2 + 0.004); } }
  else for (let i = 0; i < n; i++) { const x = -w / 2 + w / n * (i + 0.5); k.box(w / n - 0.008, h - leg - 0.02, 0.016, face, x, leg + 0.01, d / 2 - 0.014, 0.004); k.box(0.012, Math.min(0.4, h * 0.25), 0.014, pull, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.045), leg + h * 0.4, d / 2 + 0.002, 0.003); }
}

export const sizeOf = (it) => { const c = CATALOG[it.type]; return { w: it.w || c.w, d: it.d || c.d, h: it.h || c.h }; };

export function buildItem(it, style) {
  const k = new Kit();
  BUILD[it.type](k, sizeOf(it), style, it.color, it);
  k.g.traverse((o) => { o.userData.item = it.id; });
  return k.g;
}
