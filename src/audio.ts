// Son : pas spatialisés, ambiances, mécanismes synthétisés, et « Frère Jacques » en canon.
import { SND } from './assets';

type Pos = { x: number; y: number; z: number };
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export interface Voice { in: GainNode; lp: BiquadFilterNode; pan: PannerNode; send: GainNode; shaper: WaveShaperNode }

export class Audio {
  ctx!: AudioContext; master!: GainNode; sfx!: GainNode; amb!: GainNode; mus!: GainNode; verb!: ConvolverNode; verbIn!: GainNode;
  buf: Record<string, AudioBuffer> = {}; ready = false; vol = { master: 0.8, sfx: 1, amb: 0.8, mus: 0.8 };
  loops: Record<string, { g: GainNode; target: number }> = {};
  noise!: AudioBuffer; tin!: GainNode; heartT = 0; gramoG!: GainNode; gramoP!: PannerNode; muffle!: BiquadFilterNode;
  title: { stop: () => void } | null = null; muted = false;

  async init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
    this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000; this.muffle.connect(comp);
    const g = (to: AudioNode, v = 1) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.master = g(this.muffle); this.sfx = g(this.master); this.amb = g(this.master); this.mus = g(this.master);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(2.6, 2.4); const vg = g(this.sfx, 0.55); this.verb.connect(vg); this.verbIn = g(this.verb);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.setVol();
    await Promise.all(Object.keys(SND).map(async (k) => { try { this.buf[k] = await c.decodeAudioData(SND[k].slice(0)); } catch { console.warn('son illisible', k); } }));
    this.gramoP = this.panner(); this.gramoG = c.createGain(); this.gramoG.gain.value = 0; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.7; this.gramoG.connect(bp); bp.connect(this.gramoP); this.gramoP.connect(this.sfx); this.gramoP.connect(g(this.verbIn, 0.5));
    // acouphène
    this.tin = g(this.sfx, 0); for (const f of [3150, 3163, 6310]) { const o = c.createOscillator(); o.frequency.value = f; const q = g(this.tin, f > 4000 ? 0.05 : 0.12); o.connect(q); o.start(); }
    this.ready = true;
  }
  impulse(len: number, k: number) { const c = this.ctx, n = c.sampleRate * len, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.6 * t); d[i] = lp * (1 - t) ** k * (i < 400 ? i / 400 : 1); } } return b; }
  setVol() { if (!this.ctx) return; const t = this.ctx.currentTime, v = this.vol; this.master.gain.setTargetAtTime(this.muted ? 0 : v.master ** 1.6 * 1.2, t, 0.05); this.sfx.gain.setTargetAtTime(v.sfx, t, 0.05); this.amb.gain.setTargetAtTime(v.amb * 0.55, t, 0.05); this.mus.gain.setTargetAtTime(v.mus * 1.1, t, 0.05); }
  panner() { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.35; p.maxDistance = 80; return p; }
  place(p: PannerNode, q: Pos) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; }
  listener(x: number, y: number, z: number, yaw: number) {
    if (!this.ready) return; const l = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { (l as any).setPosition(x, y, z); (l as any).setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  /** Chaîne d'un veilleur : usure de la bande, murs, espace. */
  voice(wear: number): Voice {
    const c = this.ctx, i = c.createGain(), sh = c.createWaveShaper(), lp = c.createBiquadFilter(), pan = this.panner(), send = c.createGain();
    const q = Math.max(5, 40 - wear * 7), cv = new Float32Array(1024); for (let k = 0; k < 1024; k++) { const x = k / 511.5 - 1; cv[k] = wear < 1 ? x : Math.round(x * q) / q; } sh.curve = cv;
    lp.type = 'lowpass'; lp.frequency.value = 9000; send.gain.value = 0.35; i.connect(sh); sh.connect(lp); lp.connect(pan); pan.connect(this.sfx); lp.connect(send); send.connect(this.verbIn); return { in: i, lp, pan, send, shaper: sh };
  }
  closeVoice(v: Voice) { v.in.disconnect(); v.pan.disconnect(); v.send.disconnect(); }

  play(name: string, o: { v?: number; r?: number; to?: AudioNode; at?: Pos; wet?: number; t?: number; off?: number; dur?: number } = {}) {
    if (!this.ready || !this.buf[name]) return null; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.buf[name]; s.playbackRate.value = o.r ?? 1; const g = c.createGain(); g.gain.value = o.v ?? 1; s.connect(g);
    if (o.at) { const p = this.panner(); this.place(p, o.at); g.connect(p); p.connect(this.sfx); } else g.connect(o.to ?? this.sfx);
    if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(this.verbIn); }
    s.start(c.currentTime + (o.t ?? 0), o.off ?? 0); if (o.dur) s.stop(c.currentTime + (o.t ?? 0) + o.dur); return { s, g };
  }
  loop(name: string, target: number, bus: 'amb' | 'mus' = 'amb') {
    if (!this.ready || !this.buf[name]) return; let l = this.loops[name];
    if (!l) { if (target <= 0) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bus === 'amb' ? this.amb : this.mus); s.start(0, Math.random() * s.buffer!.duration); l = this.loops[name] = { g, target: -1 }; }
    if (Math.abs(l.target - target) > 0.01) { l.target = target; l.g.gain.setTargetAtTime(target, this.ctx.currentTime, 0.9); }
  }
  step(kind: 'stone' | 'wood' | 'water', o: { to?: AudioNode; v: number; run?: boolean }) {
    const n = kind === 'water' ? 6 : 7, k = 1 + Math.floor(Math.random() * n); const r = (o.run ? 1.08 : 0.94) + Math.random() * 0.12;
    this.play(`step_${kind}_${k}`, { v: o.v * (kind === 'water' ? 0.75 : 1), r, to: o.to, wet: o.to ? 0 : 0.22 });
    if (Math.random() < 0.35) this.play(`step_cloth_${1 + Math.floor(Math.random() * 4)}`, { v: o.v * 0.16, r: 1.1, to: o.to });
  }
  // ---- bruits synthétisés
  tone(f: number, t: number, dur: number, v: number, o: { type?: OscillatorType; to?: AudioNode; f2?: number; wet?: number; a?: number } = {}) {
    if (!this.ready) return; const c = this.ctx, s = c.createOscillator(), g = c.createGain(), T = c.currentTime + t; s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, T); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, T + dur);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + (o.a ?? 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(g); g.connect(o.to ?? this.sfx); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(this.verbIn); } s.start(T); s.stop(T + dur + 0.02);
  }
  hiss(t: number, dur: number, v: number, f: number, o: { to?: AudioNode; q?: number; f2?: number; type?: BiquadFilterType; wet?: number; a?: number } = {}) {
    if (!this.ready) return; const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), T = c.currentTime + t; s.buffer = this.noise; s.loop = true; b.type = o.type ?? 'bandpass'; b.frequency.setValueAtTime(f, T); if (o.f2) b.frequency.exponentialRampToValueAtTime(o.f2, T + dur); b.Q.value = o.q ?? 1;
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + (o.a ?? 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(b); b.connect(g); g.connect(o.to ?? this.sfx); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(this.verbIn); } s.start(T, Math.random()); s.stop(T + dur + 0.02);
  }
  punchStart(to?: AudioNode) { for (let i = 0; i < 9; i++) this.hiss(0.05 + i * 0.12, 0.03, 0.3, 3200 + (i % 2) * 900, { to, q: 6 }); this.tone(5200, 0, 0.09, 0.05, { to, type: 'triangle' }); this.tone(6900, 0.05, 0.07, 0.04, { to, type: 'triangle' }); }
  punchEnd(to?: AudioNode) { this.hiss(0, 0.05, 0.9, 900, { to, q: 1.5 }); this.tone(130, 0, 0.12, 0.7, { to }); this.tone(N(93), 0.05, 1.6, 0.22, { to, wet: to ? 0 : 0.5 }); this.tone(N(93) * 2.76, 0.05, 0.6, 0.07, { to }); }
  keys(to?: AudioNode, v = 0.05) { for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 3200, i * 0.045 + Math.random() * 0.03, 0.07, v * (0.5 + Math.random()), { to, type: 'triangle' }); }
  door(p: Pos, v = 1) { if (!this.ready) return; const pan = this.panner(); this.place(pan, p); pan.connect(this.sfx); const w = this.ctx.createGain(); w.gain.value = 0.35; pan.connect(w); w.connect(this.verbIn); const k = 0.85 + Math.random() * 0.4; this.tone(310 * k, 0, 0.35, 0.10 * v, { to: pan, type: 'sawtooth', f2: 520 * k, a: 0.12 }); this.tone(690 * k, 0.1, 0.22, 0.035 * v, { to: pan, type: 'triangle', f2: 460 * k, a: 0.06 }); this.hiss(0.02, 0.4, 0.22 * v, 420, { to: pan, f2: 180, a: 0.08 }); this.hiss(0.9, 0.12, 0.3 * v, 200, { to: pan }); this.tone(74, 0.9, 0.16, 0.28 * v, { to: pan }); }
  lamp(on: boolean, to?: AudioNode) { this.hiss(0, 0.02, 0.5, on ? 3400 : 2300, { to, q: 3 }); this.tone(on ? 1900 : 1300, 0, 0.03, 0.1, { to, type: 'square' }); }
  paper() { this.hiss(0, 0.16, 0.22, 2600, { f2: 5200, q: 0.7, a: 0.04 }); this.hiss(0.1, 0.14, 0.14, 4200, { q: 0.8, a: 0.03 }); }
  stamp() { this.tone(82, 0, 0.18, 0.9); this.hiss(0, 0.07, 0.8, 500, { q: 0.8, wet: 0.2 }); }
  thunk(p?: Pos) { if (!this.ready) return; let to: AudioNode | undefined; if (p) { const pan = this.panner(); pan.refDistance = 7; this.place(pan, p); pan.connect(this.sfx); to = pan; } this.tone(58, 0, 0.7, 0.9, { to, wet: 0.4, f2: 34 }); this.hiss(0, 0.12, 0.8, 700, { to, wet: 0.3 }); this.tone(100, 0.02, 0.9, 0.15, { to, type: 'sawtooth', f2: 28 }); }
  heart(v: number) { this.tone(52, 0, 0.16, 0.55 * v, { f2: 36 }); this.tone(46, 0.2, 0.18, 0.4 * v, { f2: 32 }); }
  breath(to: AudioNode | undefined, v: number) { this.hiss(0, 0.9, v, 900, { to, q: 1.2, f2: 1500, a: 0.35 }); this.hiss(1.1, 1.1, v * 0.8, 1300, { to, q: 1.1, f2: 600, a: 0.3 }); }
  /** Coups sourds contre une vitre. */
  knock(p: Pos, n = 2) { if (!this.ready) return; const pan = this.panner(); pan.refDistance = 3; this.place(pan, p); pan.connect(this.sfx); const w = this.ctx.createGain(); w.gain.value = 0.4; pan.connect(w); w.connect(this.verbIn); for (let i = 0; i < n; i++) { this.tone(168, i * 0.42, 0.11, 0.7, { to: pan, f2: 120 }); this.hiss(i * 0.42, 0.04, 0.5, 1300, { to: pan, q: 2 }); } }
  static starts() { let t = 0; return Audio.SONG.map(([n, d]) => { const r = { n, d, t }; t += d; return r; }); }
  /** Note du canon à la pulsation b (32 pulsations par tour). */
  static noteAt(b: number) { const k = ((b % 32) + 32) % 32; let i = Audio.SUNG.length - 1; while (i > 0 && Audio.SUNG[i].t > k) i--; return i; }
  hum(i: number, beat: number, to: AudioNode, wear: number) { const q = Audio.SUNG[i], f = N(q.n - 12) * (1 - wear * 0.004), d = q.d * beat; this.tone(f, 0, d * 1.05, 0.34, { to, a: 0.07 }); this.tone(f * 2.004, 0, d * 0.9, 0.12, { to, a: 0.08, type: 'triangle' }); this.tone(f * 1.006, 0.02, d, 0.15, { to, a: 0.1 }); }
  drip(p: Pos) { const pan = this.panner(); this.place(pan, p); pan.connect(this.sfx); const w = this.ctx.createGain(); w.gain.value = 0.7; pan.connect(w); w.connect(this.verbIn); const f = 900 + Math.random() * 900; this.tone(f, 0, 0.07, 0.10, { to: pan, f2: f * 1.9 }); }
  bell(n: number, t: number, v: number, to?: AudioNode) { const f = N(n); [[0.5, 0.5, 4], [1, 1, 3.4], [1.19, 0.45, 2.4], [1.5, 0.3, 2], [2, 0.5, 1.7], [2.74, 0.22, 1], [4.07, 0.1, 0.6]].forEach(([r, a, d]) => this.tone(f * r, t, d, v * a * 0.3, { to: to ?? this.mus, wet: 0.35 })); }

  // ---- « Frère Jacques », en mineur, une voix par veilleur
  static SONG: [number, number][] = [[62, 1], [64, 1], [65, 1], [62, 1], [62, 1], [64, 1], [65, 1], [62, 1], [65, 1], [67, 1], [69, 2], [65, 1], [67, 1], [69, 2], [69, 0.5], [70, 0.5], [69, 0.5], [67, 0.5], [65, 1], [62, 1], [69, 0.5], [70, 0.5], [69, 0.5], [67, 0.5], [65, 1], [62, 1], [62, 1], [57, 1], [62, 2], [62, 1], [57, 1], [62, 2]];
  static SUNG = Audio.starts();
  /** Joue le canon ; voices entre une par une toutes les huit pulsations. Renvoie de quoi l'arrêter. */
  canon(voices: number, beat: number, to: AudioNode, o: { v?: number; repeat?: boolean; old?: boolean } = {}) {
    let alive = true, timer = 0; const c = this.ctx, start = c.currentTime + 0.15, total = Audio.SONG.reduce((a, q) => a + q[1], 0); const heads = Array.from({ length: voices }, (_, i) => ({ i: 0, t: start + i * 8 * beat, loop: 0 }));
    const g = c.createGain(); g.connect(to); const tick = () => {
      if (!alive) return; heads.forEach((h, vi) => { while (h.t < c.currentTime + 1.2) { if (h.i >= Audio.SONG.length) { if (!o.repeat && h.loop >= 0) { h.t = Infinity; return; } h.i = 0; h.loop++; } const [n, d] = Audio.SONG[h.i++]; this.box(n + 12 - (vi % 3 === 1 ? 12 : 0) + (vi % 3 === 2 ? 12 : 0), h.t - c.currentTime, beat * d, (o.v ?? 0.16) / (1 + vi * 0.18), g, o.old, vi); h.t += d * beat; } });
      timer = window.setTimeout(tick, 350);
    }; tick(); void total; return { stop: () => { alive = false; clearTimeout(timer); g.gain.setTargetAtTime(0, c.currentTime, 0.4); setTimeout(() => g.disconnect(), 3000); } };
  }
  box(n: number, t: number, d: number, v: number, to: AudioNode, old = false, vi = 0) { t = Math.max(0, t); const w = old ? 1 + Math.sin((this.ctx.currentTime + t) * 3.1) * 0.006 : 1 - vi * 0.0016, f = N(n) * w; this.tone(f, t, Math.min(2.6, d * 2.2 + 0.7), v, { to, a: 0.003 }); this.tone(f * 3.01, t, 0.35, v * 0.22, { to }); this.tone(f * 5.4, t, 0.08, v * 0.16, { to }); if (old) this.tone(f * 0.5, t, d * 1.6, v * 0.5, { to, type: 'triangle' }); }
  crackle(dur: number, to: AudioNode) { for (let t = 0; t < dur; t += 0.05 + Math.random() * 0.16) this.hiss(t, 0.012, 0.25 + Math.random() * 0.5, 2500 + Math.random() * 3000, { to, q: 2 }); }
}
export const audio = new Audio();
