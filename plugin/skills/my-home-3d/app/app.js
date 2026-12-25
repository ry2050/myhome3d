// 3D 房子的主程式：建牆、擺家具、三種視角、編輯與儲存。
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { WALL_H, rooms, walls, baseItems, STYLES } from './plan.js';
import { CATALOG } from './catalog.js';
import { makePerson } from './person.js';
import { en, tr, translatePage } from './i18n.js';
import { ARTS, FLOOR_NAMES, FLOOR_COLORS, buildItem, sizeOf, floorTexture, drawArt, mat, glass, glow } from './furniture.js';

if (en) { translatePage(); document.querySelector('.title a').href = 'https://www.myopen.app/myhome3d/process.en'; for (const o of [...rooms, ...Object.values(CATALOG), ...Object.values(STYLES)]) { o.name = tr(o.name); if (o.group) o.group = tr(o.group); } for (const o of [ARTS, FLOOR_NAMES]) for (const k in o) o[k] = tr(o[k]); }
const AND = en ? ', ' : '、', area = (m) => (en ? `${m.toFixed(1)} m² (${Math.round(m * 10.764)} sq ft)` : `${m.toFixed(1)} m²，約 ${(m * 0.3025).toFixed(1)} 坪`);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = Math.PI / 180, CUT = 1.15;
const roomAt = (x, z) => rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
const roomById = (id) => rooms.find((r) => r.id === id);
const indoor = rooms.filter((r) => !r.outdoor);
const B = { x0: Math.min(...rooms.map((r) => r.x0)), x1: Math.max(...rooms.map((r) => r.x1)), z0: Math.min(...rooms.map((r) => r.z0)), z1: Math.max(...rooms.map((r) => r.z1)) };
const C = { x: (B.x0 + B.x1) / 2, z: (B.z0 + B.z1) / 2, size: Math.max(B.x1 - B.x0, B.z1 - B.z0) };
const START = (() => { const r = rooms[0]; return { x: (r.x0 + r.x1) / 2 + 0.6, z: r.z0 + 0.35 }; })();

/* ── 狀態 ─────────────────────────────── */
let nextId = 1;
const withIds = (list) => list.map((it) => ({ ...it, id: nextId++ }));
function styleState(style) {
  const s = STYLES[style], wallsC = {}, floors = {};
  for (const r of rooms) {
    wallsC[r.id] = (s.accentRooms || []).includes(r.id) ? s.accent : r.floor === 'tile' ? '#f3f2ee' : s.wall;
    floors[r.id] = r.floor === 'wood' ? s.floor : r.floor;
  }
  return { style, walls: wallsC, floors, items: withIds([...baseItems, ...s.living, ...s.study]) };
}
let state = styleState('wood');
const undo = [], redo = [];
let mode = 'plan', room = rooms[0].id, tab = 'items', selected = null, hour = 14, showDims = true;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('home3d-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('home3d-' + k, JSON.stringify(v)); return true; } catch { return false; } } };

/* ── 場景 ─────────────────────────────── */
const view = $('view');
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.localClippingEnabled = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#c9b69c', 1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
sun.target.position.set(C.x, 0, C.z);
const gLow = new THREE.Group(), gFull = new THREE.Group(), gFloor = new THREE.Group(), gItems = new THREE.Group(), gMarks = new THREE.Group(), gLamps = new THREE.Group();
scene.add(sun, sun.target, hemi, gLow, gFull, gFloor, gItems, gMarks, gLamps);
let dirty = true;
const draw = () => { dirty = true; };
const shadows = () => { renderer.shadowMap.needsUpdate = true; draw(); };
addEventListener('studio-redraw', draw);

/* ── 牆、門、窗 ─────────────────────────── */
const solids = [], lintels = [], leaves = []; // 擋人的牆 {x0,x1,z0,z1}，和開口上方的牆；leaves 是打開的門板 [x, z, 方向 x, 方向 z, 長度]
const wallMeshes = [];
const wallMat = new Map(), trim = mat('#fdfcf9', 0.6), capM = mat('#8f877b', 0.9), frame = mat('#4a4d4d', 0.45), leafM = mat('#e9e2d5', 0.55), entryM = mat('#6d4c33', 0.5);
for (const r of rooms) wallMat.set(r.id, new THREE.MeshStandardMaterial({ roughness: 0.93 }));
const outside = new THREE.MeshStandardMaterial({ color: '#d9d2c6', roughness: 0.95 });
function wallBox(wl, s0, s1, y0, y1, group, cap) {
  if (s1 - s0 < 0.001 || y1 - y0 < 0.001) return;
  s0 -= 0.001; s1 += 0.001; // 稍微重疊，避免接縫透光
  const horiz = wl.a[1] === wl.b[1], fixed = horiz ? wl.a[1] : wl.a[0], start = horiz ? wl.a[0] : wl.a[1];
  const m = (s0 + s1) / 2 + start, off = wl.t / 2 + 0.1;
  const side = (k) => { const r = horiz ? roomAt(m, fixed + k * off) : roomAt(fixed + k * off, m); return r && !(r.outdoor) ? wallMat.get(r.id) : outside; };
  const geo = horiz ? new THREE.BoxGeometry(s1 - s0, y1 - y0, wl.t) : new THREE.BoxGeometry(wl.t, y1 - y0, s1 - s0);
  const top = cap ? capM : trim;
  const mt = horiz ? [trim, trim, top, trim, side(1), side(-1)] : [side(1), side(-1), top, trim, trim, trim];
  const o = new THREE.Mesh(geo, mt);
  o.position.set(horiz ? m : fixed, (y0 + y1) / 2, horiz ? fixed : m);
  o.castShadow = o.receiveShadow = true; group.add(o); wallMeshes.push(o);
}
for (const wl of walls) {
  const horiz = wl.a[1] === wl.b[1], start = horiz ? wl.a[0] : wl.a[1], fixed = horiz ? wl.a[1] : wl.a[0], len = (horiz ? wl.b[0] : wl.b[1]) - start;
  // 牆的兩端補到轉角外側，並在房間交界處切段，讓每一段對應單一房間的牆色
  const ext0 = -wl.t / 2, ext1 = len + wl.t / 2;
  const cuts = [...new Set(rooms.flatMap((r) => (horiz ? [r.x0, r.x1] : [r.z0, r.z1])).map((v) => +(v - start).toFixed(3)))].filter((v) => v > 0.01 && v < len - 0.01 && [1, -1].some((k) => { const n = fixed + k * (wl.t / 2 + 0.1), q = (d) => (horiz ? roomAt(start + v + d, n) : roomAt(n, start + v + d)); return q(-0.1) !== q(0.1); })).sort((a, b) => a - b);
  const span = (a, b, y0, y1, g, cap) => { let p = a; for (const c of [...cuts.filter((v) => v > a && v < b), b]) { wallBox(wl, p, c, y0, y1, g, cap); p = c; } };
  const place = (g, s, y, off = 0) => { g.position.set(horiz ? start + s : fixed + off, y, horiz ? fixed + off : start + s); if (!horiz) g.rotation.y = -Math.PI / 2; };
  const solid = (a, b) => solids.push(horiz ? { x0: start + a, x1: start + b, z0: fixed - wl.t / 2, z1: fixed + wl.t / 2 } : { x0: fixed - wl.t / 2, x1: fixed + wl.t / 2, z0: start + a, z1: start + b });
  let p = ext0;
  for (const o of [...wl.openings].sort((a, b) => a.at - b.at)) {
    const s0 = o.at, s1 = o.at + o.w, top = o.sill + o.h;
    span(p, s0, 0, WALL_H, gFull); span(p, s0, 0, CUT, gLow, true); solid(p, s0);
    span(s0, s1, 0, o.sill, gFull); span(s0, s1, top, WALL_H, gFull); span(s0, s1, 0, Math.min(CUT, o.sill), gLow, true);
    if (o.type === 'window' || o.type === 'entry') solid(s0, s1);
    if (o.type === 'slide') solid(s0, s0 + o.w / 2);
    if (o.sill === 0 && top < WALL_H) { solid(s0, s1); lintels.push(solids.pop()); }
    if (o.type === 'door') { const a = (o.flip ? -86 : 86) * R - (horiz ? 0 : Math.PI / 2), h = start + s0 + 0.05; leaves.push([horiz ? h : fixed, horiz ? fixed : h, Math.cos(a), -Math.sin(a), o.w - 0.1]); }
    for (const [g, H] of [[gFull, top], [gLow, Math.min(CUT, top)]]) {
      const box = (w, h, d, m, x, y, z, parent) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y + h / 2, z); q.castShadow = m !== glass; q.receiveShadow = true; parent.add(q); return q; };
      const h = H - o.sill; if (h <= 0.02) continue;
      const u = new THREE.Group(); place(u, s0 + o.w / 2, o.sill); g.add(u);
      const f = 0.045, dp = wl.t + 0.02, fm = o.type === 'window' || o.type === 'slide' ? frame : trim;
      box(f, h, dp, fm, -o.w / 2 + f / 2, 0, 0, u); box(f, h, dp, fm, o.w / 2 - f / 2, 0, 0, u);
      if (g === gFull) box(o.w, f, dp, fm, 0, h - f, 0, u);
      if (o.type === 'window') { box(o.w, f, dp + 0.05, fm, 0, 0, 0, u); box(o.w - 0.09, h - 0.05, 0.012, glass, 0, 0.045, 0, u); if (o.w > 0.9) box(0.035, h, 0.05, fm, 0, 0, 0, u); }
      if (o.type === 'slide') for (const [x, z] of [[-o.w / 4, 0.03], [-o.w / 4 + 0.12, -0.03]]) { box(o.w / 2, h - 0.03, 0.01, glass, x, 0.02, z, u); for (const k of [-1, 1]) box(0.045, h - 0.03, 0.035, frame, x + k * (o.w / 4 - 0.02), 0.01, z, u); box(o.w / 2, 0.05, 0.035, frame, x, 0.005, z, u); }
      if (o.type === 'door' || o.type === 'entry') {
        const hinge = new THREE.Group(), lw = o.w - 0.1; hinge.position.set(-o.w / 2 + 0.05, 0, 0);
        if (o.type === 'door') hinge.rotation.y = (o.flip ? -1 : 1) * 86 * R; u.add(hinge);
        box(lw, h - 0.05, 0.038, o.type === 'entry' ? entryM : leafM, lw / 2, 0.006, 0, hinge);
        if (h > 0.98) for (const k of [-1, 1]) box(0.11, 0.018, 0.018, frame, lw - 0.1, 0.95, k * 0.045, hinge);
      }
    }
    p = s1;
  }
  span(p, ext1, 0, WALL_H, gFull); span(p, ext1, 0, CUT, gLow, true); solid(p, ext1);
}
// 踢腳板只畫在完整牆面的視角
for (const s of solids) { const o = new THREE.Mesh(new THREE.BoxGeometry(s.x1 - s.x0 + 0.02, 0.07, s.z1 - s.z0 + 0.02), trim); o.position.set((s.x0 + s.x1) / 2, 0.035, (s.z0 + s.z1) / 2); if (s.x1 - s.x0 > 0.03 && s.z1 - s.z0 > 0.03) gFull.add(o); }
for (const r of rooms.filter((q) => q.outdoor)) { // 陽台欄杆
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  for (const [x, z, lx, lz] of [[r.x0 + w / 2, r.z1, w, 0.05], [r.x0, r.z0 + d / 2, 0.05, d], [r.x1, r.z0 + d / 2, 0.05, d]]) {
    const add = (m, h, y, t) => { const o = new THREE.Mesh(new THREE.BoxGeometry(lx === 0.05 ? t : lx, h, lz === 0.05 ? t : lz), m); o.position.set(x, y, z); o.castShadow = m !== glass; scene.add(o); };
    add(outside, 0.16, 0.08, 0.12); add(glass, 0.86, 0.59, 0.015); add(frame, 0.045, 1.05, 0.06);
    solids.push({ x0: x - lx / 2, x1: x + lx / 2, z0: z - lz / 2, z1: z + lz / 2 });
  }
}
const IN = { x0: Math.min(...indoor.map((r) => r.x0)), x1: Math.max(...indoor.map((r) => r.x1)), z0: Math.min(...indoor.map((r) => r.z0)), z1: Math.max(...indoor.map((r) => r.z1)) };
const ceil = new THREE.Mesh(new THREE.BoxGeometry(IN.x1 - IN.x0 + 0.2, 0.2, IN.z1 - IN.z0 + 0.2), new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.95 })); ceil.position.set((IN.x0 + IN.x1) / 2, WALL_H + 0.1, (IN.z0 + IN.z1) / 2); ceil.castShadow = ceil.receiveShadow = true; gFull.add(ceil);
const slab = new THREE.Mesh(new THREE.BoxGeometry(B.x1 - B.x0 + 0.3, 0.2, IN.z1 - IN.z0 + 0.3), mat('#b9b0a3', 0.9)); slab.position.set(C.x, -0.115, (IN.z0 + IN.z1) / 2); slab.receiveShadow = true; scene.add(slab);

/* ── 地板與接觸陰影 ───────────────────────── */
const floorMesh = new Map();
for (const r of rooms) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x0 + uv.getX(i) * w) / 2.4, (r.z0 + uv.getY(i) * d) / 2.4);
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.55 })); o.position.set((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2); o.receiveShadow = true; o.userData.room = r.id; gFloor.add(o); floorMesh.set(r.id, o);
  if (r.outdoor) { const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, d + 0.1), outside); s.position.set(o.position.x, -0.115, o.position.z); scene.add(s); }
}
const aoC = document.createElement('canvas'), AO = 64; aoC.width = (B.x1 - B.x0) * AO; aoC.height = (B.z1 - B.z0) * AO;
const aoT = new THREE.CanvasTexture(aoC), aoG = new THREE.PlaneGeometry(B.x1 - B.x0, B.z1 - B.z0); aoG.rotateX(-Math.PI / 2);
const aoM = new THREE.Mesh(aoG, new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); aoM.position.set(C.x, 0.018, C.z); aoM.renderOrder = 1; scene.add(aoM);
function paintAO() {
  const g = aoC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, aoC.width, aoC.height); g.setTransform(AO, 0, 0, AO, -B.x0 * AO, -B.z0 * AO);
  g.fillStyle = 'rgba(35,22,12,.42)'; g.filter = `blur(${0.13 * AO}px)`;
  for (const s of solids) g.fillRect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0);
  g.filter = `blur(${0.07 * AO}px)`; g.fillStyle = 'rgba(35,22,12,.5)';
  for (const it of state.items) { const c = CATALOG[it.type]; if (c.flat || c.high) continue; const s = sizeOf(it); g.save(); g.translate(it.x, it.z); g.rotate(-it.r * R); g.beginPath(); if (it.type === 'plant' || it.type === 'lamp' || it.form) g.ellipse(0, 0, s.w * 0.4, s.d * 0.4, 0, 0, 7); else g.rect(-s.w / 2, -s.d / 2, s.w, s.d); g.fill(); g.restore(); }
  aoT.needsUpdate = true;
}

/* ── 時間、天空、城市 ──────────────────────── */
const skyC = document.createElement('canvas'); skyC.width = 1024; skyC.height = 512; const skyT = new THREE.CanvasTexture(skyC); skyT.colorSpace = THREE.SRGBColorSpace;
const sky = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 60, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, toneMapped: false })); sky.position.set(C.x, 6, C.z); scene.add(sky);
skyT.wrapS = THREE.RepeatWrapping; skyT.repeat.x = 3;
const lampSpots = [];
for (let i = 0; i < 6; i++) { const l = new THREE.PointLight('#ffca8a', 0, 7, 1.6); gLamps.add(l); lampSpots.push(l); }
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).getHexString();
function setTime(h) {
  hour = h;
  const el = Math.sin((h - 6) / 12 * Math.PI), day = clamp(el * 2.2, 0, 1), warm = 1 - clamp(el * 1.5, 0, 1), az = (h - 12) / 6 * 72 * R;
  sun.position.set(C.x - Math.sin(az) * 18, Math.max(3, 17 * el), C.z + Math.cos(az) * 14);
  if (mode === 'plan') sun.position.set(C.x - 6, 17, C.z + 8);
  sun.color.set(mix('#fff6e8', '#ffa860', warm)); sun.intensity = (mode === 'plan' ? 2.4 : 4.2) * day;
  hemi.color.set(mix('#7f92bd', '#ffffff', day)); hemi.intensity = mode === 'plan' ? 0.35 + 0.75 * day : 0.28 + 1.15 * day;
  scene.environmentIntensity = (mode === 'plan' ? 0.12 : 0.1) + 0.42 * day;
  const on = 1 - day; glow.emissiveIntensity = 0.15 + on * 2.4;
  const spots = state.items.filter((i) => ['pendant', 'lamp', 'nightstand'].includes(i.type)).slice(0, 6);
  lampSpots.forEach((l, i) => { const s = spots[i]; l.intensity = s ? on * (s.type === 'nightstand' ? 1.3 : 6) : 0; if (s) l.position.set(s.x, s.type === 'nightstand' ? 0.95 : 1.45, s.z); });
  const g = skyC.getContext('2d'), top = mix('#141c38', '#79b2dd', day), mid = mix(mix('#3a3658', '#d9ecf5', day), '#ffb27d', warm * (day > 0 ? 0.7 : 0.15));
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.62, mid); gr.addColorStop(1, mix('#22263d', '#c4d2cf', day)); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 2; k++) for (let x = -20; x < 1024;) { const w = 18 + rn() * 42, h2 = (k ? 40 : 60) + rn() * (k ? 60 : 85); g.fillStyle = mix(k ? '#141a2c' : '#222a44', k ? '#a9b9ba' : '#bfd0d4', day); g.fillRect(x, 330 - h2 + k * 45, w, 512); for (let y = 338 - h2 + k * 45; y < 505; y += 9) for (let q = x + 4; q < x + w - 5; q += 8) { const lit = rn(); g.fillStyle = day < 0.35 && lit > 0.55 ? 'rgba(255,214,140,.75)' : `rgba(${day < 0.35 ? '10,14,28,.5' : '90,110,118,.28'})`; g.fillRect(q, y, 4, 5); } x += w + 1; }
  skyT.needsUpdate = true; shadows();
}

/* ── 家具 ─────────────────────────────── */
const meshes = new Map();
const drop = (o) => o.traverse((m) => m.geometry && m.geometry.dispose());
function placeMesh(it) { const o = meshes.get(it.id); o.position.set(it.x, 0, it.z); o.rotation.y = it.r * R; }
function rebuild(it) { const old = meshes.get(it.id); if (old) { gItems.remove(old); drop(old); } const o = buildItem(it, STYLES[state.style]); gItems.add(o); meshes.set(it.id, o); placeMesh(it); o.visible = !(mode === 'plan' && CATALOG[it.type].high); }
function applyAll() {
  for (const o of meshes.values()) { gItems.remove(o); drop(o); } meshes.clear();
  state.items.forEach(rebuild); applyColors(); paintAO(); grid = null; mark(); setTime(hour);
}
function applyColors() { for (const r of rooms) { wallMat.get(r.id).color.set(state.walls[r.id] || STYLES[state.style].wall); const m = floorMesh.get(r.id).material; m.map = floorTexture(state.floors[r.id], state.floors[r.id] === 'tile' ? STYLES[state.style].tile : state.floors[r.id] === 'deck' ? '#a48a6b' : ''); m.roughness = r.floor === 'tile' ? 0.4 : 0.6; m.needsUpdate = true; } draw(); }
const snap = () => JSON.stringify(state);
// 復原最多記 60 步
const remember = (json) => { undo.push(json); if (undo.length > 60) undo.shift(); redo.length = 0; };
function commit(fn, light) { remember(snap()); fn(); if (light) light(); else applyAll(); store.set('draft', state); ui(); }
function restore(json) { state = JSON.parse(json); nextId = Math.max(0, ...state.items.map((i) => i.id)) + 1; if (!state.items.some((i) => i.id === selected)) selected = null; applyAll(); store.set('draft', state); ui(); }
const replaceState = (json) => { remember(snap()); restore(json); };
const back = () => { if (undo.length) { redo.push(snap()); restore(undo.pop()); } }, fwd = () => { if (redo.length) { undo.push(snap()); restore(redo.pop()); } };
const item = (id) => state.items.find((i) => i.id === id);
const boxOf = (it) => { const s = sizeOf(it), c = Math.abs(Math.cos(it.r * R)), n = Math.abs(Math.sin(it.r * R)), w = (s.w * c + s.d * n) / 2, d = (s.w * n + s.d * c) / 2; return { x0: it.x - w, x1: it.x + w, z0: it.z - d, z1: it.z + d }; };
const hits = (a, b, m = 0.015) => a.x0 < b.x1 - m && a.x1 > b.x0 + m && a.z0 < b.z1 - m && a.z1 > b.z0 + m;
const bulky = (it) => !CATALOG[it.type].flat && !CATALOG[it.type].high;
// 四個方向到最近障礙物的距離
function gaps(it) {
  const b = boxOf(it), obs = [...solids, ...state.items.filter((o) => o !== it && bulky(o)).map(boxOf)], out = [];
  for (const [ax, dir] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) {
    const o = ax === 'x' ? 'z' : 'x', from = b[ax + (dir > 0 ? 1 : 0)]; let best = null;
    for (const q of obs) { if (q[o + 1] <= b[o + 0] + 0.03 || q[o + 0] >= b[o + 1] - 0.03) continue; const dist = dir > 0 ? q[ax + 0] - from : from - q[ax + 1]; if (dist > -0.05 && (best === null || dist < best)) best = Math.max(0, dist); }
    if (best !== null && best < 8) out.push({ ax, dir, from, dist: best });
  }
  return out;
}
function problem(it) {
  if (!bulky(it)) return ''; const b = boxOf(it);
  if (solids.some((s) => hits(b, s, 0.03))) return tr('碰到牆了');
  const o = state.items.find((q) => q !== it && bulky(q) && !(['chair', 'office'].includes(it.type) || ['chair', 'office'].includes(q.type)) && hits(b, boxOf(q), 0.02));
  return o ? tr`和${CATALOG[o.type].name}重疊` : '';
}
function mark() {
  while (gMarks.children.length) { const o = gMarks.children[0]; gMarks.remove(o); o.geometry.dispose(); }
  labels = []; if (tape.length) { // 量距離的兩個點和連線，不會被家具擋住
    const m = new THREE.MeshBasicMaterial({ color: '#d9482b', toneMapped: false, depthTest: false, transparent: true }), put = (g, p) => { const o = new THREE.Mesh(g, m); o.position.copy(p); o.renderOrder = 9; gMarks.add(o); return o; };
    for (const p of tape) put(new THREE.SphereGeometry(mode === 'plan' ? 0.07 : 0.03, 16, 12), p);
    if (tape.length > 1) { const [a, b] = tape, l = a.distanceTo(b), c = a.clone().add(b).multiplyScalar(0.5); if (l > 0.001) put(new THREE.CylinderGeometry(mode === 'plan' ? 0.02 : 0.008, mode === 'plan' ? 0.02 : 0.008, l, 8), c).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); labels.push({ x: c.x, y: c.y, z: c.z, t: cm(l) + ' cm', c: 'gap' }); }
  }
  const it = item(selected); if (it) {
    const b = boxOf(it), bad = problem(it), m = new THREE.MeshBasicMaterial({ color: bad ? '#d9482b' : '#0F766E', toneMapped: false }), s = sizeOf(it), hi = CATALOG[it.type].wall;
    const bar = (w, d, x, z, y = 0.03) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), m); o.position.set(x, y, z); gMarks.add(o); };
    if (hi) { const o = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.06, s.h + 0.06, 0.012), m); o.position.set(it.x, 1.55, it.z); o.rotation.y = it.r * R; gMarks.add(o); }
    else for (const z of [b.z0, b.z1]) bar(b.x1 - b.x0, 0.03, it.x, z); if (!hi) for (const x of [b.x0, b.x1]) bar(0.03, b.z1 - b.z0, x, it.z);
    if ((mode === 'plan' || tool() === 'move') && bulky(it)) for (const g of gaps(it)) { if (g.dist < 0.03) continue; const mid = g.from + g.dir * g.dist / 2, x = g.ax === 'x' ? mid : it.x, z = g.ax === 'x' ? it.z : mid; g.ax === 'x' ? bar(g.dist, 0.018, x, z, 0.05) : bar(0.018, g.dist, x, z, 0.05); labels.push({ x, y: 0.08, z, t: Math.round(g.dist * 100) + ' cm', c: 'gap' }); }
  } draw();
}

/* ── 相機與人物 ──────────────────────────── */
const orbit = { yaw: 0.42, pitch: 0.98, dist: C.size * 1.55, x: C.x, z: C.z + 0.4 };
const me = { x: START.x, z: START.z, face: Math.PI, yaw: Math.PI, pitch: -0.12, walk: 0, amp: 0, stall: 0, path: [], moving: false };
// 身高（公尺）：人物原始模型含頭髮 1.75，眼睛約在身高的 94%
let tall = clamp(+store.get('height', 170) || 170, 80, 210) / 100; const eye = () => Math.min(tall * 0.94, WALL_H - 0.12);
const people = {}; let who = store.get('person', 'm') === 'f' ? 'f' : 'm', person, pose, limbs;
function setWho(w) { who = w; if (person) scene.remove(person); ({ group: person, pose, limbs } = people[w] ||= makePerson(w)); person.visible = mode === 'third'; scene.add(person); renderer.shadowMap.needsUpdate = true; draw(); }
setWho(who);
const dest = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0F766E', toneMapped: false })); dest.visible = false; scene.add(dest);
const inBox = (x, z, r) => solids.some((s) => { const dx = x - clamp(x, s.x0, s.x1), dz = z - clamp(z, s.z0, s.z1); return dx * dx + dz * dz < r * r; });
const inItem = (x, z, r, minH = 0) => state.items.some((it) => { if (!(bulky(it) || (minH && it.type === 'curtain')) || (minH && it.type !== 'hob' && sizeOf(it).h < minH)) return false; const s = sizeOf(it), c = Math.cos(it.r * R), n = Math.sin(it.r * R), dx = x - it.x, dz = z - it.z, lx = dx * c - dz * n, lz = dx * n + dz * c, qx = lx - clamp(lx, -s.w / 2, s.w / 2), qz = lz - clamp(lz, -s.d / 2, s.d / 2); return qx * qx + qz * qz < r * r; });
const blocked = (x, z, r = 0.19) => !roomAt(x, z) || inBox(x, z, r) || inItem(x, z, r);
let grid = null; const GS = 0.1, GW = Math.ceil((B.x1 - B.x0) / GS), GH = Math.ceil((B.z1 - B.z0) / GS);
const cellXZ = (i) => [B.x0 + (i % GW + 0.5) * GS, B.z0 + (Math.floor(i / GW) + 0.5) * GS], cellOf = (x, z) => clamp(Math.floor((z - B.z0) / GS), 0, GH - 1) * GW + clamp(Math.floor((x - B.x0) / GS), 0, GW - 1);
function makeGrid() { if (!grid) { grid = new Uint8Array(GW * GH); for (let i = 0; i < grid.length; i++) { const [x, z] = cellXZ(i); grid[i] = blocked(x, z, 0.2) ? 1 : 0; } keepMain(grid); } return grid; }
// 只留最大的一片連通區域，避免把人放進家具之間的死角
function keepMain(g) {
  const seen = new Int32Array(g.length); let n = 0, best = 0, size = 0;
  for (let a = 0; a < g.length; a++) { if (g[a] || seen[a]) continue; const q = [a]; seen[a] = ++n; for (let k = 0; k < q.length; k++) { const i = q[k], cx = i % GW; for (const j of [cx ? i - 1 : -1, cx < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < g.length && !g[j] && !seen[j]) { seen[j] = n; q.push(j); } } if (q.length > size) { size = q.length; best = n; } }
  for (let i = 0; i < g.length; i++) if (seen[i] !== best) g[i] = 1;
}
// 從目前位置往外找可以走到的格子，回傳最靠近目標的路徑
function route(tx, tz) {
  const g = makeGrid(), from = cellOf(me.x, me.z), prev = new Int32Array(g.length).fill(-1), q = [from]; prev[from] = from; let best = from, bd = 1e9;
  for (let k = 0; k < q.length; k++) { const i = q[k], [x, z] = cellXZ(i), d = (x - tx) ** 2 + (z - tz) ** 2; if (d < bd) { bd = d; best = i; } const cx = i % GW; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const nx = cx + dx, j = i + dx + dz * GW; if (nx < 0 || nx >= GW || j < 0 || j >= g.length || prev[j] >= 0 || g[j]) continue; if (dx && dz && (g[i + dx] || g[i + dz * GW])) continue; prev[j] = i; q.push(j); } }
  const p = []; for (let i = best; i !== from; i = prev[i]) p.unshift(cellXZ(i)); return straighten(p);
}
// 走得直的地方就走直線，不沿著格子走成鋸齒
function straighten(p) {
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04); for (let i = 1; i < n; i++) if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0.185)) return false; return true; };
  const out = []; let from = [me.x, me.z];
  for (let i = 0; i < p.length; i++) if (i === p.length - 1 || !clear(from, p[i + 1])) { out.push(p[i]); from = p[i]; }
  return out;
}
function freeSpot(r) { const g = makeGrid(); let best = null, bd = 1e9; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; for (let i = 0; i < g.length; i++) { if (g[i]) continue; const [x, z] = cellXZ(i); if (roomAt(x, z) !== r) continue; const d = (x - cx) ** 2 + (z - cz) ** 2; if (d < bd) { bd = d; best = [x, z]; } } return best || [cx, cz]; }
// 進房間時，挑最開闊的方向看
const openAt = (a) => { let d = 0; while (d < 7 && !inBox(me.x + Math.sin(a) * d, me.z + Math.cos(a) * d, 0.02)) d += 0.1; return d; };
function lookBest() { let best = 0, bd = -1; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, d = openAt(a); if (d > bd) { bd = d; best = a; } } me.yaw = me.face = best; }
function gotoRoom(id) { room = id; const r = roomById(id); if (mode === 'plan') { orbit.x = (r.x0 + r.x1) / 2; orbit.z = (r.z0 + r.z1) / 2; orbit.dist = clamp(Math.max(r.x1 - r.x0, r.z1 - r.z0) * 2.3, 5, 14); } else { [me.x, me.z] = freeSpot(r); me.path = []; camD = 9; lookBest(); } ui(); draw(); }
// 跟著走的鏡頭固定在人物後方 CAM_D。背後的牆會擋住畫面，所以從那面牆切一刀，刀口後面的牆和家具不畫，地板保留
// camD 是刀口離人物多遠：遇到牆很快靠近，離開牆再慢慢退回
const CAM_D = 3.4, cutPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6), cutPlanes = [cutPlane];
let camD = 9;
const camY = () => clamp(eye() + 0.4 - Math.sin(me.pitch) * CAM_D, 0.4, WALL_H - 0.12);
// 從人物往鏡頭找第一個擋住的東西。看中間和左右兩側共五條線，低頭時鏡頭比較近，所以距離要乘上 cos(pitch)
function camRoom() {
  const dx = Math.sin(me.yaw), dz = Math.cos(me.yaw), h = camY(), far = CAM_D * Math.cos(me.pitch) + 0.15;
  const lintel = (x, z) => lintels.some((l) => x > l.x0 - 0.05 && x < l.x1 + 0.05 && z > l.z0 - 0.05 && z < l.z1 + 0.05); // 人和鏡頭隔著門或開口時，整面牆都切掉
  const leaf = (x, z) => leaves.some(([a, b, u, v, l]) => { const t = clamp((x - a) * u + (z - b) * v, 0, l); return Math.hypot(x - a - u * t, z - b - v * t) < 0.06; });
  const ok = (d) => { const line = tall * 0.5 + (h - tall * 0.5) * d / far; return [0, -0.8, -0.4, 0.4, 0.8].every((k) => { const w = k * Math.min(1, d / 1.6), x = me.x - dx * d + dz * w, z = me.z - dz * d - dx * w; return !inBox(x, z, k ? 0.02 : 0.1) && !lintel(x, z) && !leaf(x, z) && !inItem(x, z, k ? 0.02 : 0.1, Math.min(1.3, line)) && (k || roomAt(x, z)); }); };
  let a = 0.15, b = a; while (b < far && ok(b)) { a = b; b += 0.05; } if (b >= far) return CAM_D;
  for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a;
}
const cuttable = (o) => { if (o !== ceil) for (const m of [o.material].flat()) if (m && m.clippingPlanes !== cutPlanes) { m.clippingPlanes = cutPlanes; m.needsUpdate = true; } };
function camera() {
  cutPlane.constant = 1e6; let shift = 0;
  if (mode === 'plan') { const { yaw, pitch, dist, x, z } = orbit; cam.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(x, 0, z); }
  else {
    const dx = Math.sin(me.yaw), dz = Math.cos(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
    if (mode === 'first') { const y = eye(); cam.position.set(me.x, y, me.z); cam.lookAt(me.x + dx * cp, y + sp, me.z + dz * cp); }
    else {
      cam.position.set(me.x - dx * CAM_D * cp, camY(), me.z - dz * CAM_D * cp); cam.lookAt(me.x + dx * 1.2, eye() * 0.66 + sp * 1.2, me.z + dz * 1.2);
      if (camD < CAM_D) { cutPlane.normal.set(dx, 0, dz); cutPlane.constant = camD - me.x * dx - me.z * dz; gFull.traverse(cuttable); gItems.traverse(cuttable); }
      for (const it of state.items) if (it.type === 'pendant') meshes.get(it.id).visible = (it.x - me.x) * dx + (it.z - me.z) * dz > 0; // 人物背後的吊燈會擋住鏡頭
      shift = 0.26 * clamp((cam.aspect - 0.6) / 0.9, 0, 1); // 人物偏左，不擋住正前方；直式畫面留在中間
    }
  }
  const film = shift * cam.getFilmWidth() * Math.tan(cam.fov * R / 2) * cam.aspect; if (Math.abs(film - cam.filmOffset) > 1e-6) { cam.filmOffset = film; cam.updateProjectionMatrix(); }
  const goal = mode !== 'plan' && me.path.at(-1); dest.visible = !!goal; if (goal) dest.position.set(goal[0], 0.03, goal[1]); // 要走去的位置
  person.scale.setScalar(tall / 1.75); person.position.set(me.x, 0, me.z); person.rotation.y = me.face;
  pose(me.walk * 7.2, me.amp);
}
function setMode(m) {
  const enter = mode === 'plan'; if (m !== mode) tape = []; mode = m; camD = 9; const plan = m === 'plan'; gLow.visible = plan; gFull.visible = !plan; sky.visible = !plan;
  cam.fov = plan ? 42 : m === 'first' ? 68 : 62; person.visible = m === 'third';
  for (const it of state.items) meshes.get(it.id).visible = !(plan && CATALOG[it.type].high);
  if (!plan && blocked(me.x, me.z)) { [me.x, me.z] = freeSpot(roomById(room)); lookBest(); }
  else if (!plan && enter && openAt(me.yaw) < 2) lookBest(); // 剛走進屋內時不要正對著牆
  resize(); setTime(hour); mark(); ui();
}
function background() { const c = getComputedStyle(view).backgroundColor; scene.background = new THREE.Color(c); draw(); }

/* ── 標籤 ─────────────────────────────── */
let labels = []; const tags = $('tags'), v3 = new THREE.Vector3();
const m2 = (r) => (r.x1 - r.x0) * (r.z1 - r.z0);
function paintTags() {
  const W = view.clientWidth, H = view.clientHeight, list = [...labels];
  if (mode === 'plan' && showDims) for (const r of rooms) list.push({ x: (r.x0 + r.x1) / 2, y: 0.1, z: (r.z0 + r.z1) / 2, t: r.name, s: `${(r.x1 - r.x0).toFixed(1)} × ${(r.z1 - r.z0).toFixed(1)} m`, c: 'room' });
  while (tags.children.length > list.length) tags.lastChild.remove(); while (tags.children.length < list.length) tags.append(document.createElement('span'));
  const small = orbit.dist > C.size * 1.2 && W < 700;
  list.forEach((l, i) => { const e = tags.children[i]; v3.set(l.x, l.y, l.z).project(cam); const key = l.t + (l.s || ''); if (e.dataset.k !== key) { e.dataset.k = key; e.replaceChildren(l.t); if (l.s) { const q = document.createElement('small'); q.textContent = l.s; e.append(q); } } e.className = l.c + (small ? ' tiny' : ''); e.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; e.hidden = v3.z > 1; });
}
const mini = $('mini');
function paintMini() {
  mini.hidden = mode === 'plan'; if (mini.hidden) return; const g = mini.getContext('2d'), k = Math.min(mini.width / (B.x1 - B.x0 + 0.6), mini.height / (B.z1 - B.z0 + 0.6)), st = getComputedStyle(mini);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, mini.width, mini.height); g.setTransform(k, 0, 0, k, (0.3 - B.x0) * k, (0.3 - B.z0) * k); g.fillStyle = st.color; g.globalAlpha = 0.18; for (const it of state.items) if (bulky(it)) { const b = boxOf(it); g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); } g.globalAlpha = 0.85; for (const s of solids) g.fillRect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0); g.globalAlpha = 1;
  g.fillStyle = '#d9682b'; g.beginPath(); g.moveTo(me.x, me.z); g.arc(me.x, me.z, 1.1, Math.PI / 2 - me.yaw - 0.45, Math.PI / 2 - me.yaw + 0.45); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(me.x, me.z, 0.24, 0, 7); g.fill();
}

/* ── 動作：點和拖要做什麼 ─────────────────────── */
// 平面預設選家具，走進屋內預設走路；兩邊各自記住上次選的動作
const tools = { plan: 'pick', walk: 'walk' }, side = () => (mode === 'plan' ? 'plan' : 'walk'), tool = () => tools[side()];
const HELP = {
  plan: { walk: tr('點一個位置，從那裡開始走'), pick: tr('點家具選取，再拖曳移動。拖空白處旋轉，滾輪縮放'), move: tr('按住家具拖曳。拖空白處旋轉，滾輪縮放'), measure: tr('點兩個位置，量中間的水平距離') },
  walk: { walk: tr('點哪裡就走到哪裡。拖曳轉頭，或用 W A S D'), pick: tr('點家具，改尺寸、顏色或移除。拖曳轉頭'), move: tr('按住家具拖曳。拖空白處轉頭'), measure: tr('點兩個位置量距離。拖曳轉頭') },
};
let tape = []; // 量距離點過的位置
function setTool(t) { tools[side()] = t; tape = []; if (t === 'walk' || t === 'measure') selected = null; mark(); ui(); if (matchMedia('(pointer: coarse)').matches) say(HELP[side()][t]); }
document.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
function measureTo(p) { if (tape.length > 1) tape = []; tape.push(mode === 'plan' ? new THREE.Vector3(p.x, 0.05, p.z) : p.clone()); mark(); }
// 從平面點一個位置走進去：找最近、站得下的地方
function enterAt(x, z) { const g = makeGrid(); let best = null, bd = 1e9; for (let i = 0; i < g.length; i++) { if (g[i]) continue; const [a, b] = cellXZ(i), d = (a - x) ** 2 + (b - z) ** 2; if (d < bd && roomAt(a, b)) { bd = d; best = [a, b]; } } if (!best) return; [me.x, me.z] = best; me.path = []; room = roomAt(...best).id; tools.walk = 'walk'; setMode('third'); }
// 走進屋內搬家具：掛畫和窗簾沿著牆滑動，其他家具照畫面上的拖曳方向在地板上移動
const alongWall = (it) => CATALOG[it.type].wall || it.type === 'curtain';
function dragInside(e, d, it) {
  if (alongWall(it)) {
    const nx = Math.sin(it.r * R), nz = Math.cos(it.r * R), wall = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(nx, 0, nz), new THREE.Vector3(d.ix, 0, d.iz));
    const p = hitPlane(d.sx, d.sy, wall), q = hitPlane(e.clientX, e.clientY, wall); if (!p || !q) return null; const s = clamp((q.x - p.x) * nz - (q.z - p.z) * nx, -6, 6); return [d.ix + s * nz, d.iz - s * nx];
  }
  const far = Math.max(0.6, Math.hypot(d.ix - cam.position.x, d.iz - cam.position.z)), k = 2 * Math.tan(cam.fov * R / 2) * far / view.clientHeight, a = Math.sin(me.yaw), b = Math.cos(me.yaw);
  const right = clamp((e.clientX - d.sx) * k, -6, 6), ahead = clamp((d.sy - e.clientY) * k / clamp(cam.position.y / Math.hypot(far, cam.position.y), 0.35, 1), -6, 6);
  return [d.ix - b * right + a * ahead, d.iz + a * right + b * ahead];
}

/* ── 操作 ─────────────────────────────── */
const keys = new Set(), ptr = new Map(), ray = new THREE.Raycaster(), stick = { x: 0, y: 0 };
let drag = null;
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', (e) => {
  if (typing(e) || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? fwd() : back(); return; } if (e.metaKey || e.ctrlKey) return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { if (/BUTTON|INPUT/.test(e.target.tagName) && k.startsWith('arrow')) return; keys.add(k); me.path = []; e.preventDefault(); draw(); }
  if (k === '1') setMode('plan'); if (k === '2') setMode('third'); if (k === '3') setMode('first');
  const it = item(selected); if (it) { if (k === 'r') turn(e.shiftKey ? 15 : 90); if (k === 'delete' || k === 'backspace') removeItem(it.id); if (k === 'escape') select(null); }
  else if (k === 'escape') { if (tape.length) { tape = []; mark(); } else setTool(mode === 'plan' ? 'pick' : 'walk'); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
function pick(e) { const b = view.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const o = [gItems, gFloor, mode === 'plan' ? gLow : gFull]; const h = ray.intersectObjects(o, true).filter((q) => { let p = q.object; while (p) { if (!p.visible) return false; p = p.parent; } return q.object.material !== glass && (o.at(1) === q.object.parent || cutPlane.distanceToPoint(q.point) >= 0); })[0]; return h && { p: h.point, item: h.object.userData.item, room: h.object.userData.room }; }
const hitPlane = (x, y, pl) => { const b = view.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); return ray.ray.intersectPlane(pl, new THREE.Vector3()); };
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ground = (e) => hitPlane(e.clientX, e.clientY, plane);
const cv = $('c');
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size > 1) { if (drag && drag.before && drag.moved) { state = JSON.parse(drag.before); applyAll(); } drag = null; return; }
  const h = pick(e); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, hit: h, moved: false, pan: e.button === 2 || e.shiftKey };
  if (h && h.item && !drag.pan && (tool() === 'move' || (mode === 'plan' && tool() === 'pick' && h.item === selected))) {
    const g = mode === 'plan' ? ground(e) : h.p, it = item(h.item); if (!g) return;
    if (selected !== it.id) { selected = it.id; tab = CATALOG[it.type].wall ? 'art' : 'items'; mark(); ui(); }
    Object.assign(drag, { item: it.id, ix: it.x, iz: it.z, ox: it.x - g.x, oz: it.z - g.z, before: snap() });
  }
});
cv.addEventListener('pointermove', (e) => {
  const o = ptr.get(e.pointerId); if (!o) return; const two = ptr.size === 2 && [...ptr.values()], d0 = two && Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y); const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
  const pan = (x, y) => { const k = orbit.dist / view.clientHeight * 0.8, c = Math.cos(orbit.yaw), s = Math.sin(orbit.yaw); orbit.x = clamp(orbit.x - (x * c + y * s) * k, B.x0, B.x1); orbit.z = clamp(orbit.z - (y * c - x * s) * k, B.z0, B.z1); };
  if (two) { if (mode === 'plan') { orbit.dist = clamp(orbit.dist * d0 / Math.max(20, Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y)), 3, C.size * 3); pan(dx / 2, dy / 2); draw(); } return; }
  if (!drag) return; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true; if (!drag.moved) return;
  if (drag.item) { const it = item(drag.item), plan = mode === 'plan', g = plan && ground(e), to = it && (g ? [g.x + drag.ox, g.z + drag.oz] : !plan && dragInside(e, drag, it)); if (!to) return; const q = (v) => (!plan && alongWall(it) ? v : Math.round(v * 20) / 20); it.x = +clamp(q(to[0]), B.x0, B.x1).toFixed(3); it.z = +clamp(q(to[1]), B.z0, B.z1).toFixed(3); hug(it); placeMesh(it); mark(); shadows(); grid = null; status(); }
  else if (mode === 'plan') { if (drag.pan) pan(dx, dy); else { orbit.yaw -= dx * 0.006; orbit.pitch = clamp(orbit.pitch + dy * 0.005, 0.3, 1.565); } draw(); }
  else { me.yaw += dx * 0.0045; me.pitch = clamp(me.pitch + dy * 0.0035, -1.1, 0.9); draw(); }
});
// 靠近牆 12 公分內就貼齊
function hug(it) { if (!bulky(it)) return; const b = boxOf(it); for (const s of solids) { if (b.z0 < s.z1 && b.z1 > s.z0 && s.z1 - s.z0 > 0.3) { if (Math.abs(b.x0 - s.x1) < 0.12) { it.x += s.x1 + 0.01 - b.x0; break; } if (Math.abs(b.x1 - s.x0) < 0.12) { it.x += s.x0 - 0.01 - b.x1; break; } } } for (const s of solids) { if (b.x0 < s.x1 && b.x1 > s.x0 && s.x1 - s.x0 > 0.3) { if (Math.abs(b.z0 - s.z1) < 0.12) { it.z += s.z1 + 0.01 - b.z0; break; } if (Math.abs(b.z1 - s.z0) < 0.12) { it.z += s.z0 - 0.01 - b.z1; break; } } } }
function up(e) {
  ptr.delete(e.pointerId); const d = drag; drag = null; if (!d) return;
  if (d.item && d.moved) { remember(d.before); grid = null; paintAO(); store.set('draft', state); setTime(hour); ui(); return; }
  if (d.moved || e.type === 'pointercancel') return; const h = d.hit;
  const t = tool(); if (d.item && t === 'move') return; // 按下時已經選取
  if (t === 'measure') { if (h) measureTo(h.p); return; }
  if (t === 'walk') { if (selected) select(null); if (!h) return; if (mode === 'plan') enterAt(h.p.x, h.p.z); else { me.path = route(h.p.x, h.p.z); draw(); } return; }
  if (h && h.item) { select(h.item); return; } if (selected) { select(null); return; }
  if (mode === 'plan' && h && h.room) { room = h.room; ui(); }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'plan') orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 3, C.size * 3); draw(); }, { passive: false });
const joy = $('joy'); const setStick = (e) => { const b = joy.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; joy.firstElementChild.style.transform = `translate(${stick.x * 28}px,${stick.y * 28}px)`; me.path = []; draw(); };
joy.addEventListener('pointerdown', (e) => { joy.setPointerCapture(e.pointerId); setStick(e); }); joy.addEventListener('pointermove', (e) => { if (joy.hasPointerCapture(e.pointerId)) setStick(e); });
for (const t of ['pointerup', 'pointercancel']) joy.addEventListener(t, () => { stick.x = stick.y = 0; joy.firstElementChild.style.transform = ''; });
function step(dt) {
  let f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - stick.y, s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + stick.x; const turnK = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0);
  if (mode === 'plan') { if (f || s || turnK) { const k = dt * orbit.dist * 0.5, c = Math.cos(orbit.yaw), n = Math.sin(orbit.yaw); s -= turnK; orbit.x = clamp(orbit.x + (s * c - f * n) * k, B.x0, B.x1); orbit.z = clamp(orbit.z + (-s * n - f * c) * k, B.z0, B.z1); draw(); } return; }
  if (turnK) { me.yaw += turnK * dt * 1.9; draw(); } let vx = 0, vz = 0, reach = 9; const was = me.moving;
  if (Math.abs(f) + Math.abs(s) > 0.08) { const a = Math.sin(me.yaw), b = Math.cos(me.yaw); vx = a * f - b * s; vz = b * f + a * s; const l = Math.max(1, Math.hypot(vx, vz)); vx /= l; vz /= l; }
  else { while (me.path.length && Math.hypot(me.path[0][0] - me.x, me.path[0][1] - me.z) < 0.01) me.path.shift(); if (me.path.length) { const [tx, tz] = me.path[0], dx = tx - me.x, dz = tz - me.z, l = Math.hypot(dx, dz); reach = l; vx = dx / l; vz = dz / l; let da = Math.atan2(vx, vz) - me.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); me.yaw += da * Math.min(1, dt * 2.4); } }
  me.moving = !!(vx || vz); if (me.moving) { const v = Math.min(1.45 * dt, reach), ox = me.x, oz = me.z, nx = me.x + vx * v, nz = me.z + vz * v, stuck = blocked(me.x, me.z, 0.17); if (stuck || !blocked(nx, me.z, 0.17)) me.x = nx; if (stuck || !blocked(me.x, nz, 0.17)) me.z = nz; me.stall = Math.hypot(me.x - ox, me.z - oz) < v * 0.05 ? me.stall + dt : 0; if (me.stall > 0.3) me.path = []; let da = Math.atan2(vx, vz) - me.face; da = Math.atan2(Math.sin(da), Math.cos(da)); me.face += da * Math.min(1, dt * 11); me.walk += dt; const r = roomAt(me.x, me.z); if (r && r.id !== room) { room = r.id; ui(); } if (mode === 'third') renderer.shadowMap.needsUpdate = true; draw(); } else if (was) draw();
  if (me.moving || me.amp) { me.amp += ((me.moving ? 1 : 0) - me.amp) * Math.min(1, dt * 10); if (!me.moving && me.amp < 0.01) me.amp = 0; if (mode === 'third') renderer.shadowMap.needsUpdate = true; draw(); }
  if (mode === 'third') { const t = camRoom(), from = Math.min(camD, CAM_D), n = Math.abs(t - from) < 0.002 || camD === 9 ? t : from + (t - from) * Math.min(1, dt * (t < from ? 18 : 5)); if (n !== camD) { camD = n; draw(); } }
}

/* ── 編輯 ─────────────────────────────── */
function select(id) { selected = id; const it = item(id); if (it) { tab = CATALOG[it.type].wall ? 'art' : 'items'; const r = roomAt(it.x, it.z); if (r) room = r.id; if (tool() !== 'move') document.body.classList.remove('closed'); } mark(); ui(); }
const one = (id, fn) => commit(() => fn(item(id)), () => { rebuild(item(id)); grid = null; paintAO(); mark(); setTime(hour); });
const turn = (a) => one(selected, (it) => { it.r = ((it.r + a + 180) % 360 + 360) % 360 - 180; hug(it); });
function removeItem(id) { commit(() => { state.items = state.items.filter((i) => i.id !== id); if (selected === id) selected = null; }); }
function clearItems() { const n = state.items.length; commit(() => { state.items = []; selected = null; }); say(tr`已移除全屋 ${n} 件，按復原可以找回`); }
// 換回目前風格的預設擺設；牆色、地板和自己上傳的圖都保留
function loadDefaults() { commit(() => { const own = state.items.filter((i) => i.img); state.items = [...styleState(state.style).items, ...own.map((u) => ({ ...u, id: nextId++ }))]; selected = null; }); say(tr`已載入${STYLES[state.style].name}風格的預設家具，按復原可以回到剛才的配置`); }
function addItem(type, o = {}) {
  const r = roomById(room), c = CATALOG[type]; const it = { type, r: 0, x: 0, z: 0, ...o, id: nextId++ };
  if (c.wall) Object.assign(it, wallSpot(r, it)); else { const [x, z] = spotFor(r, it); it.x = x; it.z = z; }
  commit(() => state.items.push(it), () => { rebuild(it); grid = null; paintAO(); setTime(hour); }); select(it.id); if (c.wall) lookAt(it); const bad = problem(it); say(bad ? tr`${c.name}放進${r.name}了，但${bad}，請拖到別處` : tr`已把${c.name}放進${r.name}`);
}
function spotFor(r, it) { let best = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2], bs = 1e9; for (let x = r.x0 + 0.2; x < r.x1; x += 0.1) for (let z = r.z0 + 0.2; z < r.z1; z += 0.1) { it.x = x; it.z = z; if (problem(it)) continue; const d = Math.hypot(x - (r.x0 + r.x1) / 2, z - (r.z0 + r.z1) / 2); if (d < bs) { bs = d; best = [+x.toFixed(2), +z.toFixed(2)]; } } return best; }
// 找一面沒有門窗、也沒有其他掛畫的牆
function wallSpot(r, it) {
  const w = it.w || CATALOG.art.w, cand = [];
  for (const wl of walls) { const horiz = wl.a[1] === wl.b[1], f = horiz ? wl.a[1] : wl.a[0], s0 = horiz ? wl.a[0] : wl.a[1], off = wl.t / 2 + 0.014; const [lo, hi, n0, n1] = horiz ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1]; const at = Math.abs(f - n0) < 0.01 ? 1 : Math.abs(f - n1) < 0.01 ? -1 : 0; if (!at) continue;
    for (let s = lo + w / 2 + 0.15; s <= hi - w / 2 - 0.15; s += 0.1) { if (s - w / 2 < s0 || s + w / 2 > (horiz ? wl.b[0] : wl.b[1])) continue; if (wl.openings.some((o) => s + w / 2 > s0 + o.at - 0.05 && s - w / 2 < s0 + o.at + o.w + 0.05)) continue; const p = horiz ? { x: s, z: f + at * off, r: at > 0 ? 0 : 180 } : { x: f + at * off, z: s, r: at > 0 ? 90 : -90 }; const b = { x0: p.x - (horiz ? w / 2 : 0.3), x1: p.x + (horiz ? w / 2 : 0.3), z0: p.z - (horiz ? 0.3 : w / 2), z1: p.z + (horiz ? 0.3 : w / 2) }; if (state.items.some((o) => (CATALOG[o.type].wall || o.type === 'tv' || sizeOf(o).h > 1.25 && bulky(o)) && hits(b, boxOf(o)))) continue; cand.push([Math.abs(s - (lo + hi) / 2) - (hi - lo) * 0.2, p]); } }
  cand.sort((a, b) => a[0] - b[0]); return cand.length ? cand[0][1] : { x: (r.x0 + r.x1) / 2, z: r.z0 + 0.08, r: 0 };
}
function lookAt(it) { const r = roomAt(it.x + Math.sin(it.r * R) * 0.3, it.z + Math.cos(it.r * R) * 0.3); if (r) room = r.id; let p = null; for (let d = 2.4; d > 0.4 && !p; d -= 0.1) { const x = it.x + Math.sin(it.r * R) * d, z = it.z + Math.cos(it.r * R) * d; if (roomAt(x, z) && !inBox(x, z, 0.2)) p = [x, z]; } if (p) { setMode('first'); [me.x, me.z] = p; me.path = []; me.yaw = me.face = Math.atan2(it.x - me.x, it.z - me.z); me.pitch = -0.03; draw(); } }

/* ── 介面 ─────────────────────────────── */
const PAINT = ['#f1ece2', '#ffffff', '#e2d3bb', '#d8b9a0', '#b9674a', '#c9d3c4', '#7d9480', '#1f5d57', '#bfd0d8', '#55758a', '#e6c15c', '#4a4744'];
const CLOTH = ['#cfc6b6', '#f0ebe0', '#8c9a7b', '#1f6b52', '#6f8086', '#2f4a63', '#b5602f', '#c98a1b', '#8f3f3a', '#3b3a38'];
const swatch = (list, cur, act, label) => `<div class="sw" role="group" aria-label="${label}">${list.map((c) => `<button data-${act}="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${cur === c}"></button>`).join('')}<label class="pickc" title="${tr('自訂顏色')}"><input type="color" id="${act}-custom" data-custom="${act}" value="${cur || '#cfc6b6'}" aria-label="${tr('自訂顏色')}"></label></div>`;
const cm = (v) => Math.round(v * 100);
function editor(it) {
  const c = CATALOG[it.type], s = sizeOf(it), bad = problem(it);
  return `<div class="edit"><header><b>${c.name}</b><button data-do="unselect">${tr('完成')}</button></header><p id="fit" class="${bad ? 'bad' : ''}">${bad || ((mode === 'plan' || tool() === 'move') && bulky(it) ? tr('拖曳移動，圖上會標出和四周的距離') : c.wall ? tr('在下方換圖或改尺寸') : tr('選「搬家具」就能直接拖曳'))}</p>
  <div class="dims">${[['w', tr('寬')], ['d', tr('深')], ['h', tr('高')]].filter(([k]) => !(c.wall && k === 'd') && !(c.flat && !c.wall && k === 'h')).map(([k, n]) => `<label>${n}<input id="dim-${k}" data-dim="${k}" type="number" inputmode="numeric" min="10" max="600" value="${cm(s[k])}"><i>cm</i></label>`).join('')}</div>
  ${it.type === 'art' ? '' : swatch(CLOTH, it.color, 'tint', tr('家具顏色'))}
  <div class="row">${c.wall ? '' : `<button data-do="turn">${tr('轉 90°')}</button><button data-do="turn15">${tr('轉 15°')}</button>`}<button data-do="copy">${tr('再放一個')}</button><button data-do="remove">${tr('移除')}</button></div></div>`;
}
function ui() {
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode)); document.body.dataset.mode = mode;
  document.querySelectorAll('[data-who]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.who === who));
  document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === tool())); cv.style.cursor = { walk: 'pointer', pick: 'default', move: 'grab', measure: 'crosshair' }[tool()];
  const hold = tool() === 'move' && item(selected); $('held').hidden = !hold; $('help').hidden = !!hold; $('help').textContent = HELP[side()][tool()]; if (hold) { $('held').firstElementChild.textContent = CATALOG[hold.type].name; $('held').querySelector('[data-do=turn]').hidden = !!CATALOG[hold.type].wall; }
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab)); $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  $('styles').innerHTML = Object.entries(STYLES).map(([k, s]) => `<button data-style="${k}" aria-pressed="${k === state.style}"><span>${[s.wall, FLOOR_COLORS[s.floor], s.fabric, s.fabric2, s.accent].map((c) => `<i style="background:${c}"></i>`).join('')}</span>${s.name}</button>`).join('');
  $('room').value = room; const r = roomById(room), here = state.items.filter((i) => roomAt(clamp(i.x + Math.sin(i.r * R) * 0.12, B.x0, B.x1 - 0.01), clamp(i.z + Math.cos(i.r * R) * 0.12, B.z0, B.z1 - 0.01)) === r), it = item(selected);
  $('area').textContent = area(m2(r));
  const line = (i) => { const s = sizeOf(i), c = CATALOG[i.type]; return `<li><button data-pick="${i.id}" aria-pressed="${i.id === selected}"><b>${i.type === 'art' ? tr`${c.name}：${i.img ? tr('自己的圖') : ARTS[i.art]}` : c.name}</b><small>${cm(s.w)} × ${cm(c.wall ? s.h : s.d)} cm</small></button><button class="x" data-del="${i.id}" aria-label="${tr`移除${c.name}`}">×</button></li>`; };
  const empty = !state.items.length, starter = `<div class="starter"><b>${tr('房子是空的')}</b><p>${tr('先載入一套預設家具，再慢慢改成自己的。每種風格的擺法不同，在畫面下方換風格也會換一套。')}</p><button data-do="defaults">${tr('載入預設家具')}</button></div>`;
  let h = '';
  if (tab === 'items') h = (it && it.type !== 'art' ? editor(it) : '') + (empty ? starter : `<ul class="list">${here.filter((i) => i.type !== 'art').map(line).join('') || `<li class="none">${tr('這個空間還沒有家具，到「家具」加一件。')}</li>`}</ul><button class="wide" data-do="defaults">${tr('載入預設家具（全屋）')}</button><button class="wide danger" data-do="clear">${tr`移除全部家具（全屋 ${state.items.length} 件）`}</button>`);
  if (tab === 'add') { const by = {}; for (const [k, c] of Object.entries(CATALOG)) if (k !== 'art') (by[c.group] ||= []).push([k, c]); h = (empty ? starter : '') + `<p class="hint">${tr`點一下就放進${r.name}，之後可以改成你想買的尺寸。`}</p>` + Object.entries(by).map(([g, l]) => `<h3>${g}</h3><div class="cat">${l.map(([k, c]) => `<button data-add="${k}"><b>${c.name}</b><small>${cm(c.w)} × ${cm(c.d)}</small></button>`).join('')}</div>`).join(''); }
  if (tab === 'art') h = (it && it.type === 'art' ? editor(it) : '') + `<p class="hint">${it && it.type === 'art' ? tr('點一張圖，換掉選取的畫。') : tr`點一張圖，掛到${r.name}牆上。`}</p><div class="arts">${Object.entries(ARTS).map(([k, n]) => `<button data-art="${k}"><canvas width="120" height="90" data-draw="${k}"></canvas>${n}</button>`).join('')}<label class="up"><input type="file" id="upload" accept="image/*"><span>${tr('用自己的圖')}</span></label></div><ul class="list">${here.filter((i) => i.type === 'art').map(line).join('')}</ul>`;
  if (tab === 'color') h = `<h3>${tr`${r.name}的牆`}</h3>${swatch(PAINT, state.walls[room], 'paint', tr('牆面顏色'))}<button class="wide" data-do="paintall">${tr('全室內都用這個牆色')}</button><h3>${tr`${r.name}的地板`}</h3><div class="floors">${Object.entries(FLOOR_NAMES).map(([k, n]) => `<button data-floor="${k}" aria-pressed="${state.floors[room] === k}"><i style="background:${FLOOR_COLORS[k]}"></i>${n}</button>`).join('')}</div>`;
  const y = $('pane').scrollTop; $('pane').innerHTML = h; $('pane').scrollTop = it && tab !== 'add' ? 0 : y;
  $('pane').querySelectorAll('[data-draw]').forEach((c) => drawArt(c.getContext('2d'), 120, 90, c.dataset.draw)); status();
}
// 有房間走不進去（通道窄於 40 公分）時提醒
function unreachable() { const g = makeGrid(), ok = new Set(); for (let i = 0; i < g.length; i++) if (!g[i]) { const q = roomAt(...cellXZ(i)); if (q) ok.add(q.id); } return rooms.filter((q) => !ok.has(q.id)).map((q) => q.name); }
function status() { const no = unreachable(); $('warn').hidden = !no.length; $('warn').textContent = no.length ? tr`家具擋住通道，走不進${no.join(AND)}` : ''; const it = item(selected), f = $('fit'); if (it && f && bulky(it)) { const bad = problem(it); f.className = bad ? 'bad' : ''; f.textContent = bad || (mode === 'plan' || tool() === 'move' ? tr('拖曳移動，圖上會標出和四周的距離') : tr('選「搬家具」就能直接拖曳')); } }
let sayT; function say(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('toast').classList.remove('on'), 2800); }
$('room').innerHTML = rooms.map((r) => `<option value="${r.id}">${r.name}</option>`).join('');
const sumM2 = (list) => list.reduce((a, r) => a + m2(r), 0), outdoor = rooms.filter((r) => r.outdoor);
const total = area(sumM2(indoor)), extra = outdoor.map((r) => r.name).join(AND);
$('total').textContent = en ? `Total ${total}${extra ? `, plus ${extra} ${sumM2(outdoor).toFixed(1)} m²` : ''}` : `全室 ${total}${extra ? `（${extra}另計 ${(sumM2(outdoor) * 0.3025).toFixed(1)} 坪）` : ''}`;
$('room').onchange = (e) => { selected = null; mark(); gotoRoom(e.target.value); };
$('time').value = hour; $('time').oninput = (e) => { setTime(+e.target.value); const h = Math.floor(hour); $('clock').textContent = `${h}:${hour % 1 ? '30' : '00'}`; };
$('undo').onclick = back; $('redo').onclick = fwd;
document.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => { setWho(b.dataset.who); store.set('person', who); ui(); }));
$('tall').value = $('tallv').textContent = Math.round(tall * 100); $('tall').oninput = (e) => { tall = +e.target.value / 100; $('tallv').textContent = e.target.value; store.set('height', +e.target.value); draw(); };
$('dims').onclick = (e) => { showDims = !showDims; e.currentTarget.setAttribute('aria-pressed', showDims); draw(); };
$('top').onclick = () => { if (mode !== 'plan') setMode('plan'); const flat = orbit.pitch > 1.5; Object.assign(orbit, flat ? { yaw: homeYaw(), pitch: 0.98 } : { yaw: portrait() ? Math.PI / 2 : 0, pitch: 1.565 }, { x: C.x, z: C.z, dist: fitDist() }); draw(); };
$('fold').onclick = () => { document.body.classList.toggle('closed'); resize(); };
document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => setMode(b.dataset.mode))); document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; ui(); }));
$('styles').onclick = (e) => { const b = e.target.closest('[data-style]'); if (!b) return; const uploads = state.items.filter((i) => i.img); commit(() => { state = styleState(b.dataset.style); selected = null; for (const u of uploads) state.items.push({ ...u, id: nextId++ }); }); say(tr`換成${STYLES[state.style].name}風格，按復原可以回到剛才的配置`); };
const tint = (c) => one(selected, (it) => { it.color = c; }), paint = (c) => commit(() => { state.walls[room] = c; }, applyColors);
$('pane').onclick = $('held').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, it = item(selected);
  if (d.pick) { select(+d.pick); const p = item(+d.pick); if (p.type === 'art') lookAt(p); } if (d.del) removeItem(+d.del); if (d.add) addItem(d.add); if (d.tint) tint(d.tint); if (d.paint) paint(d.paint);
  if (d.floor) commit(() => { state.floors[room] = d.floor; }, applyColors);
  if (d.art) { if (it && it.type === 'art') one(it.id, (q) => { q.art = d.art; delete q.img; }); else addItem('art', { art: d.art }); }
  if (d.do === 'unselect') select(null); if (d.do === 'turn') turn(90); if (d.do === 'turn15') turn(15); if (d.do === 'remove') removeItem(it.id); if (d.do === 'copy') { const { id, x, z, r, ...o } = it; addItem(it.type, { ...o, r }); }
  if (d.do === 'clear') clearItems(); if (d.do === 'defaults') loadDefaults();
  if (d.do === 'paintall') commit(() => { for (const q of indoor) state.walls[q.id] = state.walls[room]; }, applyColors);
};
$('pane').onchange = (e) => {
  const t = e.target; if (t.dataset.dim && selected) { const v = clamp((+t.value || 0) / 100, 0.1, 6); one(selected, (it) => { it[t.dataset.dim] = v; }); } if (t.dataset.custom === 'tint') tint(t.value); if (t.dataset.custom === 'paint') paint(t.value);
  if (t.id === 'upload' && t.files[0]) { const im = new Image(), url = URL.createObjectURL(t.files[0]); im.onerror = () => say(tr('這個檔案打不開，請換一張圖片')); im.onload = () => { const k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); const img = c.toDataURL('image/jpeg', 0.82), ratio = c.width / c.height, it = item(selected), size = ratio > 1 ? { w: 0.9, h: +(0.9 / ratio).toFixed(2) } : { h: 0.9, w: +(0.9 * ratio).toFixed(2) }; if (it && it.type === 'art') one(it.id, (q) => Object.assign(q, { img }, size)); else addItem('art', { img, ...size }); }; im.src = url; }
};
/* 存檔與匯出 */
const box = $('saves');
const saves = () => store.get('saves', []);
let savesBefore = null; // 刪除或覆蓋前的清單，讓面板裡的「復原」用
function listSaves(msg = '', before = null) {
  savesBefore = before; $('savemsg').hidden = !msg; $('savemsg').firstElementChild.textContent = msg; $('saveundo').hidden = !before;
  const when = (t) => { const d = new Date(t); return `${en ? ', ' : '，'}${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  $('savelist').innerHTML = saves().map((s, i) => { const n = esc(s.name); return `<li><div class="ver"><b title="${n}">${n}</b><small>${esc((STYLES[s.state.style] || {}).name || '')}${en ? ', ' : '，'}${tr`${s.state.items.length} 件`}${s.at ? when(s.at) : ''}</small></div><button data-load="${i}" aria-label="${tr`載入${n}`}">${tr('載入')}</button><button data-over="${i}" aria-label="${tr`用目前配置覆蓋${n}`}">${tr('覆蓋')}</button><button class="x" data-drop="${i}" aria-label="${tr`刪除${n}`}">×</button></li>`; }).join('') || `<li class="none">${tr('還沒有存檔。取個名字，按「新增存檔」。')}</li>`;
}
// 名稱重複時加上 (2)、(3)
function freeName(name) { const used = new Set(saves().map((s) => s.name)); let n = name; for (let i = 2; used.has(n); i++) n = `${name} (${i})`; return n; }
const suggest = () => { $('name').value = freeName(`${STYLES[state.style].name} ${new Date().getMonth() + 1}/${new Date().getDate()}`); };
const version = (name) => ({ name, at: Date.now(), state: JSON.parse(snap()) });
const FULL = tr('瀏覽器空間不足，沒有存成功。請刪除舊存檔，或改用「複製目前配置」');
$('save').onclick = () => { listSaves(); suggest(); $('layout').value = ''; box.showModal(); };
$('saveform').onsubmit = (e) => { e.preventDefault(); const name = freeName($('name').value.trim() || tr('未命名')); if (store.set('saves', [version(name), ...saves()])) { listSaves(tr`已存成「${name}」`); suggest(); } else listSaves(FULL); };
$('savelist').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, l = saves(), old = saves(), s = l[d.load ?? d.over ?? d.drop]; if (!s) return;
  if (d.load) { replaceState(JSON.stringify(s.state)); box.close(); say(tr`已載入「${s.name}」，按復原可以回到剛才的配置`); }
  if (d.over) { l[d.over] = version(s.name); if (store.set('saves', l)) listSaves(tr`已用目前配置覆蓋「${s.name}」`, old); else listSaves(FULL); }
  if (d.drop) { l.splice(+d.drop, 1); store.set('saves', l); listSaves(tr`已刪除「${s.name}」`, old); }
};
$('saveundo').onclick = () => { if (savesBefore) listSaves(store.set('saves', savesBefore) ? tr('已復原') : FULL); };
$('copy').onclick = async () => { const t = JSON.stringify(state); try { await navigator.clipboard.writeText(t); say(tr('配置已複製')); } catch { $('layout').value = t; $('layout').select(); } };
$('paste').onclick = () => { try { const s = JSON.parse($('layout').value); if (!STYLES[s.style] || !Array.isArray(s.items)) throw 0; const hex = (c) => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c); const num = (v) => typeof v === 'number' && isFinite(v); s.items = s.items.filter((i) => CATALOG[i.type] && num(i.x) && num(i.z) && num(i.r)).map((i, n) => { const o = { type: i.type, x: i.x, z: i.z, r: i.r, id: n + 1 }; for (const k of ['w', 'd', 'h', 'y']) if (num(i[k])) o[k] = clamp(i[k], 0.05, 6); if (hex(i.color)) o.color = i.color; if (i.type === 'art') o.art = ARTS[i.art] ? i.art : 'sun'; if (['round', 'oval'].includes(i.form)) o.form = i.form; if (typeof i.img === 'string' && i.img.startsWith('data:image/')) o.img = i.img; return o; }); const base = styleState(s.style); for (const r of rooms) { if (!hex(s.walls?.[r.id])) (s.walls ||= {})[r.id] = base.walls[r.id]; if (!FLOOR_NAMES[s.floors?.[r.id]] && !['tile', 'deck'].includes(s.floors?.[r.id])) (s.floors ||= {})[r.id] = base.floors[r.id]; } replaceState(JSON.stringify({ style: s.style, walls: s.walls, floors: s.floors, items: s.items })); box.close(); say(tr('已套用配置')); } catch { say(tr('這段文字不是有效的配置，請重新複製一次')); } };
$('close').onclick = () => box.close();

/* ── 啟動 ─────────────────────────────── */
const portrait = () => view.clientHeight > view.clientWidth * 1.2 && B.x1 - B.x0 > B.z1 - B.z0, homeYaw = () => (portrait() ? 1.3 : 0.42);
function fitDist() { const a = view.clientWidth / view.clientHeight; return C.size * (a > 1.25 ? 1.5 : a > 0.8 ? 1.75 : 2.75); }
function resize() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
new ResizeObserver(resize).observe(view); new MutationObserver(background).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', background);
function render() { camera(); renderer.render(scene, cam); paintTags(); paintMini(); dirty = false; }
let last = performance.now(); function loop(t) { const dt = Math.min(0.05, (t - last) / 1000); last = t; step(dt); if (dirty) render(); requestAnimationFrame(loop); }
const draft = store.get('draft', null); if (draft && STYLES[draft.style] && Array.isArray(draft.items) && draft.items.every((i) => CATALOG[i.type])) { state = draft; nextId = Math.max(0, ...state.items.map((i) => i.id)) + 1; }
if (innerWidth < 760) document.body.classList.add('closed');
background(); resize(); orbit.dist = fitDist(); orbit.yaw = homeYaw(); applyAll(); setMode('plan'); document.body.classList.add('ready'); requestAnimationFrame(loop);
// 給自動檢查用：在主控台可以呼叫
window.home3d = { get state() { return state; }, me, orbit, setMode, setTime, gotoRoom, select, render, problems: () => state.items.map((i) => [CATALOG[i.type].name, i.x, i.z, problem(i)]).filter((p) => p[3]), reach: () => { const p = [me.x, me.z]; const out = rooms.map((r) => { const [x, z] = freeSpot(r), q = route(x, z), e = q.at(-1) || p; return [r.name, Math.hypot(e[0] - x, e[1] - z) < 0.2]; }); return out; } };
