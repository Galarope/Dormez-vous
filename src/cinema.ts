// Scènes sans joueur : écran titre et fins.
import * as THREE from 'three';
import { audio } from './audio';
import { Gfx, U } from './gfx';
import { HUES, Watchman } from './ghost';
import { F_LAMP } from './run';
import { World } from './world';

export type Kind = 'title' | 'A' | 'B' | 'C';
interface Man { m: Watchman; x: number; z: number; yaw: number; on: boolean; a: number; seen: boolean }

export class Cinema {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 70); world: World; men: Man[] = []; spots: THREE.SpotLight[] = []; t = 0; dawn: THREE.PointLight | null = null; glow: THREE.Mesh | null = null; fade = 1; white = 0; flags = 0;
  constructor(public kind: Kind, public gfx: Gfx, public n: number, public bright: number) {
    this.world = new World(kind === 'A' ? 6 : kind === 'C' ? 4 : 1, kind === 'A'); this.scene.add(this.world.g);
    const fc = kind === 'A' ? 0x060a0e : kind === 'B' ? 0x0c0e10 : 0x050b0a; this.scene.fog = new THREE.FogExp2(fc, kind === 'C' ? 0.05 : 0.026); this.scene.background = new THREE.Color(fc);
    const cnt = kind === 'title' ? Math.max(3, Math.min(6, n)) : kind === 'A' ? 7 : kind === 'B' ? 6 : 5;
    for (let i = 0; i < cnt; i++) { const m = new Watchman(kind === 'B' && i === 0 ? 0 : Math.min(5, cnt - i), i + 1, HUES[i % HUES.length]); this.scene.add(m.root, m.beam, m.halo); this.men.push({ m, x: 0, z: 0, yaw: 0, on: true, a: i / cnt, seen: true }); }
    for (let i = 0; i < 4; i++) { const l = new THREE.SpotLight(0xffffff, 0, 24, 0.44, 0.55, 1.1); l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.1; l.shadow.bias = -0.004; this.scene.add(l, l.target); this.spots.push(l); }
    if (kind === 'B') { this.dawn = new THREE.PointLight(0xffe2b0, 0, 26, 1.1); this.dawn.position.set(2.2, 2.2, 23.5); this.scene.add(this.dawn); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.75), new THREE.MeshBasicMaterial({ color: 0, fog: false })); this.glow.position.set(1.08, 1.38, 23.5); this.glow.rotation.y = Math.PI / 2; this.scene.add(this.glow); }
  }
  place(q: Man, x: number, z: number, yaw: number, dt: number, look = yaw, pitch = 0) {
    const mv = this.t < 0.05 ? 0 : Math.hypot(x - q.x, z - q.z); q.x = x; q.z = z; q.yaw = yaw; q.m.pose({ x, z, yaw, pitch, flags: q.on ? F_LAMP : 0, alive: true }, mv, Math.max(dt, 1e-3), look, pitch, this.t); this.world.probe(x, z, q.m.probe.value);
    const p = q.m.lampPos(v1), d = v2.set(-Math.sin(look) * Math.cos(pitch), Math.sin(pitch), -Math.cos(look) * Math.cos(pitch)); q.m.root.visible = q.seen; q.m.beam.visible = q.m.halo.visible = q.on && q.seen;
    q.m.beam.position.copy(p); q.m.beam.scale.set(6, 6, 6.5); q.m.beam.lookAt(v3.copy(p).add(d)); q.m.beamMat.uniforms.uT.value = this.t; q.m.beamMat.uniforms.uA.value = 0.34; const tc = Math.max(0, v3.copy(this.cam.position).sub(p).normalize().dot(d)); q.m.halo.position.copy(p).addScaledVector(d, 0.05); const s = 0.5 + 2.6 * tc ** 3; q.m.halo.scale.set(s, s, 1); (q.m.halo.material as THREE.SpriteMaterial).opacity = 0.3 + 0.7 * tc;
  }
  light() { const a = this.men.filter((q) => q.on && q.seen).sort((p, q) => Math.hypot(p.x - this.cam.position.x, p.z - this.cam.position.z) - Math.hypot(q.x - this.cam.position.x, q.z - this.cam.position.z)); this.spots.forEach((s, i) => { const q = a[i]; if (!q) { s.intensity = 0; return; } q.m.lampPos(s.position); s.color.set((q.m.bulb.material as THREE.MeshBasicMaterial).color); s.intensity = 14; const l = q.m.headYaw; s.target.position.set(s.position.x - Math.sin(l) * 4, s.position.y - 0.25, s.position.z - Math.cos(l) * 4); s.target.updateMatrixWorld(); }); }
  update(dt: number) {
    this.t += dt; const t = this.t; U.uTime.value += dt; const u = this.gfx.post.uniforms, c = this.cam; let near = 0, sat = 1; this.fade = Math.max(0, 1 - t * 0.6);
    if (this.kind === 'title') {
      U.uG0.value = 0.34; U.uG1.value = 0.9; U.uG2.value = 0; const P = 2 * (19.4 + 8.2), sp = 1.5;
      this.men.forEach((q, i) => { const back = -i * P / this.men.length; let d = (((t * sp + back + 9) % P) + P) % P, x, z, y; if (d < 19.4) { x = 17.3 + d; z = 11; y = -Math.PI / 2; } else if ((d -= 19.4) < 8.2) { x = 36.7; z = 11 - d; y = 0; } else if ((d -= 8.2) < 19.4) { x = 36.7 - d; z = 2.8; y = Math.PI / 2; } else { d -= 19.4; x = 17.3; z = 2.8 + d; y = Math.PI; } this.place(q, x, z, y, dt, y + Math.sin(t * 0.5 + i * 2) * 0.5, -0.1); });
      c.position.set(16.1 + Math.sin(t * 0.07) * 0.5, 1.75 + Math.sin(t * 0.11) * 0.12, 7.4 + Math.sin(t * 0.05) * 1.6); c.lookAt(30, 1.25, 6.9);
    } else if (this.kind === 'A') {
      U.uG0.value = Math.max(0, 0.35 - t * 0.03); U.uG1.value = 0.7; U.uG2.value = 0; sat = 0.6; const R = 3.6 - Math.min(0.5, t * 0.02);
      this.men.forEach((q, i) => { const a = i / this.men.length * Math.PI * 2 + t * 0.32; const x = 27 + Math.cos(a) * R * 1.05, z = 7 + Math.sin(a) * R * 0.95; const y = Math.atan2(-Math.cos(a + Math.PI / 2), -Math.sin(a + Math.PI / 2)), inn = Math.atan2(-(27 - x), -(7 - z)), k = Math.min(1, Math.max(0, t - 5) / 4); this.place(q, x, z, y, dt, y + (inn - y - Math.round((inn - y) / 6.2832) * 6.2832) * k * 0.85, -0.05); });
      const a = -0.6 + t * 0.035, r = 8.2 - Math.min(3, t * 0.1); c.position.set(27 + Math.cos(a) * r * 1.1, 1.5 + Math.min(3.7, t * 0.17), 7 + Math.sin(a) * r * 0.62); c.lookAt(27, 0.7, 7); near = 0.1;
    } else if (this.kind === 'B') {
      const d = Math.min(1, Math.max(0, (t - 6) / 9)); U.uG0.value = Math.max(0, 0.7 - t * 0.1); U.uG1.value = 0.8; U.uG2.value = 0; sat = 0.45 + d * 0.65;
      const walk = Math.min(6.1, Math.max(0, t - 6.5) * 0.78); this.men.forEach((q, i) => { if (i === 0) { q.on = t < 6; q.seen = walk < 6.05; this.place(q, 7.6 - walk, 23.5, t < 5.5 ? -Math.PI / 2 : Math.PI / 2, dt, t < 4.8 ? -Math.PI / 2 + 0.0 : Math.PI / 2, 0); } else { const a = [[4.2, 27.4], [6.8, 19.4], [9, 18.9], [7.6, 27.7], [3.2, 19]][i - 1]; const off = 7.5 + i * 1.5; if (q.on && t > off) { q.on = false; audio.lamp(false); } q.seen = t < off + 0.35; this.place(q, a[0], a[1], Math.atan2(-(7.6 - a[0]), -(23.5 - a[1])), dt); } });
      this.dawn!.intensity = d * d * 26; (this.glow!.material as THREE.MeshBasicMaterial).color.setRGB(d * 2.6, d * 2.2, d * 1.7); this.glow!.visible = d > 0.01; this.world.entree.visible = d < 0.02; (this.scene.fog as THREE.FogExp2).color.setRGB(0.045 + d * 0.32, 0.05 + d * 0.26, 0.06 + d * 0.17); (this.scene.background as THREE.Color).copy((this.scene.fog as THREE.FogExp2).color);
      c.position.set(9.7 - Math.min(2, t * 0.09), 1.6, 23.9 + Math.sin(t * 0.2) * 0.1); c.lookAt(1, 1.45, 23.45); this.white = Math.max(0, Math.min(1, (t - 17) / 7));
    } else {
      U.uG0.value = 0.12; U.uG1.value = 0.8; U.uG2.value = Math.sin(t * 23) > 0.6 ? 0.6 : 0.05; sat = 0.6; near = Math.min(0.9, t * 0.06);
      this.men.forEach((q, i) => { const a = Math.PI / 2 + (i - 2) * 0.27, r = Math.max(1.9, 9.5 - t * 0.5 - (i % 2) * 0.6), x = 27 + Math.sin(a) * r, z = 15.5 + Math.cos(a) * r * 0.55; this.place(q, x, Math.max(14.4, Math.min(16.6, z)), Math.atan2(x - 27, z - 15.5), dt); }); c.position.set(27, 1.62, 15.5); c.lookAt(35, 1.5, 15.5);
    }
    this.light(); this.world.setGlow(); this.world.setClock(this.kind === 'B' && t > 10 ? 481 : this.kind === 'title' ? (t % 480) : 120);
    this.world.pool.visible = !this.world.flood && this.kind === 'title'; this.world.poolFlat.visible = !this.world.pool.visible;
    u.uT.value = U.uTime.value; u.uNear.value = near; u.uSeen.value = this.kind === 'C' ? Math.max(0, t - 12) * 0.12 : 0; u.uWear.value = 2; u.uBright.value = 1.6 * this.bright ** 1.7; u.uTint.value.setRGB(...(this.kind === 'B' ? [1.02, 0.98, 0.9] : this.kind === 'A' ? [0.82, 0.95, 1.05] : this.kind === 'C' ? [1.05, 0.86, 0.8] : [0.84, 1.02, 0.96]) as [number, number, number]); u.uSat.value = sat; u.uFade.value = this.fade; u.uFlash.value = this.white; u.uCine.value = this.kind === 'title' ? 0 : 1;
    audio.listener(c.position.x, c.position.y, c.position.z, 0);
  }
  dispose() { this.men.forEach((q) => { this.scene.remove(q.m.root, q.m.beam, q.m.halo); q.m.dispose(); }); this.world.dispose(); this.spots.forEach((s) => s.dispose()); this.dawn?.dispose(); }
}
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
