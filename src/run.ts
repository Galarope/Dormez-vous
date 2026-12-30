// Une ronde enregistrée : c'est elle qui revient hanter les nuits suivantes.
export const RATE = 15; // échantillons par seconde
export const F_LAMP = 1, F_CROUCH = 2, F_PUNCH = 4, F_RUN = 8;

export interface Mark { t: number; k: 'post' | 'act' | 'end'; n: number; x: number; z: number }
export interface Pose { x: number; z: number; yaw: number; pitch: number; flags: number; alive: boolean }

export class Run {
  data: number[] = []; // x, z, yaw, pitch, flags
  marks: Mark[] = [];
  night = 0;
  answered = false; // a décroché le téléphone de la loge
  get n() { return this.data.length / 5; }
  get dur() { return Math.max(0, (this.n - 1) / RATE); }
  push(x: number, z: number, yaw: number, pitch: number, flags: number) { this.data.push(x, z, yaw, pitch, flags); }

  at(t: number, out: Pose, q = 0): Pose {
    if (q > 0) t = Math.floor(t * q) / q; // une bande usée saute des images
    const f = t * RATE, i = Math.floor(f), n = this.n;
    out.alive = t >= 0 && t <= this.dur;
    const a = Math.max(0, Math.min(n - 1, i)) * 5, b = Math.max(0, Math.min(n - 1, i + 1)) * 5, k = Math.max(0, Math.min(1, f - i)), d = this.data;
    out.x = d[a] + (d[b] - d[a]) * k; out.z = d[a + 1] + (d[b + 1] - d[a + 1]) * k;
    let dy = d[b + 2] - d[a + 2]; dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
    out.yaw = d[a + 2] + dy * k; out.pitch = d[a + 3] + (d[b + 3] - d[a + 3]) * k; out.flags = d[a + 4];
    return out;
  }

  encode() {
    const n = this.data.length, v = new DataView(new ArrayBuffer(n * 2));
    for (let i = 0; i < n; i++) {
      const c = i % 5; let x = this.data[i];
      if (c < 2) x *= 400; else if (c === 2) { x -= Math.round(x / (Math.PI * 2)) * Math.PI * 2; x *= 10000; } else if (c === 3) x *= 10000;
      v.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(x))), true);
    }
    const u = new Uint8Array(v.buffer); let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return { d: btoa(s), m: this.marks, n: this.night, a: this.answered };
  }
  static decode(o: any): Run {
    const r = new Run(), s = atob(o.d), v = new DataView(new ArrayBuffer(s.length));
    for (let i = 0; i < s.length; i++) v.setUint8(i, s.charCodeAt(i));
    for (let i = 0; i < s.length / 2; i++) { const c = i % 5, x = v.getInt16(i * 2, true); r.data.push(c < 2 ? x / 400 : c < 4 ? x / 10000 : x); }
    r.marks = o.m; r.night = o.n; r.answered = !!o.a;
    return r;
  }
}

export const hhmm = (t: number) => {
  const m = (22 * 60 + Math.floor(Math.max(0, t))) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(m % 60).padStart(2, '0')}`;
};
