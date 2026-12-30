// Le plan de l'établissement, dessiné au crayon : murs, postes, trajets des veilles.
import { DOORS, GLASS, H, POOL, POSTS, PROPS, ROOMS, SIZE, SPOTS, VITRE, W, grid, ix } from './map';
import { CSS_HUES } from './ghost';
import { Run, hhmm } from './run';

export interface PlanOpts {
  scale: number; todo?: Set<number>; done?: Set<number>; acts?: { x: number; z: number; done: boolean; label: string }[]; runs?: { run: Run; upTo?: number; label?: string }[];
  me?: { x: number; z: number; yaw: number }; live?: { x: number; z: number; i: number }[]; hasKey?: boolean; end?: boolean; hot?: number; // hot : heure courante, met en évidence le tronçon correspondant
}
const INK = '#2c2620';
let baseCache: { key: string; c: HTMLCanvasElement } | null = null;

function base(s: number, hasKey: boolean) {
  const key = s + '|' + hasKey; if (baseCache?.key === key) return baseCache.c;
  const c = document.createElement('canvas'); c.width = W * s; c.height = H * s; const g = c.getContext('2d')!;
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#e2d8b4'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,96,50,${rnd() * 0.07})`; g.fillRect(rnd() * c.width, rnd() * c.height, 1 + rnd() * 4, 1 + rnd() * 3); }
  g.strokeStyle = 'rgba(120,96,50,.16)'; g.lineWidth = 1; for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(c.width * f, 0); g.lineTo(c.width * f, c.height); g.stroke(); } g.beginPath(); g.moveTo(0, c.height / 2); g.lineTo(c.width, c.height / 2); g.stroke();
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (grid[ix(x, z)] === 0) { let near = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Z = z + b; if (X >= 0 && Z >= 0 && X < W && Z < H && grid[ix(X, Z)] !== 0) near = true; } if (near) { g.fillStyle = '#6b5f4a'; g.fillRect(x * s, z * s, s, s); } }
  for (const r of ROOMS) { g.fillStyle = r.service ? (hasKey ? 'rgba(150,120,90,.16)' : 'rgba(110,90,70,.42)') : 'rgba(250,244,220,.35)'; g.fillRect(r.x0 * s, r.z0 * s, (r.x1 - r.x0 + 1) * s, (r.z1 - r.z0 + 1) * s); }
  g.fillStyle = 'rgba(60,120,130,.38)'; g.fillRect(POOL.x0 * s, POOL.z0 * s, (POOL.x1 - POOL.x0 + 1) * s, (POOL.z1 - POOL.z0 + 1) * s);
  g.fillStyle = 'rgba(70,58,42,.30)'; for (const p of PROPS) { const q = SIZE[p.t]; if (p.y) continue; if (p.t === 'partSpine') { g.fillRect((p.x - p.w!) * s, (p.z - 0.08) * s, p.w! * 2 * s, 0.16 * s); continue; } if (!q) continue; const o = (p.r ?? 0) % 2 === 1, a = Math.max(0.09, o ? q[1] : q[0]), b = Math.max(0.09, o ? q[0] : q[1]); g.fillRect((p.x - a) * s, (p.z - b) * s, a * 2 * s, b * 2 * s); }
  for (const d of DOORS) { const x = d.x * s, z = d.z * s; g.fillStyle = d.kind === 'arch' ? 'rgba(240,230,200,.8)' : d.service && !hasKey ? '#8c2018' : '#d8cca4'; if (d.axis === 'z') g.fillRect(x, z, d.n * s, s); else g.fillRect(x, z, s, d.n * s); if (d.kind !== 'arch') { g.strokeStyle = INK; g.lineWidth = Math.max(1, s / 9); g.beginPath(); if (d.axis === 'z') { g.moveTo(x, z + s / 2); g.lineTo(x + d.n * s, z + s / 2); } else { g.moveTo(x + s / 2, z); g.lineTo(x + s / 2, z + d.n * s); } g.stroke(); } }
  g.fillStyle = '#7fb0a8'; for (const q of GLASS) g.fillRect(q.x * s, (q.z + 0.35) * s, q.n * s, 0.3 * s);
  g.fillStyle = '#4a4032'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const big = s >= 13 ? 10 : 10; g.font = `${big}px PIXA`;
  const off: Record<string, [number, number]> = { b: [27, 7], g: [8.5, 15.1], c: [48, 6.9], m: [27, 20.6], j: [42, 19], h: [7.4, 23.9], t: [7.5, 9], x: [10, 30.6], s: [22, 36.2], k: [49.4, 40.6], v: [52.6, 19], r: [37.8, 34.1], i: [7, 37.2], l: [17.6, 20.5], d: [17.7, 27.4] };
  for (const r of ROOMS) { const o = off[r.id]; g.fillText(r.id === 'x' ? 'SERVICE' : r.id === 'm' ? 'SALON' : r.id === 'd' ? 'DIRECT.' : r.short, Math.round(o[0] * s), Math.round(o[1] * s)); }
  baseCache = { key, c }; return c;
}

export function drawPlan(cv: HTMLCanvasElement, o: PlanOpts) {
  const s = o.scale, w = W * s, h = H * s; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d')!; g.drawImage(base(s, !!o.hasKey), 0, 0); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const { run, upTo } of o.runs ?? []) {
    const col = CSS_HUES[(run.night - 1) % CSS_HUES.length], n = Math.min(run.n, Math.floor((upTo ?? 1e9) * 15) + 1), d = run.data, off = ((run.night - 1) % 5 - 2) * 0.09;
    g.strokeStyle = col; g.globalAlpha = 0.8; g.lineWidth = Math.max(1.5, s / 6); g.beginPath();
    for (let i = 0; i < n; i += 3) { const x = (d[i * 5] + off) * s, z = (d[i * 5 + 1] + off) * s; if (i === 0) g.moveTo(x, z); else g.lineTo(x, z); } g.stroke(); g.globalAlpha = 1;
    if (o.hot !== undefined) { const a = Math.max(0, Math.floor((o.hot - 4) * 15)), b = Math.min(n, Math.floor((o.hot + 4) * 15)); if (b > a) { g.lineWidth = Math.max(3, s / 2.6); g.globalAlpha = 0.35; g.beginPath(); for (let i = a; i < b; i += 3) { const x = (d[i * 5] + off) * s, z = (d[i * 5 + 1] + off) * s; if (i === a) g.moveTo(x, z); else g.lineTo(x, z); } g.stroke(); g.globalAlpha = 1; } }
    g.fillStyle = col; for (let t = 0; t <= run.dur; t += 10) { const i = t * 15; if (i >= n) break; const b = t % 30 === 0; g.beginPath(); g.arc((d[i * 5] + off) * s, (d[i * 5 + 1] + off) * s, b ? s / 4 : s / 7, 0, 7); g.fill(); }
  }
  // heures écrites à côté des pointages
  const used: [number, number][] = []; g.font = '10px PIXA';
  for (const { run, upTo } of o.runs ?? []) {
    const col = CSS_HUES[(run.night - 1) % CSS_HUES.length];
    const lab = (x: number, z: number, t: number) => { const tx = hhmm(t); let X = Math.round(x * s), Z = Math.round(z * s); X = Math.max(24, Math.min(w - 24, X)); Z = Math.max(8, Math.min(h - 8, Z)); for (let k = 0; k < 8 && used.some((u) => Math.abs(u[0] - X) < 42 && Math.abs(u[1] - Z) < 11); k++) Z += 11; used.push([X, Z]); g.fillStyle = 'rgba(236,228,200,.86)'; g.fillRect(X - 20, Z - 6, 41, 11); g.fillStyle = col; g.fillText(tx, X, Z); };
    for (const m of run.marks) if (m.t <= (upTo ?? 1e9)) lab(m.x, m.z + (m.z > 30 ? -1.1 : 1.1), m.t);
  }
  const dot = (x: number, z: number, t: string, on: boolean, done: boolean) => { const r = s * 0.62; g.beginPath(); g.arc(x * s, z * s, r, 0, 7); g.fillStyle = done ? '#7d8a5c' : on ? '#b32a1c' : '#cfc29a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = on || done ? '#3a1410' : '#6a5c44'; g.stroke(); g.fillStyle = on || done ? '#fff6dc' : '#4a4032'; g.font = '10px PIXA'; g.fillText(done ? 'OK' : t, Math.round(x * s) + 1, Math.round(z * s) + 1); };
  for (const p of POSTS) dot(p.x + p.nx * 0.45, p.z + p.nz * 0.45, String(p.n), !!o.todo?.has(p.n), !!o.done?.has(p.n));
  for (const a of o.acts ?? []) dot(a.x, a.z, '!', true, a.done);
  if (o.end) { const r = SPOTS.registre; g.fillStyle = '#b32a1c'; g.font = '10px PIXA'; g.fillText('REGISTRE', (r.x - 0.6) * s, (r.z + 0.1) * s); }
  for (const l of o.live ?? []) { g.beginPath(); g.arc(l.x * s, l.z * s, s * 0.5, 0, 7); g.fillStyle = CSS_HUES[l.i % CSS_HUES.length]; g.fill(); g.strokeStyle = '#fff8e0'; g.lineWidth = 2; g.stroke(); }
  if (o.me) { const { x, z, yaw } = o.me; g.save(); g.translate(x * s, z * s); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -s * 0.95); g.lineTo(s * 0.55, s * 0.6); g.lineTo(0, s * 0.25); g.lineTo(-s * 0.55, s * 0.6); g.closePath(); g.fillStyle = '#14100c'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff8e0'; g.stroke(); g.restore(); }
}
export const ACT_POS: Record<string, { x: number; z: number }> = { tel: SPOTS.telDir, disj: { x: 44.7, z: 38.2 }, gramo: SPOTS.gramophone, purge: SPOTS.purge, vitre: VITRE };
