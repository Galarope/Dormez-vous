// Textures dessinées par le code : panneaux, cadrans, verrières, feuillages, visages.
import * as THREE from 'three';
import { TEX, setupTex } from './assets';

const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return [c, g] as const; };
export const canvasTex = (c: HTMLCanvasElement) => setupTex(new THREE.CanvasTexture(c));
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function hard(c: HTMLCanvasElement) { // texte sans lissage
  const g = c.getContext('2d')!, d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
  g.putImageData(d, 0, 0);
}
export function signTex(text: string, w: number, h: number, fg: string, bg: string, size = 20, border = true) {
  const [c, g] = cv(w, h), [t, q] = cv(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = 1; g.strokeRect(2.5, 2.5, w - 5, h - 5); }
  q.font = `${size}px PIXA`; q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
  const lines = text.split('\n'); lines.forEach((s, i) => q.fillText(s, Math.round(w / 2), Math.round(h / 2 + (i - (lines.length - 1) / 2) * size * 1.15)));
  hard(t); g.drawImage(t, 0, 0);
  const r = rng(text.length * 77 + w); g.fillStyle = 'rgba(60,40,20,.25)';
  for (let i = 0; i < 26; i++) g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
  return canvasTex(c);
}

export function paintAll() {
  const r = rng(5);
  { // mur vitré du jardin d'hiver
    const [c, g] = cv(64, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#1c2c48'); gr.addColorStop(1, '#0c1420'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    g.fillStyle = 'rgba(150,180,220,.10)'; for (let i = 0; i < 9; i++) { const x = r() * 64; g.fillRect(x, 0, 1, 128 * r()); }
    g.fillStyle = '#39504a'; for (const x of [0, 30, 60]) g.fillRect(x, 0, 4, 128); for (const y of [0, 42, 84, 124]) g.fillRect(0, y, 64, 4);
    g.fillStyle = '#5a7a6e'; for (const x of [0, 30, 60]) g.fillRect(x, 0, 1, 128);
    TEX.glasswall = canvasTex(c);
  }
  { // verrière
    const [c, g] = cv(128, 128); g.fillStyle = '#16233c'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(200,215,255,${0.2 + r() * 0.8})`; g.fillRect(r() * 128 | 0, r() * 128 | 0, 1, 1); }
    g.fillStyle = 'rgba(120,150,190,.12)'; g.beginPath(); g.ellipse(80, 40, 50, 18, 0.5, 0, 7); g.fill();
    g.fillStyle = '#2c423c'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 3, 128); g.fillRect(0, i * 32, 128, 3); }
    TEX.glassroof = canvasTex(c);
  }
  { // fenêtre haute au clair de lune
    const [c, g] = cv(64, 96); g.fillStyle = '#4c4a3c'; g.fillRect(0, 0, 64, 96);
    g.beginPath(); g.moveTo(5, 92); g.lineTo(5, 30); g.arc(32, 30, 27, Math.PI, 0); g.lineTo(59, 92); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, '#6f8fbc'); gr.addColorStop(1, '#2a3c58'); g.fillStyle = gr; g.fill();
    g.fillStyle = '#26302c'; g.fillRect(31, 2, 3, 92); for (const y of [30, 60]) g.fillRect(4, y, 56, 3); TEX.window = canvasTex(c);
  }
  { // feuillages
    const [c, g] = cv(96, 96);
    for (let i = 0; i < 170; i++) {
      const x = 48 + (r() - 0.5) * 92, y = 96 - r() * 92, a = -Math.PI / 2 + (r() - 0.5) * 2.2, l = 10 + r() * 20;
      const v = 30 + r() * 70; g.strokeStyle = `rgb(${v * 0.5 | 0},${v | 0},${v * 0.55 | 0})`; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l + (r() - 0.5) * 8, y + Math.sin(a) * l * 0.8); g.stroke();
    }
    hard(c); TEX.leaves = canvasTex(c);
  }
  { // palme
    const [c, g] = cv(32, 96); g.strokeStyle = '#3c4a26'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 96); g.lineTo(16, 4); g.stroke();
    for (let y = 8; y < 90; y += 4) { const w = 14 * Math.sin((y / 96) * Math.PI) + 2; g.strokeStyle = y % 8 ? '#3f6a3a' : '#2c4f33'; g.beginPath(); g.moveTo(16, y + 6); g.lineTo(16 - w, y); g.moveTo(16, y + 6); g.lineTo(16 + w, y); g.stroke(); }
    hard(c); TEX.frond = canvasTex(c);
  }
  { // cadran d'horloge
    const [c, g] = cv(64, 64); g.fillStyle = '#2a2018'; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill(); g.fillStyle = '#e8e0c0'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill();
    g.fillStyle = '#1c1814'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, big = i % 3 === 0; g.save(); g.translate(32, 32); g.rotate(a); g.fillRect(-1, -25, big ? 3 : 2, big ? 7 : 4); g.restore(); }
    hard(c); TEX.clock = canvasTex(c);
  }
  { // touches de piano
    const [c, g] = cv(128, 16); g.fillStyle = '#d8d0b0'; g.fillRect(0, 0, 128, 16); g.fillStyle = '#4a4438'; for (let x = 0; x < 128; x += 4) g.fillRect(x, 0, 1, 16); g.fillStyle = '#14120f'; for (let x = 0; x < 128; x += 28) for (const k of [3, 7, 15, 19, 23]) g.fillRect(x + k, 0, 2, 9); TEX.keys = canvasTex(c);
  }
  { // papier réglé (registre, feuillets)
    const [c, g] = cv(64, 48); g.fillStyle = '#ddd2a8'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#8a7a5a'; g.fillRect(31, 0, 2, 48); g.fillStyle = '#5a5648'; for (let y = 6; y < 46; y += 4) { g.fillRect(4, y, 10 + r() * 13, 1); g.fillRect(37, y, 8 + r() * 15, 1); } TEX.paper = canvasTex(c);
  }
  { // foyer de chaudière
    const [c, g] = cv(32, 24); g.fillStyle = '#1a0a04'; g.fillRect(0, 0, 32, 24); for (let i = 0; i < 90; i++) { g.fillStyle = ['#ff7a20', '#ffb040', '#d03a10', '#ffe08a'][r() * 4 | 0]; g.fillRect(2 + r() * 27 | 0, 5 + r() * 17 | 0, 2, 2); } g.fillStyle = '#0c0806'; for (let x = 3; x < 32; x += 6) g.fillRect(x, 0, 2, 24); TEX.fire = canvasTex(c);
  }
  { // porte d'entrée
    const [c, g] = cv(128, 128); g.fillStyle = '#3a2417'; g.fillRect(0, 0, 128, 128); for (const x of [0, 64]) { g.fillStyle = '#22140c'; g.fillRect(x + 4, 84, 56, 38); g.fillStyle = '#4c3020'; g.fillRect(x + 8, 88, 48, 30); g.fillStyle = '#0e1622'; g.fillRect(x + 8, 10, 48, 66); g.fillStyle = '#2a3a50'; g.fillRect(x + 10, 12, 12, 62); g.fillStyle = '#6a5a30'; for (let k = 0; k < 4; k++) g.fillRect(x + 12 + k * 12, 10, 2, 66); g.fillRect(x + 8, 42, 48, 2); } g.fillStyle = '#c0a040'; g.fillRect(56, 80, 4, 10); g.fillRect(68, 80, 4, 10); TEX.entree = canvasTex(c);
  }
  { // carrelage de cabine : bois peint
    const [c, g] = cv(32, 64); g.fillStyle = '#6f8f80'; g.fillRect(0, 0, 32, 64); for (let x = 0; x < 32; x += 8) { g.fillStyle = '#4f6c60'; g.fillRect(x, 0, 1, 64); g.fillStyle = '#86a797'; g.fillRect(x + 1, 0, 1, 64); } for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,40,30,.35)' : 'rgba(190,190,160,.2)'; g.fillRect(r() * 32 | 0, r() * 64 | 0, 1 + r() * 2 | 0, 1 + r() * 4 | 0); } TEX.planks = canvasTex(c);
  }
}

/** Visage du veilleur. wear : 0 = effacé à la gomme, 1 = plus rien. */
export function faceTex(wear: number, seed: number) {
  const [c, g] = cv(32, 32), r = rng(seed * 31 + 7);
  g.fillStyle = '#b9a58c'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#8f7c66'; g.fillRect(0, 22, 32, 10); g.fillStyle = '#c9b79e'; g.fillRect(9, 6, 14, 10);
  if (wear < 0.75) {
    g.fillStyle = '#4a3a30'; g.fillRect(9, 13, 4, 2); g.fillRect(19, 13, 4, 2); // orbites
    g.fillStyle = '#7d6854'; g.fillRect(15, 14, 2, 5); g.fillStyle = '#5e453a'; g.fillRect(12, 23, 8, 1);
  }
  const n = 10 + wear * 70; // coups de gomme
  for (let i = 0; i < n; i++) { const y = 9 + r() * 17, w = 5 + r() * 16; g.fillStyle = `rgba(${190 + r() * 25 | 0},${172 + r() * 20 | 0},${148 + r() * 20 | 0},${0.25 + r() * 0.4})`; g.fillRect(16 - w / 2 + (r() - 0.5) * 9, y, w, 1 + r() * 2); }
  return canvasTex(c);
}
export function numTex(n: number) {
  const [c, g] = cv(48, 64); g.fillStyle = '#e4dcc0'; g.fillRect(0, 0, 48, 64); g.strokeStyle = '#8c2018'; g.lineWidth = 3; g.strokeRect(3.5, 3.5, 41, 57);
  const [t, q] = cv(48, 64); q.font = '30px PIXA-Bold'; q.fillStyle = '#7c1a14'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(n), 24, 28); q.font = '10px PIXA'; q.fillStyle = '#2a2018'; q.fillText('POSTE', 24, 52); hard(t); g.drawImage(t, 0, 0);
  return canvasTex(c);
}
