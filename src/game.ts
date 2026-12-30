// Le cœur du jeu : une nuit simulée à pas fixe, les veilleurs passés, ce qu'ils voient.
import * as THREE from 'three';
import { audio, Audio, Voice } from './audio';
import { Gfx, U } from './gfx';
import { Echo, HUES, Watchman, haloTex } from './ghost';
import { BOXES, DOORS, H, POSTS, SPOTS, VITRE, W, collide, grid, isDoorLocked, ix, postByN, roomAt, sight } from './map';
import { CUT_LEN, DIFFS, Diff, GRAMO_LEN, NIGHTS, Night, PURGE_LEN, T_CUT, T_GRAMO, T_OFF, T_PURGE, T_TEL, T_VITRE0, T_VITRE1, TEL_LEN, Task } from './nights';
import { F_CROUCH, F_LAMP, F_PUNCH, F_RUN, Mark, Pose, RATE, Run, hhmm } from './run';
import { World } from './world';

export const DT = 1 / 60;
const HUM = 0.62;
export interface Settings { master: number; sfx: number; amb: number; mus: number; sens: number; bright: number; fov: number; invert: boolean; cues: boolean; grain: number; def: number; shadows: boolean; bob: boolean }
export const DEFAULTS: Settings = { master: 0.8, sfx: 1, amb: 0.8, mus: 0.8, sens: 1, bright: 1, fov: 74, invert: false, cues: false, grain: 1, def: 270, shadows: true, bob: true };

export interface Input { f: number; s: number; run: boolean; use: boolean; dx: number; dy: number; tapLamp: boolean; tapCrouch: boolean; tapUse: boolean; plan: boolean }
export type FailKind = 'vu' | 'retard' | 'anomalie';
export interface Hooks {
  fail(k: FailKind, info: { night?: number; t: number; room: string; text?: string }): void;
  done(run: Run): void;
  ending(k: 'A' | 'B'): void;
  leaf(n: Night): void;
  say(text: string, dur?: number, cls?: string): void;
}

const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const BW = [0.299, 0.587, 0.114]; void BW;

export interface Prompt { key: string; label: string; hold: number; x: number; z: number; go: () => void; bad?: string }

export class Night3D {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(74, 16 / 9, 0.05, 60);
  world: World; echoes: Echo[] = []; voices: Voice[] = []; run = new Run();
  t = 0; acc = 0; over = false; frozen = 0; seenBy: Echo | null = null; blackout = 0;
  p = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, crouch: 0, crouching: false, lamp: true, running: false, punch: false, stepD: 0, bob: 0, eye: 1.62, moving: 0 };
  hasKey: boolean; posts: Set<number>; donePosts = new Set<number>(); acts: Extract<Task, { k: 'act' }>[]; doneActs = new Set<string>(); vitre = 0;
  doorOpen = new Float32Array(DOORS.length); doorDir = new Float32Array(DOORS.length); doorWas = new Uint8Array(DOORS.length);
  hold = 0; prompt: Prompt | null = null; leafTaken = false; near = 0; seenK = 0; grazes = 0; leafMesh: THREE.Mesh; steam = 0; roomSteam = 0; interf = 0; heartT = 0; dist = 0;
  lampL: THREE.SpotLight; spots: THREE.SpotLight[] = []; future: Watchman | null = null; steamP: THREE.Points; dripT = 1; answered = false; ring = 0; gramo: { stop: () => void } | null = null; awake: Echo | null = null; ended: 'A' | 'B' | null = null; endT = 0;
  planOpen = false; cues: { a: number; v: number; i: number }[] = []; due: number; prevSus = new Map<Echo, number>(); swayX = 0; swayY = 0; fadeIn = 1; breathT = 4; amb: string | null = null; endless: boolean; lastLockSay = -9; wokeSay = 0; stats = { seenMax: 0 };

  constructor(public night: Night, runs: Run[], public diff: Diff, public set: Settings, public gfx: Gfx, public hooks: Hooks, o: { endless?: boolean; leaves?: Set<number> } = {}) {
    this.endless = !!o.endless; const n = night.n; this.hasKey = n >= 3; this.due = night.due + DIFFS[diff].due;
    this.world = new World(Math.min(6, n), n === 6 && !this.endless ? true : n >= 6); this.scene.add(this.world.g);
    this.scene.fog = new THREE.FogExp2(night.fogC, night.fog); this.scene.background = new THREE.Color(night.fogC);
    Object.assign(this.p, { x: night.start.x, z: night.start.z, yaw: night.start.yaw }); this.scene.add(this.cam); this.cam.rotation.order = 'YXZ';
    this.posts = new Set(night.tasks.filter((k) => k.k === 'post').map((k) => (k as { n: number }).n)); this.acts = night.tasks.filter((k) => k.k === 'act') as Extract<Task, { k: 'act' }>[];
    this.run.night = n;
    const mkSpot = (c: number, i: number) => { const l = new THREE.SpotLight(c, i, 24, 0.44, 0.55, 1.15); l.castShadow = set.shadows; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.12; l.shadow.bias = -0.004; this.scene.add(l, l.target); return l; };
    this.lampL = mkSpot(0xffdca8, 15); for (let i = 0; i < 3; i++) this.spots.push(mkSpot(0xffffff, 0));
    runs.forEach((r, i) => { const wear = n - r.night, man = new Watchman(wear, r.night, HUES[(r.night - 1) % HUES.length]); this.scene.add(man.root, man.beam, man.halo); const pose: Pose = { x: 0, z: 0, yaw: 0, pitch: 0, flags: 0, alive: true }; r.at(0, pose); this.echoes.push({ run: r, man, index: r.night - 1, pose, last: { x: pose.x, z: pose.z }, wear, q: wear >= 4 ? 10 : wear === 3 ? 14 : wear === 2 ? 20 : 0, sus: 0, seeing: 0, hear: 0, stepD: 0.3, punch: 0, wasAlive: true, dist: 99, frozen: null, doorHint: 0, lookYaw: pose.yaw, steps: 0, hum: -1 }); if (audio.ready) this.voices[i] = audio.voice(wear); });
    if (n < 5 && !this.endless) { this.future = new Watchman(0, 5, HUES[4]); this.future.root.visible = this.future.beam.visible = this.future.halo.visible = false; this.scene.add(this.future.root); }
    this.leafTaken = !!o.leaves?.has(n) || this.endless; const lg = new THREE.PlaneGeometry(0.2, 0.27); lg.rotateX(-Math.PI / 2); this.leafMesh = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xe8dca8 })); this.leafMesh.position.set(night.leaf.x, night.leaf.y + 0.012, night.leaf.z); this.leafMesh.rotation.y = 0.4; this.leafMesh.visible = !this.leafTaken; this.scene.add(this.leafMesh);
    // vapeur
    const N = 420, pos = new Float32Array(N * 3), sd = new Float32Array(N); for (let i = 0; i < N; i++) { const g = i < 170; pos[i * 3] = g ? 49 + Math.random() * 8 : 1 + Math.random() * 56; pos[i * 3 + 1] = Math.random() * (g ? 3.2 : 3); pos[i * 3 + 2] = g ? 18 + Math.random() * 11 : 14 + Math.random() * 3; sd[i] = Math.random() * 10; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
    this.steamP = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uTime, uK: { value: 0 }, uC: { value: new THREE.Color(0.16, 0.24, 0.23) }, tM: { value: haloTex() }, uH: { value: 270 } }, vertexShader: 'attribute float sd; uniform float uT, uK, uH; varying float vA; void main(){ vec3 p = position; p.x += sin(uT * 0.25 + sd * 5.0) * 0.6; p.y = mod(p.y + uT * 0.12 + sd, 3.2); p.z += cos(uT * 0.21 + sd * 3.0) * 0.35; bool g = position.z < 17.2; if (g) p.z = clamp(p.z, 14.2, 16.8); vA = (g ? uK : 0.55) * sin(p.y / 3.2 * 3.14); vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(uH * 1.7 / max(0.8, -m.z), uH * 0.8); vA *= smoothstep(0.6, 2.2, -m.z) * smoothstep(26.0, 8.0, -m.z); if (vA < 0.005) gl_Position = vec4(2.0); }', fragmentShader: 'uniform sampler2D tM; uniform vec3 uC; varying float vA; void main(){ float a = texture2D(tM, gl_PointCoord).a * vA * 0.30; if (a < 0.004) discard; gl_FragColor = vec4(uC, a); }' })); this.steamP.frustumCulled = false; this.scene.add(this.steamP);
    this.updateCam(0);
  }

  // ------------------------------------------------------------ temps
  update(real: number, input: Input, speed = 1) {
    this.look(input); if (this.over) { this.endT += real; }
    this.acc += Math.min(0.1, real) * speed; let n = 0; while (this.acc >= DT && n++ < 60) { this.acc -= DT; this.tick(input); input.tapUse = input.tapLamp = input.tapCrouch = false; if (this.over && !this.ended && this.frozen <= 0) break; }
    this.visual(real);
  }
  look(i: Input) {
    if (this.over && !this.awake) { i.dx = i.dy = 0; return; }
    const k = 0.0021 * this.set.sens; this.p.yaw -= i.dx * k; this.p.pitch = clamp(this.p.pitch - i.dy * k * (this.set.invert ? -1 : 1), -1.45, 1.45); this.swayX += i.dx * 0.0006; this.swayY += i.dy * 0.0006; i.dx = i.dy = 0;
  }

  tick(input: Input) {
    U.uTime.value += DT;
    if (this.frozen > 0) { this.frozen -= DT; if (this.frozen <= 0 && this.seenBy) { const e = this.seenBy; this.hooks.fail('vu', { night: e.run.night, t: this.t, room: roomAt(this.p.x, this.p.z)?.name ?? 'un passage' }); } return; }
    if (this.over) return;
    this.t += DT; const p = this.p, t = this.t;
    this.events(); this.move(input); this.doors(); this.ghosts(); this.interact(input);
    // enregistrement : ce que vous faites maintenant restera dans la nuit
    if (this.run.n <= t * RATE) this.run.push(p.x, p.z, p.yaw, p.pitch, (p.lamp ? F_LAMP : 0) | (p.crouching ? F_CROUCH : 0) | (p.punch ? F_PUNCH : 0) | (p.running ? F_RUN : 0));
    if (t > this.due && !this.over) this.lose('retard');
  }
  lose(k: FailKind, text?: string) { if (this.over) return; this.over = true; audio.play('AS_GLT_signal_lost_tone_01', { v: 0.5 }); this.hooks.fail(k, { t: this.t, room: roomAt(this.p.x, this.p.z)?.name ?? '', text }); }

  isCut() { return (this.t > T_CUT && this.t < T_CUT + CUT_LEN) || this.t > T_OFF; }
  events() {
    const t = this.t, w = this.world, on = (x: number) => t >= x && t - DT < x;
    for (const a of this.acts) if (a.id !== 'vitre' && on(a.by) && !this.doneActs.has(a.id)) { this.lose('anomalie', { disj: "Le courant n'a pas été coupé. Lundi, il l'avait été.", gramo: "Le gramophone n'a pas joué. Lundi, il avait joué.", tel: "Le téléphone n'a pas sonné. Lundi, il avait sonné.", purge: "La vapeur n'est pas venue. Mercredi, elle était venue." }[a.id as 'disj']); return; }
    if (this.acts.some((a) => a.id === 'vitre') && on(T_VITRE1) && !this.doneActs.has('vitre')) { this.lose('anomalie', "Il n'y avait personne derrière la vitre. Lundi, il y avait quelqu'un."); return; }
    // téléphone
    if (t > T_TEL && t < T_TEL + TEL_LEN && !this.answered) { this.ring -= DT; if (this.ring <= 0) { this.ring = 3.1; audio.play('AS_BRD_telephone_ring_old_01', { at: { x: SPOTS.telLoge.x, y: 1, z: SPOTS.telLoge.z }, v: 2.2, wet: 0.35 }); } }
    if (this.night.n === 5 && on(T_TEL + 6)) { const r1 = this.echoes.find((e) => e.run.night === 1)?.run; this.hooks.say(r1?.answered ? '« Allô ? … Allô ? » C\'est votre voix. Elle a quatre jours de moins.' : 'La ligne sonne dans la loge. Personne ne décroche. Vous vous en souvenez.', 5); }
    // coupure
    if (on(T_CUT) || on(T_OFF)) { audio.thunk({ x: 44.5, y: 1.5, z: 38 }); audio.play('AS_VHS_tape_stop_pitch_drop_01', { v: 0.3, wet: 0.3 }); if (on(T_OFF)) this.hooks.say('Extinction réglementaire.', 3); }
    if (on(T_CUT + CUT_LEN)) { audio.play('AS_CRT_power_on_60hz_01', { v: 0.35 }); audio.thunk({ x: 44.5, y: 1.5, z: 38 }); }
    const cut = this.isCut(), fl = Math.sin(U.uTime.value * 31) * Math.sin(U.uTime.value * 7.3) + Math.sin(U.uTime.value * 2.1); const g0 = cut ? 0 : 1, a = this.night.amb;
    U.uG0.value += (g0 * a - U.uG0.value) * (cut ? 0.4 : 0.12); U.uG2.value = (cut ? 0 : fl > 0.9 ? 0.15 : fl > 0.75 ? 0.6 : 1) * a; U.uG1.value = 0.75 + 0.25 * a;
    // derrière la vitre du hammam
    if (this.future && (on(T_VITRE0 + 6) || on(T_VITRE0 + 24) || on(T_VITRE0 + 45)) && Math.hypot(this.p.x - VITRE.x, this.p.z - VITRE.z) < 16) audio.knock({ x: VITRE.x, y: 1.4, z: VITRE.z - 1 });
    // gramophone : le canon compte autant de voix que de veilleurs
    if (on(T_GRAMO) && audio.ready) { audio.place(audio.gramoP, { x: SPOTS.gramophone.x, y: 1.4, z: SPOTS.gramophone.z }); audio.gramoG.gain.setTargetAtTime(2.6, audio.ctx.currentTime, 0.2); this.gramo = audio.canon(Math.min(4, this.night.n), 0.55, audio.gramoG, { old: true, repeat: true, v: 0.3 }); audio.crackle(GRAMO_LEN, audio.gramoG); }
    if (on(T_GRAMO + GRAMO_LEN)) { this.gramo?.stop(); this.gramo = null; if (audio.ready) audio.gramoG.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.5); }
    if (t > T_GRAMO && t < T_GRAMO + GRAMO_LEN) w.disc.rotation.y -= DT * 5;
    // purge
    if (on(T_PURGE)) { audio.play('AS_STG_reverse_tape_riser_01', { v: 0.25, wet: 0.4 }); if (audio.ready) audio.hiss(0, 9, 0.25, 2400, { a: 1.5, q: 0.4 }); if (this.hasKey || this.night.n < 3) this.hooks.say('De la vapeur monte dans la galerie.', 3); }
    this.steam = sm(T_PURGE, T_PURGE + 6, t) * (1 - sm(T_PURGE + PURGE_LEN - 8, T_PURGE + PURGE_LEN, t));
    if (this.dripT > 0) this.dripT -= DT; else { this.dripT = 0.8 + Math.random() * 3; const r = roomAt(this.p.x, this.p.z); if (audio.ready && r && (r.amb === 'pool' || r.amb === 'steam' || this.night.n === 6)) audio.drip({ x: this.p.x + (Math.random() - 0.5) * 12, y: 0, z: this.p.z + (Math.random() - 0.5) * 12 }); }
    const left = this.due - t; if (on(this.due - 30)) { this.hooks.say('Il vous reste trente minutes pour signer.', 4, 'warn'); audio.bell(74, 0, 0.35); } void left;
  }
  steamAt(x: number, z: number) { const r = roomAt(x, z); if (!r) return z > 13 && z < 14 ? this.steam : 0; return Math.max(r.steam ?? 0, r.id === 'g' ? this.steam : 0); }

  move(i: Input) {
    const p = this.p; if (i.tapCrouch) { p.crouching = !p.crouching; audio.play('step_cloth_1', { v: 0.12 }); } if (i.tapLamp) { p.lamp = !p.lamp; audio.lamp(p.lamp); }
    let f = i.f, s = i.s; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    if (this.hold > 0.05) { f = s = 0; }
    p.running = i.run && l > 0.1 && !p.crouching && f > -0.2 && this.hold <= 0; if (i.run && p.crouching && l > 0.1) p.crouching = false;
    const sp = p.crouching ? 1.35 : p.running ? 4.5 : this.planOpen ? 1.7 : 2.55, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), tx = (-sy * f + cy * s) * sp, tz = (-cy * f - sy * s) * sp, k = 1 - Math.exp(-DT * 13);
    p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; const ox = p.x, oz = p.z; p.x += p.vx * DT; p.z += p.vz * DT; collide(p, 0.27, this.hasKey);
    const mv = Math.hypot(p.x - ox, p.z - oz); p.moving = mv / DT; this.dist += mv; p.stepD += mv; p.bob += mv * 4.1; p.crouch += ((p.crouching ? 1 : 0) - p.crouch) * Math.min(1, DT * 9);
    if (!this.hasKey) { const cx = Math.floor(p.x - sy * 0.6), cz = Math.floor(p.z - cy * 0.6); if (cx > 0 && cz > 0 && cx < W && cz < H && grid[ix(cx, cz)] === 2 && this.t - this.lastLockSay > 4 && DOORS.some((d) => d.service && (d.axis === 'z' ? cz === d.z && cx >= d.x && cx < d.x + d.n : cx === d.x && cz >= d.z && cz < d.z + d.n))) { this.lastLockSay = this.t; this.hooks.say("SERVICE. Fermé à clef. Quelqu'un bouge derrière, ou c'est vous.", 3); audio.hiss(0, 0.05, 0.4, 700); } }
    if (p.stepD > (p.running ? 1.05 : 0.8)) { p.stepD = 0; const r = roomAt(p.x, p.z); audio.step(this.night.n >= 6 ? 'water' : r?.step ?? 'stone', { v: p.crouching ? 0.1 : p.running ? 0.75 : 0.34, run: p.running }); if (Math.random() < 0.3 && !p.crouching) audio.keys(undefined, 0.012); if (p.running) for (const e of this.echoes) if (e.pose.alive && e.dist < 9) { if (e.hear <= 0 && e.dist < 7) this.hooks.say('Il a entendu courir.', 1.6, 'soft'); e.hear = 1.7; } }
  }

  doors() {
    const near = (x: number, z: number, d: (typeof DOORS)[number]) => { const cx = d.axis === 'z' ? clamp(x, d.x, d.x + d.n) : d.x + 0.5, cz = d.axis === 'z' ? d.z + 0.5 : clamp(z, d.z, d.z + d.n); return Math.hypot(x - cx, z - cz); };
    for (const d of DOORS) {
      if (d.kind === 'arch') { this.doorOpen[d.id] = 1; continue; } let on = false, side = 0;
      const chk = (x: number, z: number, key: boolean) => { if (on || isDoorLocked(d, key)) return; if (near(x, z, d) < 1.05) { on = true; side = Math.sign(d.axis === 'z' ? z - d.z - 0.5 : x - d.x - 0.5) || 1; } };
      chk(this.p.x, this.p.z, this.hasKey); for (const e of this.echoes) if (e.pose.alive) chk(e.pose.x, e.pose.z, true);
      const o = this.doorOpen[d.id]; if (on && o < 0.02) { this.doorDir[d.id] = side; if (d.kind === 'swing') audio.door({ x: d.x + (d.axis === 'z' ? d.n / 2 : 0.5), y: 1.2, z: d.z + (d.axis === 'z' ? 0.5 : d.n / 2) }, 0.8); else audio.play('step_cloth_2', { v: 0.4, at: { x: d.x, y: 1, z: d.z } }); }
      this.doorOpen[d.id] = clamp(o + (on ? 3.6 : -1.5) * DT, 0, 1);
    }
  }

  // ------------------------------------------------------------ les veilleurs passés
  /** Vitesse à laquelle le veilleur e reconnaît une cible ; 0 s'il ne la voit pas. */
  gaze(e: { pose: Pose; hear?: number }, look: number, x: number, z: number, crouch: boolean, lamp: boolean, light: number): number {
    const q = e.pose, dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d > 21) return 0;
    const ang = Math.abs(wrap(Math.atan2(-dx, -dz) - look)), lit = (q.flags & F_LAMP) !== 0; let R = 0;
    if (lit) R = ang < 0.42 ? 13 : ang < 0.95 ? 6.5 : 0; else R = ang < 0.9 ? 4.8 : 0;
    if (lamp && ang < 1.05) R = Math.max(R, 19); if (ang < 0.95) R += 4 * light; if (crouch) R *= 0.62;
    const st = Math.max(this.steamAt(x, z), this.steamAt(q.x, q.z)); R *= 1 - 0.62 * st; if (q.pitch < -0.75) R = Math.min(R, 2.6); if (d < 0.95) R = Math.max(R, 1.5);
    if (d >= R) return 0; if (!sight(q.x, q.z, x, z, crouch ? 0.85 : 1.5, this.doorOpen)) return 0; return 0.5 + 2.5 * (1 - d / R) ** 1.2;
  }
  ghosts() {
    const p = this.p, t = this.t, D = DIFFS[this.diff]; let near = 99, top = 0; const light = this.world.light(p.x, p.z);
    this.echoes.forEach((e, i) => {
      const v = this.voices[i]; if (e.frozen) { e.pose = { ...e.frozen }; } else e.run.at(t, e.pose, e.q);
      if (!e.pose.alive) { if (e.wasAlive) { e.wasAlive = false; const q = e.last, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 14) audio.play('AS_GLT_bitcrush_burst_01', { v: 0.6, at: { x: q.x, y: 1.4, z: q.z } }); } e.sus = 0; e.dist = 99; return; }
      const mv = Math.hypot(e.pose.x - e.last.x, e.pose.z - e.last.z); e.last = { x: e.pose.x, z: e.pose.z }; e.stepD += mv; e.dist = Math.hypot(e.pose.x - p.x, e.pose.z - p.z); near = Math.min(near, e.dist);
      const run = (e.pose.flags & F_RUN) !== 0, cr = (e.pose.flags & F_CROUCH) !== 0;
      if (v && audio.ready) { audio.place(v.pan, { x: e.pose.x, y: 1, z: e.pose.z }); if (((t * 60) | 0) % 12 === 0) { const clear = e.dist < 16 && sight(p.x, p.z, e.pose.x, e.pose.z, 3, this.doorOpen); v.lp.frequency.setTargetAtTime(clear ? 8000 - e.wear * 900 : 1000, audio.ctx.currentTime, 0.08); } }
      if (e.stepD > (run ? 1.05 : 0.8)) { e.stepD = 0; e.steps++; if (v && e.dist < 34) { audio.step(this.night.n >= 6 ? 'water' : roomAt(e.pose.x, e.pose.z)?.step ?? 'stone', { v: cr ? 0.3 : run ? 1.7 : 1.05, to: v.in, run }); if (Math.random() < 0.35) audio.keys(v.in, 0.05); } if (e.dist < 15 && this.set.cues) this.cues.push({ a: Math.atan2(-(e.pose.x - p.x), -(e.pose.z - p.z)), v: 1 - e.dist / 16, i: e.index }); }
      // il fredonne sa voix du canon ; il se tait quand il croit voir quelque chose
      const nt = Audio.noteAt(t / HUM - e.index * 8); if (nt !== e.hum) { e.hum = nt; if (v && e.dist < 20 && e.sus < 0.12 && !e.frozen && !this.seenBy) audio.hum(nt, HUM, v.in, e.wear); }
      const pu = (e.pose.flags & F_PUNCH) !== 0; if (pu && e.punch === 0) { e.punch = 1; if (v) audio.punchStart(v.in); } else if (!pu && e.punch === 1) { e.punch = 0; if (v) audio.punchEnd(v.in); }
      // regard
      e.hear = Math.max(0, e.hear - DT); const toMe = Math.atan2(-(p.x - e.pose.x), -(p.z - e.pose.z)); let want = e.pose.yaw; if (e.hear > 0 || e.sus > 0.3) { const o = clamp(wrap(toMe - e.pose.yaw), -1.5, 1.5); want = e.pose.yaw + o; }
      const dl = wrap(want - e.lookYaw); e.lookYaw += e.hear > 0 || e.sus > 0.3 ? clamp(dl, -DT * 2.6, DT * 2.6) : dl * Math.min(1, DT * 14);
      const first = this.night.n === 6 && !this.endless && e.run.night === 1; const r = this.over || t < 1.5 ? 0 : this.gaze(e, e.lookYaw, p.x, p.z, p.crouching, p.lamp, light) * D.sus; e.seeing = r;
      if (r > 0) e.sus += r * DT; else e.sus = Math.max(0, e.sus - 0.3 * DT);
      const was = this.prevSus.get(e) ?? 0; if (e.sus > 0.12 && was <= 0.12) audio.play('AS_STG_dread_swell_01', { v: 0.22, r: 1.2 }); if (was > 0.5 && e.sus < 0.12) { this.grazes++; this.prevSus.set(e, 0); } else this.prevSus.set(e, e.sus > was || e.sus > 0.12 ? Math.max(was > 0.5 ? was : 0, e.sus) : e.sus);
      if (e.sus >= 1) { e.sus = 1; if (first) this.wakeUp(e); else this.caught(e); }
      if (!e.frozen || !first) top = Math.max(top, e.sus); this.stats.seenMax = Math.max(this.stats.seenMax, e.sus);
    });
    this.near = near; this.seenK += ((this.seenBy ? 1 : top) - this.seenK) * 0.25;
    if (audio.ready) audio.tin.gain.setTargetAtTime(Math.min(1, top * top * 1.6) * 0.5, audio.ctx.currentTime, 0.05);
    this.heartT -= DT; if ((top > 0.15 || near < 5) && this.heartT <= 0) { this.heartT = 1.05 - 0.55 * Math.max(top, sm(6, 1, near) * 0.5); audio.heart(0.35 + top * 0.65); }
  }
  caught(e: Echo) { if (this.over) return; this.over = true; this.seenBy = e; this.frozen = 2.1; audio.play('AS_STG_metal_hit_01', { v: 0.7, wet: 0.5 }); audio.play('AS_GLT_buffer_stutter_02', { v: 0.7 }); audio.play('AS_GLT_cassette_chew_warble_01', { v: 0.6, t: 0.5 }); if (audio.ready) audio.tin.gain.setTargetAtTime(0, audio.ctx.currentTime + 1.2, 0.3); }
  wakeUp(e: Echo) { if (e.frozen) return; e.frozen = { ...e.pose, flags: e.pose.flags & ~(F_PUNCH | F_RUN) }; this.awake = e; audio.play('AS_VHS_tape_stop_pitch_drop_01', { v: 0.7 }); this.hooks.say("Il s'est arrêté. Lundi, vous ne vous étiez pas arrêté.", 6, 'warn'); }

  // ------------------------------------------------------------ gestes
  interact(i: Input) {
    const p = this.p, c: Prompt[] = [], fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); const near = (x: number, z: number, r: number, need = 0.35) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < r && (d < 0.4 || (dx * fx + dz * fz) / d > need); };
    for (const n of this.posts) if (!this.donePosts.has(n)) { const q = postByN(n); if (near(q.x, q.z, 1.45)) c.push({ key: 'p' + n, label: `Pointer le poste ${n}`, hold: 1.35, x: q.x, z: q.z, go: () => { this.donePosts.add(n); this.mark('post', n); audio.punchEnd(); if (this.left() === 0) this.hooks.say('Tout est pointé. Retournez signer le registre de la loge.', 5); } }); }
    if (!c.length) for (const q of POSTS) if (!this.posts.has(q.n) && near(q.x, q.z, 1.2, 0.7)) c.push({ key: 'n' + q.n, label: '', hold: 0, x: q.x, z: q.z, go: () => {}, bad: `Le poste ${q.n} n'est pas demandé cette nuit` });
    for (const a of this.acts) if (!this.doneActs.has(a.id)) {
      const act = (s: { x: number; z: number; r: number }, label: string, text: string, snd: () => void) => { if (near(s.x, s.z, s.r)) c.push({ key: a.id, label, hold: 1.5, x: s.x, z: s.z, go: () => { this.doneActs.add(a.id); this.mark('act', 0); snd(); this.hooks.say(text, 5); } }); };
      if (a.id === 'disj') act(SPOTS.disjoncteur, `Régler la coupure sur ${hhmm(T_CUT)}`, `La minuterie est lancée. À ${hhmm(T_CUT)}, il fera noir partout.`, () => audio.thunk());
      if (a.id === 'gramo') act(SPOTS.gramophone, 'Remonter le gramophone', "Le ressort est tendu. Il jouera à minuit, comme il l'a toujours fait.", () => { for (let k = 0; k < 6; k++) audio.hiss(k * 0.13, 0.05, 0.3, 1500, { q: 5 }); });
      if (a.id === 'tel') act(SPOTS.telDir, 'Composer le numéro de la loge', `Ça sonnera à ${hhmm(T_TEL)}. Ne dites rien.`, () => { for (let k = 0; k < 7; k++) audio.hiss(k * 0.1, 0.04, 0.3, 2600, { q: 7 }); });
      if (a.id === 'purge') act(SPOTS.purge, 'Ouvrir la purge', `La pression monte. La galerie sera pleine de vapeur à ${hhmm(T_PURGE)}.`, () => audio.hiss(0, 1.6, 0.4, 3000, { a: 0.3 }));
      if (a.id === 'vitre') { const d = Math.hypot(p.x - VITRE.x, p.z - VITRE.z); if (d < VITRE.r + 0.35) { if (this.t < T_VITRE0) c.push({ key: 'v', label: '', hold: 0, x: VITRE.x, z: VITRE.z, go: () => {}, bad: `Trop tôt. On vous a vu à partir de ${hhmm(T_VITRE0)}.` }); else { const o = this.vitre; this.vitre += DT; if (Math.floor(o) !== Math.floor(this.vitre) && this.vitre < 7) this.hooks.say(`Ne bougez pas. ${'. '.repeat(Math.ceil(7 - this.vitre))}`, 1.1, 'soft'); if (o < 3 && this.vitre >= 3) audio.knock({ x: VITRE.x, y: 1.4, z: VITRE.z - 1 }); if (this.vitre >= 7) { this.doneActs.add('vitre'); this.mark('act', 0); audio.play('AS_UI_confirm_01', { v: 0.3 }); this.hooks.say("De l'autre côté du verre, une lampe s'est arrêtée. On vous a vu, on vous a entendu frapper. C'était prévu.", 5); } } } }
    }
    if (this.t > T_TEL && this.t < T_TEL + TEL_LEN && !this.answered && near(SPOTS.telLoge.x, SPOTS.telLoge.z, SPOTS.telLoge.r)) c.push({ key: 'tel1', label: 'Décrocher', hold: 0.35, x: 0, z: 0, go: () => { this.answered = this.run.answered = true; audio.play('AS_CRT_channel_switch_pop_01', { v: 0.4 }); if (audio.ready) { audio.breath(undefined, 0.12); setTimeout(() => audio.breath(undefined, 0.12), 2300); } this.hooks.say(['Quelqu\'un respire. Puis, avec votre voix : « Ne te retourne pas. »', "La ligne grésille. On entend cette pièce, un peu en retard.", 'Quelqu\'un respire au même rythme que vous.', "« Vous avez raccroché lundi, à cet instant. » Et l'on raccroche."][Math.min(3, this.night.n - 1)], 6); } });
    if (this.left() === 0 && near(SPOTS.registre.x, SPOTS.registre.z, SPOTS.registre.r, 0.2)) c.push({ key: 'reg', label: this.night.n === 6 && !this.endless ? 'Signer. Définitivement.' : 'Signer le registre', hold: 1.1, x: 0, z: 0, go: () => this.finish() });
    const lf = this.night.leaf; if (!this.leafTaken && Math.hypot(lf.x - p.x, lf.z - p.z) < 1.5 && near(lf.x, lf.z, 1.5, 0.1)) c.push({ key: 'leaf', label: 'Prendre le feuillet', hold: 0.25, x: lf.x, z: lf.z, go: () => { this.leafTaken = true; this.leafMesh.visible = false; audio.paper(); this.hooks.leaf(this.night); } });
    if (this.night.n === 6 && !this.endless) { const e = this.echoes.find((q) => q.run.night === 1); if (e && e.pose.alive && e.dist < 2.3 && near(e.pose.x, e.pose.z, 2.3, 0.2)) c.push({ key: 'wake', label: 'Le réveiller', hold: 1, x: 0, z: 0, go: () => { this.over = true; this.ended = 'B'; this.wakeUp(e); this.hooks.ending('B'); } }); }
    const order = ['wake', 'leaf']; c.sort((a, b) => order.indexOf(b.key) - order.indexOf(a.key)); const best = c[0] ?? null; const same = best && this.prompt?.key === best.key; this.prompt = best;
    if (best && !best.bad && i.use && (same || this.hold === 0)) { if (this.hold === 0 && best.hold > 1) audio.punchStart(); this.hold += DT; if (this.hold >= best.hold) { this.hold = 0; i.use = false; this.useLock = true; best.go(); } } else this.hold = 0;
    if (this.useLock) { this.hold = 0; if (!i.use) this.useLock = false; }
    this.p.punch = this.hold > 0.05 && !!best && best.hold > 1;
  }
  useLock = false;
  left() { return this.posts.size - this.donePosts.size + this.acts.length - this.doneActs.size; }
  mark(k: Mark['k'], n: number) { this.run.marks.push({ t: this.t, k, n, x: this.p.x, z: this.p.z }); }
  finish() { this.mark('end', 0); audio.stamp(); this.over = true; if (this.night.n === 6 && !this.endless) { this.ended = 'A'; this.hooks.ending('A'); } else this.hooks.done(this.run); }

  // ------------------------------------------------------------ image
  updateCam(dt: number) {
    const p = this.p, b = this.set.bob ? Math.min(1, p.moving / 2.5) : 0; this.swayX *= Math.exp(-dt * 7); this.swayY *= Math.exp(-dt * 7);
    this.cam.position.set(p.x + Math.cos(p.bob * 0.5) * 0.018 * b, 1.62 - 0.72 * p.crouch + Math.sin(p.bob) * 0.028 * b, p.z); this.cam.rotation.set(p.pitch, p.yaw, Math.cos(p.bob * 0.5) * 0.0025 * b);
    if (this.cam.fov !== this.set.fov) { this.cam.fov = this.set.fov; this.cam.updateProjectionMatrix(); }
  }
  visual(real: number) {
    const p = this.p, w = this.world, u = this.gfx.post.uniforms; this.updateCam(real); this.fadeIn = Math.max(0, this.fadeIn - real * 0.7);
    // lampe du joueur
    const L = this.lampL; L.intensity = p.lamp ? 15 : 0; const o = v1.set(0.2, -0.22, -0.05).applyQuaternion(this.cam.quaternion); L.position.copy(this.cam.position).add(o); const d = v2.set(-this.swayX * 1.4, this.swayY * 1.4 - 0.05, -1).applyQuaternion(this.cam.quaternion); L.target.position.copy(L.position).addScaledVector(d, 4); L.target.updateMatrixWorld();
    // veilleurs
    for (let i = 0; i < this.ajar.length; i++) this.ajar[i] = this.doorOpen[i] > 0.01 ? 1 : 0; const lit: { e: Echo; d: number }[] = []; const gw = w.glassMat.uniforms.uW.value as THREE.Vector4[]; let gi = 0; gw.forEach((g) => (g.w = 0));
    this.echoes.forEach((e) => {
      const m = e.man, al = e.pose.alive; m.root.visible = al && (!!this.seenBy || e === this.awake || this.maySee(e.pose.x, e.pose.z)); const on = al && (e.pose.flags & F_LAMP) !== 0; m.beam.visible = m.halo.visible = on; if (!al) return; const mv = Math.hypot(e.pose.x - m.root.position.x, e.pose.z - m.root.position.z);
      let ly = e.lookYaw, lp = e.pose.pitch; if (this.seenBy || (this.awake === e)) { ly = Math.atan2(-(p.x - e.pose.x), -(p.z - e.pose.z)); lp = 0; const q = { ...e.pose, yaw: this.seenBy ? ly : e.pose.yaw, pitch: 0 }; m.pose(q, 0, real, ly, lp, U.uTime.value); if (this.seenBy) m.bodyYaw += wrap(ly - m.bodyYaw) * Math.min(1, real * 6); } else m.pose(e.pose, mv > 2 ? 0 : mv, real, ly, lp, U.uTime.value);
      w.probe(e.pose.x, e.pose.z, m.probe.value); m.probe.value.multiplyScalar(1.05); if (e.dist < 26 && on) lit.push({ e, d: e.dist }); if (e.pose.z > 17.5 && e.pose.z < 22 && gi < 10) gw[gi++].set(e.pose.x, (e.pose.flags & F_CROUCH) ? 1.3 : 1.78, e.pose.z, 1);
      if (on) {
        const lpv = m.lampPos(v1); const yaw = this.seenBy ? ly : e.lookYaw, pit = this.seenBy ? 0.05 : lp; const dir = v2.set(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)); const len = this.reach(lpv.x, lpv.z, dir.x, dir.z, 9.5);
        m.beam.position.copy(lpv); m.beam.scale.set(len * 0.9, len * 0.9, len); m.beam.lookAt(v3.copy(lpv).add(dir)); m.beamMat.uniforms.uT.value = U.uTime.value; const st = Math.max(this.steamAt(e.pose.x, e.pose.z), this.steamAt(p.x, p.z)); m.beamMat.uniforms.uA.value = 0.3 + 0.25 * st;
        const tc = v3.copy(this.cam.position).sub(lpv).normalize().dot(dir); m.halo.position.copy(lpv).addScaledVector(dir, 0.05); const hs = 0.5 + 2.4 * Math.max(0, tc) ** 3; m.halo.scale.set(hs, hs, 1); (m.halo.material as THREE.SpriteMaterial).opacity = 0.25 + 0.75 * Math.max(0, tc) ** 2;
      }
    });
    this.fr++; lit.sort((a, b) => a.d - b.d); this.spots.forEach((s, i) => { const q = lit[i]; if (!q) { s.intensity = 0; s.shadow.autoUpdate = false; return; } s.shadow.autoUpdate = (this.fr + i) % 2 === 0; const m = q.e.man; m.lampPos(s.position); s.color.set(HUES[q.e.index % HUES.length]); s.intensity = 13 * (1 - 0.25 * Math.min(1, q.e.wear / 5)); s.target.position.set(s.position.x - Math.sin(this.seenBy ? m.headYaw : q.e.lookYaw) * 4, s.position.y + Math.tan(this.seenBy ? 0.05 : q.e.pose.pitch) * 4, s.position.z - Math.cos(this.seenBy ? m.headYaw : q.e.lookYaw) * 4); s.target.updateMatrixWorld(); });
    // la silhouette derrière la vitre
    if (this.future) { const on = this.t > T_VITRE0 && this.t < T_VITRE1; if (on && gi < 10) gw[gi++].set(VITRE.x, 1.78, VITRE.z, sm(T_VITRE0, T_VITRE0 + 3, this.t) * (1 - sm(T_VITRE1 - 3, T_VITRE1, this.t))); this.future.root.visible = on; if (on) { this.future.pose({ x: VITRE.x, z: VITRE.z, yaw: 0, pitch: 0, flags: 0, alive: true }, 0, real, 0, 0, U.uTime.value); w.probe(VITRE.x, VITRE.z, this.future.probe.value); } }
    for (const dv of w.doors) for (const q of dv.pivots) q.g.rotation.y = this.doorOpen[dv.id] ** 0.7 * 1.62 * q.s * -this.doorDir[dv.id] * (DOORS[dv.id].axis === 'z' ? -1 : 1);
    w.lever.rotation.z = this.doneActs.has('disj') || (this.isCut() && this.t < T_OFF) ? -0.8 : 0.8; if (this.doneActs.has('purge') || this.steam > 0.05) w.valve.rotation.x += real * 0.6;
    for (const [n, m] of w.postLamps) { const need = this.posts.has(n), dn = this.donePosts.has(n); m.color.set(dn ? 0x38c060 : need ? (Math.sin(U.uTime.value * 4) > -0.2 ? 0xff3018 : 0x581008) : 0x241410); }
    this.leafMesh.material instanceof THREE.MeshBasicMaterial && this.leafMesh.material.color.setHSL(0.13, 0.5, 0.62 + 0.18 * Math.sin(U.uTime.value * 3));
    w.setClock(this.t); w.setGlow();
    const show = p.z < 14.6 && p.x > 10 && p.x < 44; if (!w.flood) { w.pool.visible = show; w.poolFlat.visible = !show; }
    // brume
    const st = this.steamAt(p.x, p.z); this.roomSteam += (st - this.roomSteam) * Math.min(1, real * 2.2); (this.scene.fog as THREE.FogExp2).density = this.night.fog + 0.10 * this.roomSteam; fogC.set(this.night.fogC).lerp(steamC, 0.55 * this.roomSteam * (this.isCut() ? 0.4 : 1)); (this.scene.fog as THREE.FogExp2).color.copy(fogC); (this.scene.background as THREE.Color).copy(fogC);
    (this.steamP.material as THREE.ShaderMaterial).uniforms.uK.value = this.steam; (this.steamP.material as THREE.ShaderMaterial).uniforms.uH.value = this.gfx.h; this.steamP.visible = this.hasKey || this.steam > 0.01;
    // image
    const nk = sm(9, 1.5, this.near) * 0.55; this.interf += (nk - this.interf) * Math.min(1, real * 4); u.uT.value = U.uTime.value; u.uNear.value = this.interf; u.uSeen.value = this.seenBy ? 0.75 + 0.25 * Math.sin(this.frozen * 30) : this.seenK * 0.62; u.uWear.value = this.night.n; u.uBright.value = 1.55 * this.set.bright ** 1.7; u.uGrain.value = this.set.grain; u.uTint.value.setRGB(...this.night.tint); u.uSat.value = this.night.sat; u.uFade.value = Math.max(this.fadeIn, this.blackout); u.uFlash.value = 0; u.uCine.value = 0;
    audio.listener(this.cam.position.x, this.cam.position.y, this.cam.position.z, p.yaw); this.ambience();
  }
  fr = 0; ajar = new Float32Array(DOORS.length);
  /** Le corps d'un veilleur peut-il dépasser d'un angle ? Sinon, inutile de le dessiner. */
  maySee(x: number, z: number) { const p = this.p, d = Math.hypot(x - p.x, z - p.z); if (d < 2.5) return true; if (d > 40) return false; const nx = -(z - p.z) / d * 0.5, nz = (x - p.x) / d * 0.5; for (let k = -1; k <= 1; k++) if (sight(p.x, p.z, x + nx * k, z + nz * k, 3, this.ajar)) return true; return false; }
  reach(x: number, z: number, dx: number, dz: number, max: number) { for (let d = 0.4; d < max; d += 0.35) { const X = x + dx * d, Z = z + dz * d, cx = Math.floor(X), cz = Math.floor(Z); if (cx < 0 || cz < 0 || cx >= W || cz >= H) return d; const g = grid[ix(cx, cz)]; if (g === 0 || g === 4) return d; for (const b of BOXES) if (b.h > 1.4 && X > b.x0 && X < b.x1 && Z > b.z0 && Z < b.z1) return d; } return max; }
  ambience() {
    if (!audio.ready) return; const r = roomAt(this.p.x, this.p.z), a = r?.amb ?? 'hall', cut = this.isCut(), n = this.night.n;
    audio.loop('AS_AMB_indoor_pool_A_room_bed_loop', a === 'pool' ? 0.8 : a === 'steam' ? 0.55 : a === 'garden' ? 0.25 : a === 'hall' ? 0.18 : 0.08); audio.loop('AS_AMB_fluorescent_office_A_room_bed_loop', cut ? 0.12 : a === 'small' ? 0.5 : 0.3); audio.loop('AS_AMB_fluorescent_office_B_fluorescent_buzz_loop', cut ? 0 : a === 'small' ? 0.32 : a === 'hall' ? 0.13 : 0.04);
    audio.loop('AS_DRN_04_bowed_metal_Dm_loop', clamp(0.05 + n * 0.035 + this.interf * 0.5 + (cut ? 0.15 : 0), 0, 0.6)); audio.loop('AS_DRN_02_organ_pad_Dm_loop', clamp((this.t / this.due) ** 2 * 0.28 + (n >= 5 ? 0.06 : 0), 0, 0.35));
    audio.muffle.frequency.setTargetAtTime(this.seenBy ? 900 : 20000, audio.ctx.currentTime, 0.2);
  }
  hush() { this.gramo?.stop(); this.gramo = null; if (audio.ready) { audio.gramoG.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.2); audio.tin.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.1); audio.muffle.frequency.setTargetAtTime(20000, audio.ctx.currentTime, 0.3); for (const k in audio.loops) audio.loop(k, 0); } }
  dispose() { this.hush(); this.voices.forEach((v) => v && audio.closeVoice(v)); this.echoes.forEach((e) => { this.scene.remove(e.man.root, e.man.beam, e.man.halo); e.man.dispose(); }); this.future?.dispose(); this.world.dispose(); this.steamP.geometry.dispose(); (this.steamP.material as THREE.Material).dispose(); [this.lampL, ...this.spots].forEach((l) => l.dispose()); }
}
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), fogC = new THREE.Color(), steamC = new THREE.Color(0x24403c);
void Audio; void NIGHTS;
