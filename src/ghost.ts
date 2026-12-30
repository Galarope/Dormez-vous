// Le veilleur vu de l'extérieur : un corps bas en polygones, une lampe, un visage effacé.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEX } from './assets';
import { patch } from './gfx';
import { faceTex } from './paint';
import { F_CROUCH, F_LAMP, F_PUNCH, Pose, Run } from './run';

export const HUES = [0xffc27a, 0x9fe0ff, 0xb8f08a, 0xff9c8c, 0xd8b0ff, 0xfff0b0, 0x8cf0d8, 0xffb0dc];
export const CSS_HUES = ['#d9822b', '#2f7fb8', '#4f8f2f', '#c4442f', '#8a55b8', '#9a8420', '#1f8f78', '#b8447f'];

const beamFrag = `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uC; uniform float uA; uniform float uT;
  void main(){ float k = clamp(vP.z, 0.0, 1.0); float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.3); float a = uA * e * pow(1.0 - k, 1.5) * (0.85 + 0.15 * sin(vP.z * 22.0 - uT * 1.3 + vP.x * 9.0)); gl_FragColor = vec4(uC * a, a); }`;

/** Réunit les pièces d'un même membre par matière : trois fois moins d'appels de dessin. */
function fuse(bone: THREE.Object3D, keep: THREE.Object3D) {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(); const old = bone.children.filter((o) => (o as THREE.Mesh).isMesh && o !== keep) as THREE.Mesh[];
  for (const o of old) { o.updateMatrix(); const g = o.geometry.toNonIndexed().applyMatrix4(o.matrix), ms = Array.isArray(o.material) ? o.material : [o.material]; const parts: [THREE.Material, number, number][] = ms.length > 1 ? o.geometry.groups.map((q) => [ms[q.materialIndex!], q.start, q.count]) : [[ms[0], 0, g.attributes.position.count]];
    for (const [m, s, n] of parts) { const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k] as THREE.BufferAttribute; h.setAttribute(k, new THREE.BufferAttribute((a.array as Float32Array).slice(s * a.itemSize, (s + n) * a.itemSize), a.itemSize)); } if (!by.has(m)) by.set(m, []); by.get(m)!.push(h); }
    o.geometry.dispose(); g.dispose(); bone.remove(o); }
  for (const [m, l] of by) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = true; bone.add(o); l.forEach((g) => g.dispose()); }
}

export class Watchman {
  root = new THREE.Group(); body = new THREE.Group(); torso = new THREE.Group(); head = new THREE.Group();
  legL = new THREE.Group(); legR = new THREE.Group(); shinL = new THREE.Group(); shinR = new THREE.Group(); armL = new THREE.Group(); armR = new THREE.Group(); lampG = new THREE.Group();
  probe = { value: new THREE.Color() }; jitter = { value: 0 };
  beam: THREE.Mesh; bulb: THREE.Mesh; halo: THREE.Sprite; beamMat: THREE.ShaderMaterial;
  phase = 0; bodyYaw = 0; crouch = 0; mats: THREE.Material[] = []; headYaw = 0; init = false;

  constructor(public wear: number, seed: number, hue: number) {
    const mk = (tex: THREE.Texture | null, c: number) => { const m = patch(new THREE.MeshLambertMaterial({ map: tex, color: c }), this.probe, this.jitter, false); this.mats.push(m); return m; };
    const coat = mk(TEX.Fabric030, 0x9aa4b8), trou = mk(TEX.Fabric030, 0x6c7484), skin = mk(null, 0xa8937a), brass = mk(TEX.Metal007, 0xffffff), dark = mk(null, 0x15161a), face = mk(faceTex(wear, seed), 0xffffff);
    const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const cyl = (a: number, b: number, h: number, s = 6) => new THREE.CylinderGeometry(a, b, h, s), box = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c);
    // l'avant du corps regarde -Z, comme la caméra
    for (const [leg, shin, s] of [[this.legL, this.shinL, -1], [this.legR, this.shinR, 1]] as const) {
      leg.position.set(0.1 * s, 0.88, 0); add(leg, cyl(0.095, 0.08, 0.44), trou, 0, -0.22); shin.position.set(0, -0.44, 0); add(shin, cyl(0.078, 0.07, 0.4), trou, 0, -0.2); add(shin, box(0.11, 0.09, 0.27), dark, 0, -0.4, -0.05); leg.add(shin); this.body.add(leg);
    }
    this.torso.position.y = 0.86; this.body.add(this.torso);
    add(this.torso, cyl(0.19, 0.245, 0.42, 8), coat, 0, -0.06); add(this.torso, cyl(0.235, 0.19, 0.4, 8), coat, 0, 0.33); add(this.torso, box(0.44, 0.1, 0.22), coat, 0, 0.53); add(this.torso, cyl(0.2, 0.2, 0.05, 8), dark, 0, 0.14);
    for (let i = 0; i < 3; i++) add(this.torso, box(0.028, 0.028, 0.02), brass, 0.05, 0.24 + i * 0.1, -0.215);
    add(this.torso, box(0.16, 0.2, 0.07), dark, -0.2, 0.02, -0.12); add(this.torso, cyl(0.055, 0.055, 0.04, 10), brass, -0.2, 0.05, -0.165, Math.PI / 2); // le mouchard, en bandoulière
    this.head.position.y = 0.6; this.torso.add(this.head); add(this.head, cyl(0.055, 0.06, 0.1), skin, 0, 0.02);
    const hg = box(0.19, 0.25, 0.21); add(this.head, hg, [skin, skin, skin, skin, skin, face], 0, 0.17); add(this.head, cyl(0.135, 0.115, 0.1, 9), coat, 0, 0.33); add(this.head, box(0.21, 0.02, 0.12), dark, 0, 0.285, -0.14); add(this.head, box(0.05, 0.05, 0.02), brass, 0, 0.33, -0.125);
    for (const [arm, s] of [[this.armL, -1], [this.armR, 1]] as const) {
      arm.position.set(0.25 * s, 0.52, 0); this.torso.add(arm); add(arm, cyl(0.065, 0.055, 0.32), coat, 0, -0.14);
      const f = new THREE.Group(); f.position.y = -0.28; f.name = 'f'; arm.add(f); add(f, cyl(0.053, 0.045, 0.28), coat, 0, -0.12); add(f, box(0.07, 0.09, 0.07), skin, 0, -0.29);
      if (s === 1) { this.lampG.position.set(0, -0.3, 0); f.add(this.lampG); }
    }
    add(this.lampG, cyl(0.035, 0.028, 0.2, 7), dark, 0, 0, -0.06, Math.PI / 2); add(this.lampG, cyl(0.05, 0.04, 0.06, 7), brass, 0, 0, -0.18, Math.PI / 2);
    const bm = new THREE.MeshBasicMaterial({ color: hue }); this.mats.push(bm); this.bulb = new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), bm); this.bulb.position.z = -0.215; this.bulb.rotation.y = Math.PI; this.lampG.add(this.bulb);
    this.root.add(this.body); for (const b of [this.legL, this.legR, this.shinL, this.shinR, this.torso, this.head, this.armL, this.armR, this.armL.getObjectByName('f')!, this.armR.getObjectByName('f')!, this.lampG]) fuse(b, this.bulb);
    // faisceau : cône additif, base à l'opposé
    const c = new THREE.CylinderGeometry(0.42, 0.012, 1, 14, 6, true); c.translate(0, 0.5, 0); c.rotateX(Math.PI / 2);
    this.beamMat = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(hue) }, uA: { value: 0.3 }, uT: { value: 0 } }, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * (normal / vec3(1.0, 1.0, 1.0))); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: beamFrag, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(c, this.beamMat); this.beam.frustumCulled = false; this.mats.push(this.beamMat);
    const sm = new THREE.SpriteMaterial({ map: flareTex(), color: hue, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); this.halo = new THREE.Sprite(sm); this.mats.push(sm);
    this.root.traverse((o) => { o.frustumCulled = false; });
  }

  /** move : distance parcourue depuis la dernière image ; look : lacet de la tête (peut suivre le joueur). */
  pose(p: Pose, move: number, dt: number, lookYaw: number, lookPitch: number, t: number) {
    if (!this.init) { this.bodyYaw = p.yaw; this.headYaw = lookYaw; this.init = true; }
    const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
    this.bodyYaw += wrap(p.yaw - this.bodyYaw) * Math.min(1, dt * 9); this.headYaw += wrap(lookYaw - this.headYaw) * Math.min(1, dt * 12);
    this.phase += move * 4.1; const sp = Math.min(1, move / Math.max(dt, 1e-3) / 2.2);
    this.crouch += (((p.flags & F_CROUCH) ? 1 : 0) - this.crouch) * Math.min(1, dt * 8); const cr = this.crouch;
    this.root.position.set(p.x, 0, p.z); this.body.rotation.y = this.bodyYaw;
    const s = Math.sin(this.phase) * 0.55 * sp, idle = Math.sin(t * 1.3) * 0.01;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.035 * sp - 0.42 * cr;
    this.legL.rotation.x = s + cr * 1.15; this.legR.rotation.x = -s + cr * 1.15; this.shinL.rotation.x = -Math.max(0, -s) * 1.1 - cr * 1.75; this.shinR.rotation.x = -Math.max(0, s) * 1.1 - cr * 1.75;
    this.torso.rotation.x = -0.04 - sp * 0.05 - cr * 0.35 + idle; this.torso.rotation.y = Math.sin(this.phase) * 0.06 * sp;
    const hy = Math.max(-1.5, Math.min(1.5, wrap(this.headYaw - this.bodyYaw))); this.head.rotation.y = hy; this.head.rotation.x = lookPitch * 0.8 + cr * 0.3;
    const lit = (p.flags & F_LAMP) !== 0, pun = (p.flags & F_PUNCH) !== 0;
    this.armL.rotation.x = pun ? 1.3 : -s * 0.7; (this.armL.getObjectByName('f') as THREE.Object3D).rotation.x = pun ? 0.7 : 0.2;
    const up = lit ? 1 : 0; this.armR.rotation.x = up * 0.55 + (1 - up) * s * 0.7; const f = this.armR.getObjectByName('f') as THREE.Object3D; f.rotation.x = up * 0.95 + 0.1; this.lampG.rotation.x = -(0.65 + 0.95 - Math.PI) * 0 - (this.armR.rotation.x + f.rotation.x + this.torso.rotation.x) + p.pitch;
    this.bulb.visible = lit; this.jitter.value = 0.012 * this.wear + (this.wear > 3 ? 0.02 : 0);
  }
  lampPos(out: THREE.Vector3) { this.bulb.updateWorldMatrix(true, false); return out.setFromMatrixPosition(this.bulb.matrixWorld); }
  dispose() { this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.beam.geometry.dispose(); this.mats.forEach((m) => m.dispose()); }
}
let ft: THREE.Texture | null = null;
/** Éblouissement d'une lampe vue de face : un point brûlé, une traînée, presque rien autour. */
export function flareTex() {
  if (ft) return ft; const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v), e = Math.max(0, 1 - r); const a = Math.exp(-r * r * 260) + 0.085 * Math.exp(-r * 7) * e + 0.22 * Math.exp(-Math.abs(v) * 42 - Math.abs(u) * 5) * e + 0.05 * Math.exp(-Math.abs(u) * 50 - Math.abs(v) * 9) * e, o = (y * n + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.round(255 * Math.min(1, a) ** (1 / 2.2)); im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; return ft;
}
let ht: THREE.Texture | null = null;
export function haloTex() {
  if (ht) return ht; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!, r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  ht = new THREE.CanvasTexture(c); return ht;
}

export interface Echo {
  run: Run; man: Watchman; index: number; pose: Pose; last: { x: number; z: number }; wear: number; q: number;
  sus: number; seeing: number; hear: number; stepD: number; punch: number; wasAlive: boolean; dist: number; frozen: Pose | null; doorHint: number; lookYaw: number; steps: number; hum: number;
}
