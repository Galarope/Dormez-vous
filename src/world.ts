// Construit l'établissement : murs, lumières précalculées, mobilier, portes, eau.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { MDL, TEX } from './assets';
import { U, patch, worldMat } from './gfx';
import { BOXES, DOORS, DOOR_H, GLASS, H, POOL, POSTS, PROPS, Prop, ROOMS, SPOTS, W, doorGrid, grid, ix, roomById, roomGrid, sight } from './map';
import { numTex, rng, signTex } from './paint';

type V3 = [number, number, number];
interface Light { x: number; y: number; z: number; c: V3; i: number; r: number; g: 0 | 1 | 2; fix?: 'globe' | 'neon' | 'bulb' | 'pool' }
const WARM: V3 = [1, 0.76, 0.44], COLD: V3 = [0.72, 1, 0.86], TEAL: V3 = [0.16, 0.85, 0.72], MOON: V3 = [0.36, 0.5, 0.85], BULB: V3 = [1, 0.62, 0.3], RED: V3 = [1, 0.3, 0.1];
const LI = (x: number, y: number, z: number, c: V3, i: number, r: number, g: 0 | 1 | 2 = 0, fix?: Light['fix']): Light => ({ x, y, z, c, i, r, g, fix });
export const LIGHTS: Light[] = [
  ...[4, 11, 17.5, 30, 37.5, 44.5].map((x) => LI(x, 3, 15.5, WARM, 0.75, 7.5, 0, 'globe')), LI(24, 3, 15.5, WARM, 0.75, 7.5, 2, 'globe'), LI(51.5, 3, 15.5, WARM, 0.7, 7.5, 2, 'globe'),
  LI(3.5, 3.6, 23.4, WARM, 0.9, 9, 0, 'globe'), LI(8.6, 3.6, 23.4, WARM, 0.9, 9, 0, 'globe'), LI(1.6, 2.9, 23.5, [0.2, 1, 0.4], 0.35, 4, 1),
  LI(3.8, 3.1, 6.5, WARM, 0.7, 7.5, 0, 'globe'), LI(11.2, 3.1, 6.5, WARM, 0.7, 7.5, 0, 'globe'),
  LI(21.5, -0.5, 7, TEAL, 1.5, 9.5, 0, 'pool'), LI(27, -0.5, 7, TEAL, 1.5, 9.5, 0, 'pool'), LI(32.5, -0.5, 7, TEAL, 1.5, 9.5, 0, 'pool'),
  LI(16.6, 3.8, 2.4, WARM, 0.55, 7, 0, 'globe'), LI(37.4, 3.8, 11.4, WARM, 0.55, 7, 0, 'globe'), LI(27, 6, 3, MOON, 0.22, 14, 1),
  LI(44.5, 3.05, 2, COLD, 0.8, 6.5, 0, 'neon'), LI(52.5, 3.05, 2, COLD, 0.8, 6.5, 2, 'neon'), LI(48, 3.05, 6.7, COLD, 0.55, 6.5, 0, 'neon'), LI(43.5, 3.05, 11.2, COLD, 0.6, 6.5, 0, 'neon'), LI(53, 3.05, 11.2, COLD, 0.7, 6.5, 0, 'neon'),
  LI(18.9, 1.5, 19.2, WARM, 1.0, 5.5, 1, 'bulb'),
  LI(17.6, 1.5, 26.1, [0.55, 1, 0.5], 0.8, 5, 0, 'bulb'),
  LI(22.7, 1.7, 18.8, BULB, 0.9, 6.5, 0), LI(34.3, 1.7, 24.9, BULB, 0.9, 6.5, 0), LI(28.5, 3.7, 23, WARM, 0.45, 9, 0, 'globe'),
  LI(42, 5.2, 23.5, MOON, 1.0, 13, 1), LI(37, 3.2, 27.6, WARM, 0.35, 5, 0, 'bulb'),
  LI(52.5, 2.9, 20.4, TEAL, 0.75, 7.5, 1, 'globe'), LI(52.5, 2.9, 26.6, TEAL, 0.65, 7, 1, 'globe'),
  ...[5, 14.5, 23.5, 42.5, 51].map((x) => LI(x, 2.25, 30.5, BULB, 0.75, 6, 0, 'bulb')), LI(33.5, 2.25, 30.5, BULB, 0.75, 6, 2, 'bulb'),
  LI(7, 3, 35.4, COLD, 0.55, 7, 0, 'neon'), LI(7, 3, 39.4, COLD, 0.55, 7, 2, 'neon'), LI(12.8, 1.2, 37, MOON, 0.25, 6, 1),
  LI(18, 3.2, 36.4, COLD, 0.7, 7, 0, 'neon'), LI(24, 3.2, 37.6, COLD, 0.7, 7, 2, 'neon'), LI(29.4, 3.2, 36.6, COLD, 0.7, 7, 0, 'neon'),
  LI(37.6, 2.7, 35.9, BULB, 0.75, 6.5, 0, 'bulb'), LI(36.2, 2.7, 39.6, BULB, 0.65, 6, 0, 'bulb'),
  LI(48.2, 0.9, 39.4, RED, 1.5, 7.5, 1), LI(53, 3.4, 37, BULB, 0.7, 7, 0, 'bulb'),
];

const bakeOut = new Float32Array(9);
/** Éclairage précalculé en un point ; tx,tz : point qui sert au test d'ombre. */
function bake(x: number, y: number, z: number, nx: number, ny: number, nz: number, tx: number, tz: number, k = 1) {
  bakeOut.fill(0);
  const cx = Math.floor(tx), cz = Math.floor(tz), ri = cx >= 0 && cz >= 0 && cx < W && cz < H ? roomGrid[ix(cx, cz)] : -1, room = ri >= 0 ? ROOMS[ri] : null;
  const amb = 0.026 * k; for (let g = 0; g < 1; g++) { bakeOut[3] += amb * 0.8; bakeOut[4] += amb * 1.1; bakeOut[5] += amb * 1.2; }
  if (room) { bakeOut[0] += 0.02 * k; bakeOut[1] += 0.02 * k; bakeOut[2] += 0.015 * k; }
  for (const l of LIGHTS) {
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > l.r * l.r) continue;
    const d = Math.sqrt(d2) + 0.001; let nl = nx === 0 && ny === 0 && nz === 0 ? 0.6 : (nx * dx + ny * dy + nz * dz) / d; nl = nl * 0.75 + 0.25; if (nl <= 0) continue;
    if (!sightGrid(l.x, l.z, tx, tz)) continue;
    const f = 1 - (d / l.r) ** 2, a = l.i * (l.g === 1 ? 0.9 : 0.72) * nl * f * f * k / (0.42 + d * 0.42), o = l.g * 3;
    bakeOut[o] += l.c[0] * a; bakeOut[o + 1] += l.c[1] * a; bakeOut[o + 2] += l.c[2] * a;
  }
  return bakeOut;
}
const visCache = new Map<number, boolean>();
function sightGrid(ax: number, az: number, bx: number, bz: number) {
  const k = (((ax * 10) | 0) * 577 + ((az * 10) | 0)) * 262144 + ((bx * 5) | 0) * 512 + ((bz * 5) | 0);
  let v = visCache.get(k); if (v === undefined) { v = sight(ax, az, bx, bz, 99, null); visCache.set(k, v); }
  return v;
}

class Acc { p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; l0: number[] = []; l1: number[] = []; l2: number[] = []; }

export interface DoorView { pivots: { g: THREE.Object3D; s: number }[]; id: number }

export class World {
  g = new THREE.Group();
  acc = new Map<string, Acc>();
  doors: DoorView[] = [];
  clocks: { h: THREE.Object3D; m: THREE.Object3D }[] = [];
  glows: { m: THREE.MeshBasicMaterial; c: THREE.Color; g: number }[] = [];
  postLamps = new Map<number, THREE.MeshBasicMaterial>();
  glassMat!: THREE.ShaderMaterial; clearMat = new THREE.MeshBasicMaterial({ color: 0x9fc8c0, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, fog: false });
  pool!: Reflector; flood: Reflector | null = null; poolFlat!: THREE.Mesh;
  disc!: THREE.Object3D; lever!: THREE.Object3D; valve!: THREE.Object3D; entree!: THREE.Mesh; handset!: THREE.Object3D;
  probes = new Float32Array(W * H * 9);
  tex: THREE.Texture[] = []; mats: THREE.Material[] = [];
  chunk = 'x';

  constructor(public wear: number, floodOn: boolean) {
    visCache.clear();
    this.shell(); this.windows(); this.props(); this.fixtures(); this.posts(); this.signs(); this.devices();
    this.flush(); this.makeDoors(); this.makeGlass(); this.water(floodOn); this.makeProbes();
  }

  // ------------------------------------------------------------ accumulateurs
  a(key: string) { const k = key + '|' + this.chunk; let a = this.acc.get(k); if (!a) this.acc.set(k, a = new Acc()); return a; }
  quad(key: string, v: V3[], n: V3, uv: number[], tint: THREE.Color, ao: number[]) {
    const a = this.a(key), mx = (v[0][0] + v[2][0]) / 2 + n[0] * 0.3, mz = (v[0][2] + v[2][2]) / 2 + n[2] * 0.3;
    const L = v.map((q, i) => bake(q[0] + n[0] * 0.02, q[1], q[2] + n[2] * 0.02, n[0], n[1], n[2], q[0] + (mx - q[0]) * 0.35, q[2] + (mz - q[2]) * 0.35, ao[i]).slice());
    const d02 = L[0][0] + L[0][3] + L[2][0] + L[2][3], d13 = L[1][0] + L[1][3] + L[3][0] + L[3][3];
    for (const i of d02 > d13 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3]) {
      a.p.push(...v[i]); a.n.push(...n); a.u.push(uv[i * 2], uv[i * 2 + 1]); a.c.push(tint.r, tint.g, tint.b);
      a.l0.push(L[i][0], L[i][1], L[i][2]); a.l1.push(L[i][3], L[i][4], L[i][5]); a.l2.push(L[i][6], L[i][7], L[i][8]);
    }
  }
  geo(key: string, geo: THREE.BufferGeometry, m: THREE.Matrix4, tint: THREE.Color, o: { flat?: boolean; k?: number } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = this.a(key), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color;
    const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Vector3().setFromMatrixPosition(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const ao = (o.k ?? 1) * (0.62 + 0.38 * Math.min(1, v.y / 0.8));
      const L = o.flat ? bake(v.x, v.y, v.z, 0, 0, 0, c.x, c.z, o.k ?? 1) : bake(v.x, v.y, v.z, n.x, n.y, n.z, c.x, c.z, ao);
      a.p.push(v.x, v.y, v.z); a.n.push(n.x, n.y, n.z); a.u.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0);
      const k = C ? 1 : 0; a.c.push(tint.r * (k ? C.getX(i) : 1), tint.g * (k ? C.getY(i) : 1), tint.b * (k ? C.getZ(i) : 1));
      a.l0.push(L[0], L[1], L[2]); a.l1.push(L[3], L[4], L[5]); a.l2.push(L[6], L[7], L[8]);
    }
  }
  m(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)); }
  box(key: string, x: number, y: number, z: number, w: number, h: number, d: number, tint = 0xffffff, o: { ry?: number; rx?: number; rz?: number; uv?: number; k?: number } = {}) {
    const g = new THREE.BoxGeometry(w, h, d), T = g.attributes.uv, N = g.attributes.normal, s = o.uv ?? 0.7;
    for (let i = 0; i < T.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)); T.setXY(i, T.getX(i) * (ax > 0.5 ? d : w) * s + x * 0.37, T.getY(i) * (ay > 0.5 ? d : h) * s); }
    this.geo(key, g, this.m(x, y + h / 2, z, o.ry ?? 0, o.rx ?? 0, o.rz ?? 0), new THREE.Color(tint), { k: o.k });
  }
  cyl(key: string, x: number, y: number, z: number, rt: number, rb: number, h: number, seg: number, tint = 0xffffff, o: { ry?: number; rx?: number; rz?: number; open?: boolean; uv?: number; center?: boolean } = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, Math.max(1, Math.round(h / 1.2)), o.open), T = g.attributes.uv, s = o.uv ?? 0.7;
    for (let i = 0; i < T.count; i++) T.setXY(i, T.getX(i) * Math.max(rt, rb) * 6.28 * s, T.getY(i) * h * s);
    this.geo(key, g, this.m(x, o.center ? y : y + h / 2, z, o.ry ?? 0, o.rx ?? 0, o.rz ?? 0), new THREE.Color(tint));
  }
  model(name: string, x: number, y: number, z: number, ry: number, s = 1, tint = 0xffffff) { const q = MDL[name]; this.geo('mdl:' + q.key, q.geo, this.m(x, y, z, ry, 0, 0, s), new THREE.Color(tint)); }
  keep<T extends THREE.Texture>(t: T) { this.tex.push(t); return t; }

  matFor(key: string): THREE.Material {
    if (key.startsWith('mdl:')) { const k = key.slice(4), q = Object.values(MDL).find((m) => m.key === k)!; return worldMat(key, q.tex, { side: THREE.DoubleSide }); }
    if (key.startsWith('cut:')) return worldMat(key, TEX[key.slice(4)], { alphaTest: 0.5, side: THREE.DoubleSide });
    if (key.startsWith('two:')) return worldMat(key, TEX[key.slice(4)], { side: THREE.DoubleSide });
    if (key.startsWith('lum:')) return worldMat(key, TEX[key.slice(4)], { emissive: 0xffffff, emissiveMap: TEX[key.slice(4)], emissiveIntensity: key.includes('fire') ? 1.6 : 0.16 });
    return worldMat(key, key === 'plain' ? null : TEX[key]);
  }
  toMesh(a: Acc, mat: THREE.Material) {
    const g = new THREE.BufferGeometry(), f = (n: string, d: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s));
    f('position', a.p, 3); f('normal', a.n, 3); f('uv', a.u, 2); f('color', a.c, 3); f('aL0', a.l0, 3); f('aL1', a.l1, 3); f('aL2', a.l2, 3);
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  flush() { for (const [k, a] of this.acc) { const m = this.toMesh(a, this.matFor(k.split('|')[0])); m.matrixAutoUpdate = false; if (/ceil|Plaster001|glassroof/.test(k) && !/two/.test(k)) m.castShadow = false; this.g.add(m); } this.acc.clear(); }
  glow(geo: THREE.BufferGeometry, x: number, y: number, z: number, c: number, g: number, ry = 0) {
    const m = new THREE.MeshBasicMaterial({ color: c, fog: true }), o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; this.g.add(o); this.glows.push({ m, c: new THREE.Color(c), g }); return m;
  }

  // ------------------------------------------------------------ gros œuvre
  shell() {
    const solid = (x: number, z: number) => x < 0 || z < 0 || x >= W || z >= H || grid[ix(x, z)] === 0 || grid[ix(x, z)] === 3 || grid[ix(x, z)] === 4;
    const white = new THREE.Color(1, 1, 1), col = (c?: number) => (c === undefined ? white : new THREE.Color(c));
    const wall = (r: { wains: string; wall: string; wainsTint?: number; wallTint?: number }, x: number, z: number, n: V3, y0: number, y1: number, cl: boolean, cr: boolean) => {
      // face de mur unité, bande basse puis bandes hautes
      const A: [number, number] = n[0] === 1 ? [x, z + 1] : n[0] === -1 ? [x, z] : n[2] === 1 ? [x, z] : [x + 1, z];
      const B: [number, number] = n[0] === 1 ? [x, z] : n[0] === -1 ? [x, z + 1] : n[2] === 1 ? [x + 1, z] : [x, z];
      const u0 = (Math.abs(n[0]) ? A[1] : A[0]) / 2, u1 = (Math.abs(n[0]) ? B[1] : B[0]) / 2;
      const bands: [number, number, string, number | undefined][] = []; const wy = 1.3;
      if (y0 < wy) bands.push([y0, Math.min(wy, y1), r.wains, r.wainsTint]);
      let y = Math.max(y0, wy); while (y < y1 - 0.01) { const e = Math.min(y1, y + 1.6); bands.push([y, y1 - e < 0.35 ? y1 : e, r.wall, r.wallTint]); y = y1 - e < 0.35 ? y1 : e; }
      for (const [a, b, k, t] of bands) {
        const f = (yy: number) => (yy < 0.05 ? 0.55 : yy > y1 - 0.05 ? 0.7 : 1), cL = cl ? 0.72 : 1, cR = cr ? 0.72 : 1;
        const vs = k.startsWith('hosp_wains') || k === 'glasswall' ? [(a % 1.3) / 1.3, ((b - 0.0001) % 1.3) / 1.3 + 0.0001] : [a / 1.6, b / 1.6];
        const us = k === 'glasswall' ? 2 : k.startsWith('Bricks') ? 1.3 : k === 'Tiles032' ? 1.6 : k === 'Tiles036' ? 1.2 : 1;
        this.quad(k === 'glasswall' ? 'lum:glasswall' : k, [[A[0], a, A[1]], [B[0], a, B[1]], [B[0], b, B[1]], [A[0], b, A[1]]], n, [u0 * us, vs[0], u1 * us, vs[0], u1 * us, vs[1], u0 * us, vs[1]], col(t), [f(a) * cL, f(a) * cR, f(b) * cR, f(b) * cL]);
      }
      if (y0 < wy && y1 > wy) this.box('Wood027', x + (n[0] === -1 ? 0 : n[0] === 1 ? 0 : 0.5) + n[0] * 0.015, wy - 0.03, z + (n[2] === 0 ? 0.5 : 0) + n[2] * 0.015, n[0] ? 0.05 : 1, 0.06, n[2] ? 0.05 : 1, 0x9a8c78);
    };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const g = grid[ix(x, z)]; if (g === 0) continue;
      const ri = roomGrid[ix(x, z)];
      if (ri >= 0) {
        const r = ROOMS[ri]; this.chunk = r.id;
        const so = (a: number, b: number) => (solid(a, b) ? 1 : 0);
        const ao = (cx: number, cz: number) => 1 - 0.16 * (so(cx, cz) + so(cx - 1, cz) + so(cx, cz - 1) + so(cx - 1, cz - 1));
        const a4 = [ao(x, z + 1), ao(x + 1, z + 1), ao(x + 1, z), ao(x, z)];
        const fs = r.floor.startsWith('hosp') ? 0.5 : r.floor === 'Tiles074' ? 0.4 : 0.55, cs = 0.5;
        if (g !== 5) this.quad(r.floor, [[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], [0, 1, 0], [x * fs, z * fs + fs, x * fs + fs, z * fs + fs, x * fs + fs, z * fs, x * fs, z * fs], col(r.floorTint), a4);
        else { // cuve du bassin
          const by = -1.5, kt = 'Tiles036', c = new THREE.Color(0x7fc4b4);
          this.quad(kt, [[x, by, z + 1], [x + 1, by, z + 1], [x + 1, by, z], [x, by, z]], [0, 1, 0], [x, z + 1, x + 1, z + 1, x + 1, z, x, z], c, [1, 1, 1, 1]);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grid[ix(x + dx, z + dz)] !== 5) {
            const n: V3 = [-dx, 0, -dz]; const X = dx === 1 ? x + 1 : x, Z = dz === 1 ? z + 1 : z;
            const A: V3 = dx ? [X, by, dx === 1 ? z : z + 1] : [dz === 1 ? x + 1 : x, by, Z], B: V3 = dx ? [X, by, dx === 1 ? z + 1 : z] : [dz === 1 ? x : x + 1, by, Z];
            this.quad(kt, [A, B, [B[0], 0, B[2]], [A[0], 0, A[2]]], n, [0, 0, 1, 0, 1, 1.5, 0, 1.5], c, [0.8, 0.8, 1, 1]);
          }
        }
        this.quad(r.ceil === 'glassroof' ? 'lum:glassroof' : r.ceil, [[x, r.h, z], [x + 1, r.h, z], [x + 1, r.h, z + 1], [x, r.h, z + 1]], [0, -1, 0], [x * cs, z * cs, x * cs + cs, z * cs, x * cs + cs, z * cs + cs, x * cs, z * cs + cs], col(r.ceilTint), a4.map((q) => q * 0.8).reverse());
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ox = x + dx, oz = z + dz, og = ox < 0 || oz < 0 || ox >= W || oz >= H ? 0 : grid[ix(ox, oz)];
          if (og === 1 || og === 5) continue;
          const n: V3 = [-dx, 0, -dz], wx = dx === 1 ? x + 1 : x, wz = dz === 1 ? z + 1 : z;
          // orientation : gauche/droite vus depuis la pièce
          const lx = n[2], lz = -n[0]; const cl = solid(x - lx, z - lz) && og === 0, cr = solid(x + lx, z + lz) && og === 0;
          if (og === 0) wall(r, wx, wz, n, 0, r.h, cl, cr);
          else if (og === 2) wall(r, wx, wz, n, DOOR_H, r.h, false, false);
          else { wall(r, wx, wz, n, 2.5, r.h, false, false); if (og === 3 || og === 4) wall(r, wx, wz, n, 0, 0.9, false, false); }
        }
      } else if (g === 2) {
        const d = DOORS[doorGrid[ix(x, z)]]; const r = d.service ? roomById('x') : roomById('g'); this.chunk = 'D' + d.id;
        this.quad('Tiles052', [[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], new THREE.Color(0x808078), [0.8, 0.8, 0.8, 0.8]);
        this.quad('Plaster004', [[x, DOOR_H, z], [x + 1, DOOR_H, z], [x + 1, DOOR_H, z + 1], [x, DOOR_H, z + 1]], [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], white, [0.6, 0.6, 0.6, 0.6]);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solid(x + dx, z + dz)) wall({ wains: 'Wood060', wall: 'Wood060', wainsTint: 0x9a8a78, wallTint: 0x9a8a78 }, dx === 1 ? x + 1 : x, dz === 1 ? z + 1 : z, [-dx, 0, -dz], 0, DOOR_H, false, false);
        // chambranle
        const first = d.axis === 'z' ? x === d.x : z === d.z, last = d.axis === 'z' ? x === d.x + d.n - 1 : z === d.z + d.n - 1;
        for (const s of [0, 1]) {
          const c = 0x6e5a48;
          if (d.axis === 'z') { if (first) this.box('Wood060', x + 0.02, 0, z + s, 0.12, DOOR_H, 0.08, c); if (last) this.box('Wood060', x + 0.98, 0, z + s, 0.12, DOOR_H, 0.08, c); this.box('Wood060', x + 0.5, DOOR_H - 0.02, z + s, 1.1, 0.12, 0.08, c); }
          else { if (first) this.box('Wood060', x + s, 0, z + 0.02, 0.08, DOOR_H, 0.12, c); if (last) this.box('Wood060', x + s, 0, z + 0.98, 0.08, DOOR_H, 0.12, c); this.box('Wood060', x + s, DOOR_H - 0.02, z + 0.5, 0.08, 0.12, 1.1, c); }
        }
      } else if (g === 3 || g === 4) {
        this.chunk = 'V' + ((x / 8) | 0); this.box('Wood060', x + 0.5, 0.86, z + 0.5, 1, 0.08, 1, 0x7a6a58); this.box('Wood060', x + 0.5, 2.46, z + 0.5, 1, 0.08, 1, 0x7a6a58);
      }
    }
    // margelle du bassin
    this.chunk = 'b'; const X0 = POOL.x0, X1 = POOL.x1 + 1, Z0 = POOL.z0, Z1 = POOL.z1 + 1;
    for (let x = X0; x < X1; x += 2) for (const z of [Z0, Z1]) this.box('Tiles036', x + 1, 0, z, 2, 0.1, 0.34, 0xc8d8cc);
    for (let z = Z0; z < Z1; z += 2) for (const x of [X0, X1]) this.box('Tiles036', x, 0, z + 1, 0.34, 0.1, 2, 0xc8d8cc);
    for (const x of [X0 + 0.6, X1 - 0.6]) for (const z of [Z0 + 0.5, Z1 - 0.5]) { this.cyl('Metal007', x, -0.5, z, 0.025, 0.025, 1.4, 5); this.cyl('Metal007', x + (x < 27 ? -0.5 : 0.5), 0, z, 0.025, 0.025, 0.9, 5); this.cyl('Metal007', x + (x < 27 ? -0.25 : 0.25), 0.9, z, 0.025, 0.025, 0.5, 5, 0xffffff, { rz: Math.PI / 2, center: true }); }
  }

  windows() {
    const w = (x: number, z: number, y: number, n: V3, ww: number, h: number, key = 'lum:window') => {
      const e = 0.03; const r = [n[2], 0, -n[0]]; const c: V3 = [x + n[0] * e, y, z + n[2] * e];
      const q = (s: number, t: number): V3 => [c[0] + r[0] * s * ww / 2, y + t * h, c[2] + r[2] * s * ww / 2];
      this.quad(key, [q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)], n, [0, 0, 1, 0, 1, 1, 0, 1], new THREE.Color(1, 1, 1), [1, 1, 1, 1]);
    };
    this.chunk = 'b'; for (const x of [18, 22.5, 31.5, 36]) w(x, 1, 2.6, [0, 0, 1], 1.8, 2.7);
    this.chunk = 't'; for (const x of [3, 11]) w(x, 1, 1.7, [0, 0, 1], 1.4, 2); for (const z of [2.5, 10.5]) w(1, z, 1.7, [1, 0, 0], 1.4, 2);
    this.chunk = 'h'; for (const z of [20, 26.6]) w(1, z, 1.9, [1, 0, 0], 1.4, 2.2);
    this.chunk = 'c'; for (const z of [2.6, 10.6]) w(57, z, 1.9, [-1, 0, 0], 1.0, 1.1);
    this.chunk = 'i'; for (const z of [35, 40]) w(1, z, 1.7, [1, 0, 0], 1.2, 1.3);
  }

  // ------------------------------------------------------------ mobilier
  props() {
    const wrongP = [0, 0, 0.05, 0.14, 0.28, 0.48, 0.85][Math.min(6, this.wear)], rr = rng(1234);
    for (const q of PROPS) {
      const roll = rr(); const ry = -(q.r ?? 0) * Math.PI / 2, i = roomGrid[ix(Math.floor(q.x), Math.floor(q.z))]; this.chunk = i >= 0 ? ROOMS[i].id : 'g';
      if (MDL[q.t]) { const n = MDL[q.t + '_wrong'] && roll < wrongP ? q.t + '_wrong' : q.t; this.model(n, q.x, q.y ?? 0, q.z, ry, q.s ?? 1); continue; }
      this.custom(q, ry);
    }
  }
  custom(q: Prop, ry: number) {
    const { x, z } = q, B = this.box.bind(this), C = this.cyl.bind(this), ST = 0xb8b49c;
    const loc = (dx: number, dz: number): [number, number] => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)];
    switch (q.t) {
      case 'pillar': { const r = ROOMS[Math.max(0, roomGrid[ix(Math.floor(x), Math.floor(z))])], h = r.h, key = r.id === 'b' || r.id === 'v' ? 'Tiles032' : r.id === 'k' ? 'Bricks085' : 'Plaster001', t = r.id === 'b' ? 0xb8dcc8 : r.id === 'v' ? 0x8cc4d0 : r.id === 'k' ? 0x907868 : ST; C(key, x, 0.25, z, 0.3, 0.33, h - 0.6, 8, t); B('Plaster001', x, 0, z, 0.8, 0.25, 0.8, ST); B('Plaster001', x, h - 0.35, z, 0.86, 0.35, 0.86, ST); break; }
      case 'fountain': { C('Tiles032', x, 0, z, 1.2, 1.1, 0.55, 10, 0xb8dcc8); C('Plaster001', x, 0.55, z, 1.26, 1.26, 0.1, 10, ST); C('Metal011', x, 0.6, z, 1.05, 1.05, 0.06, 10, 0x60a090); break; }
      case 'fountaincol': { C('Plaster001', x, 0.6, z, 0.2, 0.3, 1.2, 8, ST); C('Metal007', x, 1.7, z, 0.62, 0.16, 0.22, 10); C('Metal007', x, 1.9, z, 0.09, 0.13, 0.5, 8); C('Metal007', x, 2.35, z, 0.02, 0.16, 0.25, 8); for (let k = 0; k < 4; k++) B('Metal007', x + Math.cos(k * 1.571) * 0.32, 1.45, z + Math.sin(k * 1.571) * 0.32, 0.07, 0.07, 0.07); break; }
      case 'counter': case 'bar': { const l = q.t === 'bar' ? 5.6 : 5; B('Wood067', x, 0, z, 0.62, 1.04, l, 0xb89a80); B('Tiles078', x, 1.04, z, 0.76, 0.07, l + 0.12, 0xd8c8b8); for (let k = 0; k < 5; k++) B('Metal007', x + (q.t === 'bar' ? 0.32 : -0.32), 0.15, z - l / 2 + 0.5 + k * (l - 1) / 4, 0.03, 0.75, 0.06); if (q.t === 'bar') for (let k = 0; k < 9; k++) C('Metal011', x - 0.05 + (k % 2) * 0.12, 1.11, z - 2.2 + k * 0.5, 0.035, 0.03, 0.12, 6, 0xa0d0c0); else { B('Metal007', x, 1.11, z - 0.8, 0.12, 0.07, 0.12); B('paper', x, 1.11, z + 0.4, 0.3, 0.03, 0.4, 0xffffff, { uv: 2.4 }); } break; }
      case 'piano': { const [a, b] = loc(0, 0.1); B('Wood027', a, 0, b, 1.5, 1.15, 0.5, 0xa88870, { ry }); const [c, d] = loc(0, 0.45); B('Wood027', c, 0.6, d, 1.5, 0.08, 0.34, 0xa88870, { ry }); const [e, f] = loc(0, 0.46); this.geo('keys', new THREE.PlaneGeometry(1.36, 0.2), this.m(e, 0.69, f, ry, -Math.PI / 2), new THREE.Color(0xffffff)); for (const s of [-0.68, 0.68]) { const [g, h] = loc(s, 0.52); B('Wood027', g, 0, h, 0.09, 0.62, 0.09, 0x907060); } const [k, l] = loc(0, 1.15); C('Wood027', k, 0, l, 0.2, 0.16, 0.5, 8, 0xa88870); break; }
      case 'gramophone': { B('Wood067', x, 0, z, 0.62, 0.72, 0.56, 0xc0a080); B('Wood060', x, 0.72, z, 0.5, 0.18, 0.46, 0xc89878); C('Metal007', x - 0.1, 1.02, z - 0.18, 0.02, 0.02, 0.3, 5); break; }
      case 'bench': { B('Wood060', x, 0.4, z, ...(Math.round(Math.abs(Math.cos(ry))) ? [1.8, 0.07, 0.42] : [0.42, 0.07, 1.8]) as V3, 0xb09880); for (const s of [-0.75, 0.75]) { const [a, b] = loc(s, 0); B('Metal046B', a, 0, b, 0.1, 0.4, 0.34, 0xc0c0c0, { ry }); } break; }
      case 'planter': { const rr = rng(x * 31 + z); for (const s of [-1, 1]) { B('Bricks003', x, 0, z + s * 0.94, 3, 0.55, 0.14, 0xc0b0a0); B('Bricks003', x + s * 1.44, 0, z, 0.14, 0.55, 2, 0xc0b0a0); } B('Ground048', x, 0.4, z, 2.8, 0.08, 1.8);
        for (let k = 0; k < 13; k++) { const g = new THREE.PlaneGeometry(1.5 + rr() * 0.8, 1.7 + rr() * 0.9); g.translate(0, 0.85, 0); const v = 0.5 + rr() * 0.6; this.geo('cut:leaves', g, this.m(x + (rr() - 0.5) * 2.2, 0.4, z + (rr() - 0.5) * 1.1, rr() * 3.1), new THREE.Color(v, v, v * 0.9), { flat: true }); }
        this.palm(x + (rr() - 0.5) * 1.4, z, 3 + rr(), rr); break; }
      case 'palm': { C('Metal007', x, 0, z, 0.27, 0.2, 0.42, 8, 0xb09060); this.palm(x, z, 1.3, rng(x * 7 + z)); break; }
      case 'statue': { B('Plaster001', x, 0, z, 1, 0.7, 1, ST); C('Plaster001', x, 0.7, z, 0.2, 0.36, 0.95, 7, 0xd0ccb8); C('Plaster001', x, 1.6, z, 0.24, 0.19, 0.45, 7, 0xd0ccb8); C('Plaster001', x, 2.03, z, 0.13, 0.12, 0.28, 6, 0xd0ccb8); C('Plaster001', x + 0.24, 1.95, z + 0.1, 0.05, 0.07, 0.6, 5, 0xd0ccb8, { rz: -0.5 }); C('Plaster001', x + 0.42, 2.35, z + 0.1, 0.13, 0.08, 0.28, 6, 0xd0ccb8, { rz: 0.9 }); C('Plaster001', x - 0.22, 1.5, z + 0.1, 0.05, 0.06, 0.5, 5, 0xd0ccb8, { rz: 0.4 }); break; }
      case 'slab': B('Tiles078', x, 0, z, 2.2, 0.55, 3.2, 0xb0c8c8); break;
      case 'tilebench': B('Tiles032', x, 0, z, 0.7, 0.46, 3.2, 0x8cc4d0); B('Tiles036', x, 0.46, z, 0.74, 0.05, 3.24, 0xa8c8c8); break;
      case 'boiler': { C('Metal046B', x, 0.3, z, 1.2, 1.2, 2.4, 12, 0xd8c0a8); C('Metal046B', x, 2.7, z, 0.4, 1.2, 0.5, 12, 0xd8c0a8); C('Metal046B', x, 3.1, z, 0.35, 0.35, 1, 8, 0xa09080); for (const y of [0.5, 1.4, 2.4]) C('Metal007', x, y, z, 1.23, 1.23, 0.07, 12, 0x907040); B('Bricks085', x, 0, z, 2.6, 0.3, 2.6, 0x806858); B('Metal046B', x, 0.4, z + 1.15, 1, 0.8, 0.2, 0x909090); this.geo('lum:fire', new THREE.PlaneGeometry(0.7, 0.45), this.m(x, 0.82, z + 1.27), new THREE.Color(0xffffff)); for (const s of [-1, 1]) C('Metal046B', x + s * 2, 3.5, z - 1, 0.1, 0.1, 5, 6, 0xb08868, { rz: Math.PI / 2, center: true }); C('Metal046B', x + 1.5, 0, z - 1, 0.1, 0.1, 3.5, 6, 0xb08868); break; }
      case 'tank': { C('Metal011', x, 0.2, z, 0.65, 0.65, 2, 10, 0xb0b8b0); C('Metal011', x, 2.2, z, 0.2, 0.65, 0.3, 10, 0xb0b8b0); C('Metal046B', x, 2.4, z, 0.07, 0.07, 1.6, 6, 0xb08868); C('Metal007', x, 1.3, z + 0.66, 0.12, 0.12, 0.05, 8, 0xffffff, { rx: Math.PI / 2, center: true }); break; }
      case 'coal': { const rr = rng(4); for (let k = 0; k < 22; k++) B('Metal046B', x + (rr() - 0.5) * 1.6, rr() * 0.35, z + (rr() - 0.5) * 1, 0.35, 0.3, 0.35, 0x383838, { ry: rr() * 3, rx: rr() }); break; }
      case 'shelf': { const w = Math.round(Math.abs(Math.cos(ry))), wd: V3 = w ? [1.8, 0.05, 0.45] : [0.45, 0.05, 1.8]; for (const y of [0.15, 0.75, 1.35, 1.95]) B('Wood060', x, y, z, ...wd, 0xa08c78); for (const s of [-0.86, 0.86]) { const [a, b] = loc(s, 0); B('Wood060', a, 0, b, 0.06, 2.1, 0.42, 0x907c68, { ry }); } const rr = rng(x * 9); for (const y of [0.2, 0.8, 1.4]) for (let k = 0; k < 5; k++) { const [a, b] = loc(-0.68 + k * 0.34, 0); if (rr() < 0.8) B('Fabric019', a, y, b, 0.28, 0.14 + rr() * 0.24, 0.32, 0xd8d0bc, { ry }); } break; }
      case 'partSpine': B('planks', x, 0.12, z, q.w! * 2, q.h! - 0.12, 0.06, 0xffffff, { uv: 1 }); break;
      case 'partL': { B('planks', x, 0.12, z, 0.06, 1.93, 3, 0xe8e8e8, { uv: 1 }); for (const s of [-1.5, 1.5]) C('Metal007', x, 0, z + s, 0.035, 0.035, 2.2, 5); 
        const last = Math.abs(x - 53.25) < 0.1; if (!last) for (const s of [-1, 1]) { C('Metal007', x + 0.75, 2.02, z + s * 1.5, 0.02, 0.02, 1.5, 4, 0xffffff, { rz: Math.PI / 2, center: true }); const k = Math.floor(x * 7 + s * 3 + z) % 3; if (k !== 0) { const g = new THREE.PlaneGeometry(0.62, 1.55, 6, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(i * 2.4) * 0.05); g.computeVertexNormals(); this.geo('two:Fabric019', g, this.m(x + (k === 1 ? 0.36 : 1.14), 1.24, z + s * 1.5), new THREE.Color(0x9fb8a4)); } B('Wood060', x + 0.75, 0.42, z + s * 0.2, 1.4, 0.05, 0.3, 0xa89478); } break; }
      case 'shower': { B('Tiles036', x, 0, z, 0.1, 2.05, 1.8, 0xb8d0c8); break; }
      case 'sheet': { const g = new THREE.PlaneGeometry(3, 1.95, 14, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 5 + x) * 0.07); g.computeVertexNormals(); this.geo('two:Fabric019', g, this.m(x, 1.18, z), new THREE.Color(0xe8e4d4)); C('Metal046B', x, 2.16, z, 0.015, 0.015, 4, 4, 0xffffff, { rz: Math.PI / 2, center: true }); break; }
      case 'desk': { B('Wood067', x, 0.74, z, 1.6, 0.06, 0.8, 0xc09878); for (const s of [-0.55, 0.55]) B('Wood067', x + s, 0, z, 0.44, 0.74, 0.7, 0xa88468); break; }
    }
  }
  palm(x: number, z: number, h: number, rr: () => number) {
    this.cyl('Wood051' in TEX ? 'Wood051' : 'Wood060', x, 0.3, z, 0.05, 0.08, h, 5, 0x8a7458);
    for (let k = 0; k < 8; k++) { const g = new THREE.PlaneGeometry(0.42, 1.5, 1, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getY(i) + 0.75) / 1.5; P.setXYZ(i, P.getX(i), Math.sin(t * 1.9) * 0.75, t * 1.15); } g.computeVertexNormals(); const v = 0.6 + rr() * 0.4; this.geo('cut:frond', g, this.m(x, h + 0.22, z, k * 0.785 + rr() * 0.3, -0.15 + rr() * 0.3), new THREE.Color(v, v, v), { flat: true }); }
  }

  fixtures() {
    const sph = new THREE.IcosahedronGeometry(0.17, 1), neon = new THREE.BoxGeometry(1.2, 0.07, 0.14), bulb = new THREE.IcosahedronGeometry(0.07, 0);
    for (const l of LIGHTS) {
      const i = roomGrid[ix(Math.floor(l.x), Math.floor(l.z))], r = ROOMS[Math.max(0, i)]; this.chunk = r.id;
      const c = new THREE.Color(...l.c).lerp(new THREE.Color(1, 1, 1), 0.35).getHex();
      if (l.fix === 'globe') { this.glow(sph, l.x, l.y, l.z, c, l.g); this.cyl('Metal007', l.x, l.y + 0.15, l.z, 0.02, 0.02, r.h - l.y - 0.15, 4); }
      if (l.fix === 'neon') { this.glow(neon, l.x, l.y, l.z, c, l.g); this.box('Metal011', l.x, l.y + 0.04, l.z, 1.3, r.h - l.y - 0.02, 0.22, 0xb0b0a0); }
      if (l.fix === 'bulb' && l.y > 2) { this.glow(bulb, l.x, l.y, l.z, c, l.g); this.cyl('Metal046B', l.x, l.y + 0.06, l.z, 0.012, 0.012, r.h - l.y - 0.05, 3); }
      if (l.fix === 'bulb' && l.y < 2) { this.glow(bulb, l.x, l.y - 0.18, l.z, c, l.g); this.cyl('Metal007', l.x, l.y - 0.2, l.z, 0.06, 0.18, 0.16, 7, 0x90a070); this.cyl('Metal007', l.x, 0.8, l.z, 0.015, 0.015, l.y - 1, 4); }
      if (l.fix === 'pool') for (const s of [-1.96, 1.96]) this.glow(new THREE.CircleGeometry(0.16, 8), l.x, -0.7, 7 + s, 0x9ffff0, l.g, s < 0 ? 0 : Math.PI);
    }
    // horloges
    const face = new THREE.CircleGeometry(0.34, 16), hg = new THREE.PlaneGeometry(0.035, 0.18), mg = new THREE.PlaneGeometry(0.022, 0.27); hg.translate(0, 0.08, 0); mg.translate(0, 0.12, 0);
    const black = new THREE.MeshBasicMaterial({ color: 0x100c08 }); this.mats.push(black);
    for (const [x, y, z, ry, room] of [[7, 3.98, 18.02, 0, 'h'], [22, 2.9, 14.02, 0, 'g'], [40, 2.9, 14.02, 0, 'g'], [38.98, 4, 6.5, -Math.PI / 2, 'b'], [30, 3.2, 18.02, 0, 'm'], [48, 2.6, 1.02, 0, 'c'], [19.4, 2.2, 22.98, Math.PI, 'l'], [22, 2.7, 33.02, 0, 's']] as [number, number, number, number, string][]) {
      this.chunk = room; this.geo('lum:clock', face, this.m(x, y, z, ry), new THREE.Color(0xffffff));
      const g = new THREE.Group(); g.position.set(x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02); g.rotation.y = ry; const h = new THREE.Mesh(hg, black), m = new THREE.Mesh(mg, black); g.add(h, m); this.g.add(g); this.clocks.push({ h, m });
    }
  }

  posts() {
    const pl = new THREE.PlaneGeometry(0.36, 0.48), lamp = new THREE.SphereGeometry(0.035, 6, 4);
    for (const q of POSTS) {
      const ry = Math.atan2(q.nx, q.nz), key = 'post' + q.n; TEX[key] ??= numTex(q.n); this.chunk = q.room;
      this.box('Wood027', q.x + q.nx * 0.03, 1.12, q.z + q.nz * 0.03, q.nx ? 0.06 : 0.5, 0.8, q.nx ? 0.5 : 0.06, 0xa08870);
      this.geo('lum:' + key, pl, this.m(q.x + q.nx * 0.07, 1.6, q.z + q.nz * 0.07, ry), new THREE.Color(0xffffff));
      this.box('Metal007', q.x + q.nx * 0.08, 1.16, q.z + q.nz * 0.08, q.nx ? 0.05 : 0.09, 0.14, q.nx ? 0.09 : 0.05);
      const m = this.glow(lamp, q.x + q.nx * 0.09, 1.94, q.z + q.nz * 0.09, 0x601008, 1); this.postLamps.set(q.n, m); this.glows.pop();
    }
  }

  signs() {
    const mk = (text: string, x: number, y: number, z: number, ry: number, w: number, h: number, tw: number, th: number, fg = '#e6dcb8', bg = '#22382e', size = 20) => {
      const key = 'sign:' + text + tw + fg; TEX[key] ??= signTex(text, tw, th, fg, bg, size); const q = this.geo.bind(this);
      q('lum:' + key, new THREE.PlaneGeometry(w, h), this.m(x, y, z, ry), new THREE.Color(0xffffff));
    };
    const names: Record<string, string> = {}; ROOMS.forEach((r) => (names[r.id] = r.short));
    for (const d of DOORS) {
      const cx = d.axis === 'z' ? d.x + d.n / 2 : d.x + 0.5, cz = d.axis === 'z' ? d.z + 0.5 : d.z + d.n / 2;
      for (const s of [-1, 1]) {
        const here = d.axis === 'z' ? roomGrid[ix(Math.floor(cx), d.z + s)] : roomGrid[ix(d.x + s, Math.floor(cz))], there = d.axis === 'z' ? roomGrid[ix(Math.floor(cx), d.z - s)] : roomGrid[ix(d.x - s, Math.floor(cz))];
        if (here < 0 || there < 0) continue; const r = ROOMS[here]; this.chunk = r.id;
        const t = ROOMS[there].service && !r.service ? 'SERVICE' : names[ROOMS[there].id], text = t === 'SERVICE' ? 'SERVICE' : t, tw = 24 + text.length * 14; const w = tw / 128 * 1.15;
        const y = Math.min(r.h - 0.17, DOOR_H + 0.26);
        mk(text, d.axis === 'z' ? cx : d.x + 0.5 + s * 0.53, y, d.axis === 'z' ? d.z + 0.5 + s * 0.53 : cz, d.axis === 'z' ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, w, 0.27, tw, 30, t === 'SERVICE' ? '#e8d8b0' : '#e6dcb8', t === 'SERVICE' ? '#5c1c14' : '#22382e');
      }
    }
    this.chunk = 'h'; mk('ÉTABLISSEMENT THERMAL\nDE VAUCREUSE', 7, 3.22, 18.03, 0, 2.9, 0.62, 300, 60, '#d8c078', '#1c2a24', 20);
    this.chunk = 'b'; mk('SILENCE', 15.03, 2.5, 9.6, Math.PI / 2, 1.2, 0.36, 120, 36, '#7c1a14', '#e4dcc0'); mk('PROFONDEUR 1 m 50', 27, 1.9, 1.03, 0, 1.9, 0.32, 230, 36, '#22405c', '#e4dcc0');
    this.chunk = 'c'; mk('UNE PERSONNE\nPAR CABINE', 40.03, 1.9, 6.6, Math.PI / 2, 1.3, 0.55, 150, 60, '#7c1a14', '#e4dcc0');
    this.chunk = 'g'; mk('DÉFENSE DE COURIR', 9, 2.1, 16.97, Math.PI, 1.9, 0.32, 230, 36, '#7c1a14', '#e4dcc0'); mk("L'ÉTABLISSEMENT\nVOUS REGARDE", 34.6, 2.0, 16.97, Math.PI, 1.6, 0.6, 180, 66, '#22405c', '#e4dcc0');
    this.chunk = 'v'; mk('10 MINUTES\nPAS UNE DE PLUS', 49.03, 1.9, 24, Math.PI / 2, 1.5, 0.6, 180, 66, '#7c1a14', '#e4dcc0');
    this.chunk = 'x'; mk('ÉTEIGNEZ\nDERRIÈRE VOUS', 9, 1.7, 30.03, 0, 1.4, 0.55, 170, 60, '#7c1a14', '#e4dcc0');
    this.chunk = 'i'; mk('LE REPOS\nEST OBLIGATOIRE', 13.97, 1.9, 35.6, -Math.PI / 2, 1.5, 0.6, 180, 66, '#22405c', '#e4dcc0');
  }

  // ------------------------------------------------------------ appareils
  devices() {
    this.chunk = 'l'; const s = SPOTS;
    this.box('paper', s.registre.x, 0.8, s.registre.z, 0.46, 0.035, 0.32, 0xffffff, { uv: 2.1 }); this.box('Wood027', s.registre.x, 0.79, s.registre.z, 0.5, 0.02, 0.36, 0x803828);
    const phone = (x: number, z: number, room: string) => { this.chunk = room; this.box('Metal046B', x, 0.8, z, 0.2, 0.1, 0.16, 0x484848); this.cyl('Metal007', x, 0.9, z + 0.02, 0.05, 0.05, 0.02, 8); this.box('Metal046B', x, 0.93, z - 0.03, 0.26, 0.05, 0.06, 0x303030); };
    phone(s.telLoge.x, s.telLoge.z - 0.15, 'l'); phone(s.telDir.x, s.telDir.z, 'd');
    // tableau à clefs
    this.chunk = 'l'; this.box('Wood027', 15.05, 1.2, 20.6, 0.08, 0.7, 0.9, 0xa08870); for (let i = 0; i < 12; i++) this.box('Metal007', 15.12, 1.32 + ((i / 4) | 0) * 0.2, 20.28 + (i % 4) * 0.21, 0.02, 0.1, 0.03);
    // disjoncteur
    this.chunk = 'k'; const b = s.disjoncteur; this.box('Metal011', 44.1, 1, b.z, 0.2, 1, 0.8, 0xa0a898); this.box('Metal046B', 44.02, 2, b.z, 0.06, 2, 0.06, 0xb0b0a0);
    const dyn = (key: string, geo: THREE.BufferGeometry, x: number, y: number, z: number, tint: number) => { const a = this.acc, c = this.chunk; this.acc = new Map(); this.chunk = 'dyn'; this.geo(key, geo, this.m(x, y, z), new THREE.Color(tint)); const ac = [...this.acc.values()][0]; this.acc = a; this.chunk = c; const m = this.toMesh(ac, this.matFor(key)); m.geometry.translate(-x, -y, -z); m.position.set(x, y, z); this.g.add(m); return m; };
    const lev = new THREE.BoxGeometry(0.34, 0.06, 0.06); lev.translate(0.17, 0, 0); this.lever = dyn('Metal007', lev, 44.2, 1.5, b.z, 0xe04030); this.lever.rotation.z = 0.8;
    // purge
    const v = new THREE.TorusGeometry(0.2, 0.035, 4, 10); this.valve = dyn('Metal046B', v, s.purge.x - 0.36, 1.3, s.purge.z, 0xd04030); this.valve.rotation.y = Math.PI / 2; this.box('Metal046B', s.purge.x - 0.58, 1.26, s.purge.z, 0.42, 0.08, 0.08, 0xb0a090);
    // gramophone : disque et pavillon
    this.chunk = 'm'; this.disc = dyn('Metal046B', new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14), s.gramophone.x + 0.02, 0.92, s.gramophone.z + 0.04, 0x606060); { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.05), new THREE.MeshBasicMaterial({ color: 0x5a2018 })); l.position.set(0.05, 0.012, 0); this.disc.add(l); }
    const horn = new THREE.CylinderGeometry(0.34, 0.04, 0.55, 10, 1, true); this.geo('two:Metal007', horn, this.m(s.gramophone.x - 0.12, 1.42, s.gramophone.z - 0.02, 0, 0.75, 0.25), new THREE.Color(0xffffff));
    // porte d'entrée
    this.chunk = 'h'; const door = new THREE.PlaneGeometry(2.6, 2.75); this.entree = dyn('entree', door, 1.06, 1.38, 23.5, 0xffffff); this.entree.rotation.y = Math.PI / 2;
    for (const k of [-1.4, 1.4]) this.box('Wood027', 1.04, 0, 23.5 + k, 0.16, 2.9, 0.2, 0xa08068); this.box('Wood027', 1.04, 2.76, 23.5, 0.16, 0.2, 3, 0xa08068);
    TEX['sign:SORTIE'] ??= signTex('SORTIE', 110, 30, '#d8ffe0', '#0c5c30', 20); this.geo('lum:sign:SORTIE', new THREE.PlaneGeometry(0.95, 0.26), this.m(1.05, 3.15, 23.5, Math.PI / 2), new THREE.Color(0xffffff));
  }

  makeDoors() {
    const q = MDL.Door_Ward_01, mat = worldMat('door', q.tex);
    for (const d of DOORS) {
      const v: DoorView = { pivots: [], id: d.id }; this.doors.push(v); if (d.kind === 'arch') continue;
      if (d.kind === 'cloth') { const g = new THREE.PlaneGeometry(0.98, 2.2, 6, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(i * 2.1) * 0.06); g.computeVertexNormals(); this.leaf(v, g, 'two:Fabric019', d, 0.5, 0, 1, 0x90a89c, 1.1); continue; }
      for (let k = 0; k < d.n; k++) { const g = q.geo.clone(); g.scale(0.92, 1.1, 1); const s = d.n === 1 ? 1 : k === 0 ? 1 : -1; g.translate(0.5 * s, 0, 0); this.leaf(v, g, null, d, s === 1 ? k + 0.01 : k + 0.99, s, s, d.service ? 0xc8a898 : 0xffffff, 0); }
    }
    void mat;
  }
  leaf(v: DoorView, g: THREE.BufferGeometry, key: string | null, d: { x: number; z: number; axis: string }, off: number, _k: number, s: number, tint: number, y: number) {
    const x = d.axis === 'z' ? d.x + off : d.x + 0.5, z = d.axis === 'z' ? d.z + 0.5 : d.z + off, save = this.acc, c = this.chunk; this.acc = new Map(); this.chunk = 'dyn';
    const ry = d.axis === 'z' ? 0 : -Math.PI / 2; this.geo('k', g, this.m(x, y, z, ry), new THREE.Color(tint)); const a = [...this.acc.values()][0]; this.acc = save; this.chunk = c;
    // éclairage : moyenne des deux côtés
    const n = a.p.length / 3; for (let i = 0; i < n; i++) { const nx = a.n[i * 3], nz = a.n[i * 3 + 2], L = bake(a.p[i * 3], a.p[i * 3 + 1], a.p[i * 3 + 2], nx, 0, nz, x + (d.axis === 'x' ? Math.sign(nx || 1) * 0.8 : (d.axis === 'z' ? 0 : 0)), z + (d.axis === 'z' ? Math.sign(nz || 1) * 0.8 : 0.4 * s), 0.9); a.l0.splice(i * 3, 3, L[0], L[1], L[2]); a.l1.splice(i * 3, 3, L[3], L[4], L[5]); a.l2.splice(i * 3, 3, L[6], L[7], L[8]); }
    const m = this.toMesh(a, key ? this.matFor(key) : worldMat('door', MDL.Door_Ward_01.tex)); m.geometry.applyMatrix4(this.m(x, 0, z, ry).invert());
    const p = new THREE.Object3D(); p.position.set(x, 0, z); p.rotation.y = ry; const inner = new THREE.Object3D(); inner.add(m); p.add(inner); this.g.add(p); v.pivots.push({ g: inner, s });
  }

  makeGlass() {
    this.glassMat = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: true, fog: false,
      uniforms: { uW: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uTime: U.uTime, uG1: U.uG1, uL: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_Position = p; }',
      fragmentShader: `varying vec3 vP; uniform vec4 uW[10]; uniform float uTime, uG1;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ vec2 c = floor(vP.xy * vec2(26.0, 26.0)); float n = h(c);
          vec3 col = mix(vec3(0.035, 0.12, 0.11), vec3(0.10, 0.34, 0.30), smoothstep(0.6, 2.6, vP.y) * 0.7 + 0.3) * (0.85 + 0.3 * n);
          col *= 0.8 + 0.2 * sin(uTime * 0.7 + vP.x * 0.6);
          vec2 q = vP.xy + (vec2(h(c + 1.0), h(c + 2.0)) - 0.5) * 0.10;
          for (int i = 0; i < 10; i++) { if (uW[i].w <= 0.0) continue; float d = uW[i].z - 17.5; if (d < 0.0 || d > 4.0) continue;
            float s = 0.05 + 0.085 * d, dx = q.x - uW[i].x, top = uW[i].y;
            float body = smoothstep(0.24 + s, 0.24 - s * 0.6, abs(dx)) * smoothstep(top - 0.22 + s, top - 0.32 - s * 0.4, q.y);
            float head = smoothstep(0.15 + s * 0.8, 0.13 - s * 0.6, length(vec2(dx, (q.y - top + 0.10) * 0.85)));
            col *= 1.0 - 0.93 * max(body, head) * exp(-d * 0.24) * uW[i].w; }
          vec2 g = abs(fract(vP.xy * vec2(1.0, 1.25)) - 0.5); if (max(g.x, g.y) > 0.475) col *= 0.25;
          gl_FragColor = vec4(col * (0.35 + 0.65 * uG1), 1.0); }`,
    });
    for (const g of GLASS) {
      if (!g.clear) { const p = new THREE.PlaneGeometry(g.n, 1.6); p.translate(g.x + g.n / 2, 1.7, g.z + 0.5); const m = new THREE.Mesh(p, this.glassMat); this.g.add(m); }
      else { const p = new THREE.PlaneGeometry(g.n, 1.6), m = new THREE.Mesh(p, this.clearMat); m.position.set(g.x + g.n / 2, 1.7, g.z + 0.5); this.g.add(m); }
      this.chunk = 'V' + ((g.x / 8) | 0); for (let k = 0; k <= g.n; k++) this.box('Metal046B', g.x + k, 0.9, g.z + 0.5, 0.06, 1.6, 0.08, 0x90a890); 
    }
    this.flush();
  }

  water(floodOn: boolean) {
    const mk = (w: number, d: number, x: number, y: number, z: number, res: number, alpha: number, tint: number, amp: number) => {
      const r = new Reflector(new THREE.PlaneGeometry(w, d), {
        textureWidth: res, textureHeight: Math.round(res * 0.56), clipBias: 0.002, multisample: 0,
        shader: {
          name: 'Eau', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: U.uTime, uA: { value: alpha }, uC: { value: new THREE.Color(tint) }, uAmp: { value: amp }, uG0: U.uG0 },
          vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying vec3 vE; void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uT, uA, uAmp, uG0; uniform vec3 uC; varying vec4 vUv; varying vec3 vW; varying vec3 vE;
            void main(){ vec2 p = floor(vW.xz * 14.0) / 14.0; vec2 o = vec2(sin(p.x * 2.3 + uT * 0.9) + sin(p.y * 3.1 - uT * 1.2 + p.x), cos(p.y * 2.7 + uT * 0.8) + sin(p.x * 4.1 + uT)) * uAmp;
              vec4 u = vUv; u.xy += o * u.w; vec3 r = texture2DProj(tDiffuse, u).rgb; float f = pow(1.0 - clamp(normalize(vE).y, 0.0, 1.0), 2.5);
              vec3 c = uC * (0.25 + 0.75 * uG0) * (1.0 + 0.25 * o.x / max(uAmp, 1e-4) * 0.5) + r * (0.35 + 0.65 * f); gl_FragColor = vec4(c, clamp(uA + f * 0.5, 0.0, 1.0)); }`,
        } as any,
      });
      const m = r.material as THREE.ShaderMaterial; m.transparent = true; m.depthWrite = false; r.rotation.x = -Math.PI / 2; r.position.set(x, y, z); this.g.add(r); const o = r.onBeforeRender; let k = 0; r.onBeforeRender = function (...a: any[]) { if (k++ % 2 === 0) (o as any).apply(r, a); }; return r;
    };
    const w = POOL.x1 - POOL.x0 + 1, d = POOL.z1 - POOL.z0 + 1, cx = POOL.x0 + w / 2, cz = POOL.z0 + d / 2;
    this.pool = mk(w, d, cx, -0.16, cz, 384, 0.55, 0x04201c, 0.012);
    this.poolFlat = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0x0c3a34, transparent: true, opacity: 0.7 })); this.poolFlat.rotation.x = -Math.PI / 2; this.poolFlat.position.copy(this.pool.position); this.poolFlat.visible = false; this.g.add(this.poolFlat);
    if (floodOn) { this.flood = mk(W, H, W / 2, 0.035, H / 2, 512, 0.3, 0x010605, 0.006); this.pool.visible = false; this.poolFlat.visible = true; }
  }

  makeProbes() {
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { if (!grid[ix(x, z)]) continue; const L = bake(x + 0.5, 1.2, z + 0.5, 0, 0, 0, x + 0.5, z + 0.5, 1); this.probes.set(L, ix(x, z) * 9); }
  }
  probe(x: number, z: number, out: THREE.Color) {
    const o = ix(Math.max(0, Math.min(W - 1, Math.floor(x))), Math.max(0, Math.min(H - 1, Math.floor(z)))) * 9, p = this.probes, a = U.uG0.value, b = U.uG1.value, c = U.uG2.value;
    return out.setRGB(p[o] * a + p[o + 3] * b + p[o + 6] * c, p[o + 1] * a + p[o + 4] * b + p[o + 7] * c, p[o + 2] * a + p[o + 5] * b + p[o + 8] * c);
  }
  /** Clarté d'un lieu entre 0 et 1, telle que la voit un veilleur. */
  light(x: number, z: number) { const c = this.probe(x, z, tmpC); return Math.min(1, (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * 2.6); }

  setClock(t: number) { const m = 22 * 60 + t; for (const c of this.clocks) { c.m.rotation.z = -(m % 60) / 60 * Math.PI * 2; c.h.rotation.z = -((m / 60) % 12) / 12 * Math.PI * 2; } }
  setGlow() { const k = [U.uG0.value, U.uG1.value, U.uG2.value]; this.clearMat.color.setRGB(0.30, 0.46, 0.42).multiplyScalar(0.05 + 0.6 * k[0]); for (const g of this.glows) g.m.color.copy(g.c).multiplyScalar(0.04 + 1.25 * k[g.g]); }

  dispose() {
    this.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.pool.dispose(); this.flood?.dispose(); this.glows.forEach((g) => g.m.dispose()); this.mats.forEach((m) => m.dispose()); this.glassMat.dispose(); this.clearMat.dispose();
  }
}
const tmpC = new THREE.Color();
export { BOXES, patch };
