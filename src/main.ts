// Application : écrans, sauvegarde, commandes, boucle.
import './style.css';
import * as THREE from 'three';
import { loadAll, TEX } from './assets';
import { audio } from './audio';
import { Cinema, Kind } from './cinema';
import { DEFAULTS, FailKind, Input, Night3D, Settings } from './game';
import { Gfx } from './gfx';
import { CSS_HUES } from './ghost';
import * as MAP from './map';
import { DOORS, postByN, sight } from './map';
import { DIFFS, Diff, NIGHTS, Night, RULES, SHORT, T_VITRE0 } from './nights';
import { paintAll, rng } from './paint';
import { ACT_POS, drawPlan } from './plan';
import { Pose, Run, hhmm } from './run';

const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const ui = $('#ui'), hud = $('#hud'), canvas = $<HTMLCanvasElement>('#c');
const KEY = 'dormez-vous.v1';
interface Contract { diff: Diff; night: number; blames: number; runs: any[]; leaves: number[]; endless: boolean; seed: number; grazes: number; fails: number; steps: number }
interface Save { set: Settings; contract: Contract | null; seen: string[]; best: number }
const load = (): Save => { try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { set: { ...DEFAULTS, ...s.set }, contract: s.contract ?? null, seen: s.seen ?? [], best: s.best ?? 0 }; } catch { return { set: { ...DEFAULTS }, contract: null, seen: [], best: 0 }; } };
const save = load();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* stockage indisponible : on joue sans sauvegarde */ } };

const gfx = new Gfx(canvas); let game: Night3D | null = null, cine: Cinema | null = null, paused = false, state = 'load', speed = 1;
const input: Input = { f: 0, s: 0, run: false, use: false, dx: 0, dy: 0, tapLamp: false, tapCrouch: false, tapUse: false, plan: false };
const keys = new Set<string>();

// ------------------------------------------------------------------ écrans
function show(html: string) { ui.innerHTML = html; const first = ui.querySelector<HTMLButtonElement>('button.def') ?? ui.querySelector<HTMLButtonElement>('button:not([disabled])'); select(first); ui.querySelectorAll('button').forEach((b) => { b.addEventListener('mouseenter', () => { select(b); audio.play('AS_UI_crt_menu_cursor_01', { v: 0.2 }); }); }); }
const select = (b: HTMLButtonElement | null) => { ui.querySelectorAll('.sel').forEach((q) => q.classList.remove('sel')); b?.classList.add('sel'); };
function on(id: string, fn: () => void) { ui.querySelector(`[data-a="${id}"]`)?.addEventListener('click', () => { void audio.init().then(() => audio.play('AS_UI_confirm_01', { v: 0.22 })); fn(); }); }
const btn = (a: string, t: string, c = 'go') => `<button class="${c}" data-a="${a}">${t}</button>`;
const planScale = () => Math.max(6, Math.floor(Math.min(innerWidth * 0.5 / 58, innerHeight * 0.62 / 43)));

function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
function lock(again = false) { try { const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => { if (!again) setTimeout(() => { if (state === 'play' && !paused && !document.pointerLockElement) lock(true); }, 1400); }); } catch { /* sans capture, on regarde en glissant */ } }
function clearStage() { game?.dispose(); game = null; cine?.dispose(); cine = null; hud.innerHTML = ''; paused = false; }

let theme: { stop: () => void } | null = null;
function music(voices: number) { theme?.stop(); theme = null; if (voices && audio.ready) theme = audio.canon(voices, 0.62, audio.mus, { repeat: true, v: 0.15 }); }

function title() {
  state = 'title'; unlock(); clearStage(); const c = save.contract; const n = c ? c.night : 1; cine = new Cinema('title', gfx, n, save.set.bright); music(Math.min(4, n));
  show(`<div class="title"><div class="in"><div><h1>DORMEZ-VOUS ?</h1><div class="sub">Une seule nuit. Tous ses veilleurs.</div></div>
    <div class="menu">${c ? btn('cont', c.endless ? `Reprendre les heures supplémentaires (nuit ${c.night})` : `Reprendre : ${NIGHTS[c.night - 1].day}, nuit ${c.night}`, 'def') : ''}${btn('new', 'Signer un nouveau contrat', c ? '' : 'def')}
    <button data-a="extra" ${save.seen.length ? '' : 'disabled'}>Heures supplémentaires${save.seen.length ? (save.best ? ` (record : ${save.best} nuits)` : '') : ' (après une première fin)'}</button>
    ${btn('how', 'Comment jouer', '')}${btn('set', 'Réglages', '')}${btn('cred', 'Crédits', '')}</div></div>
    <div class="foot">Casque conseillé. ${save.seen.length ? `Fins vues : ${save.seen.length} sur 3.` : 'Vingt à trente minutes.'}</div></div>`);
  on('cont', () => order()); on('new', () => chooseDiff(false)); on('extra', () => chooseDiff(true)); on('how', () => how(title)); on('set', () => settings(title)); on('cred', () => credits(title));
}
function chooseDiff(endless: boolean) {
  show(`<div class="veil"><div class="paper"><div class="head"><span>ÉTABLISSEMENT THERMAL DE VAUCREUSE</span><span>Service du personnel</span></div><h2>${endless ? 'Heures supplémentaires' : 'Contrat de veilleur de nuit'}</h2>
    <p>${endless ? "Des postes tirés au sort, une nuit de plus à chaque fois, un veilleur de plus à chaque nuit. Jusqu'où irez-vous ?" : 'Un poste à pourvoir. Un seul. Choisissez votre échelon.'}</p>
    ${(Object.keys(DIFFS) as Diff[]).map((d) => `<p><button class="go ${d === 'titulaire' ? 'def' : 'alt'}" data-a="${d}" style="min-width:9em">${DIFFS[d].name}</button> ${DIFFS[d].text}</p>`).join('')}
    ${save.contract ? '<p class="red">Le contrat en cours sera remplacé.</p>' : ''}${btn('back', 'Retour', 'go alt')}</div></div>`);
  for (const d of Object.keys(DIFFS) as Diff[]) on(d, () => { save.contract = { diff: d, night: 1, blames: 0, runs: [], leaves: [], endless, seed: (Math.random() * 1e9) | 0, grazes: 0, fails: 0, steps: 0 }; persist(); order(); });
  on('back', title);
}

const STARTS = [NIGHTS[0].start, NIGHTS[1].start, NIGHTS[2].start, NIGHTS[3].start, NIGHTS[4].start, NIGHTS[5].start, { x: 16.4, z: 10.6, yaw: -1 }, { x: 40.8, z: 24, yaw: 0 }, { x: 29.6, z: 35.8, yaw: 1.5 }, { x: 16, z: 21.8, yaw: -1.6 }, { x: 36, z: 40.6, yaw: 0 }, { x: 50, z: 40, yaw: 0 }, { x: 54, z: 15.5, yaw: 1.57 }];
const OPEN = Float32Array.from(DOORS, (d) => (d.kind === 'arch' ? 1 : 0));
/** Heures supplémentaires : le réveil le plus à l'écart des veilleurs déjà en ronde. */
function safeStart(c: Contract, n: number, r: () => number) {
  const runs = runsOf(c), q: Pose = { x: 0, z: 0, yaw: 0, pitch: 0, flags: 0, alive: true }; let best = STARTS[0], bv = 1e9;
  STARTS.forEach((s, i) => { if (n < 3 && [2, 5, 8, 10, 11].includes(i)) return; let v = r() * 0.4; for (const u of runs) for (let t = 0; t < 8; t += 0.5) { u.at(t, q); if (!q.alive) continue; const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < 4) v += 4; if (d < 17 && sight(q.x, q.z, s.x, s.z, 1.5, OPEN)) v += 3 / (1 + t) + 6 / (2 + d); } if (v < bv) { bv = v; best = s; } });
  return best;
}
function nightOf(c: Contract): Night {
  if (!c.endless) return NIGHTS[c.night - 1];
  const r = rng(c.seed + c.night * 101), n = c.night, pool = [1, 2, 3, 4, 5, 6, 7, ...(n >= 3 ? [8, 9, 10, 11, 12] : [])], k = Math.min(6, 4 + Math.floor(n / 3)), picks: number[] = []; while (picks.length < k) picks.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  const ref = NIGHTS[Math.min(5, n - 1)];
  return { ...ref, n, day: `Nuit ${n}`, title: 'Heures supplémentaires', where: 'Vous êtes déjà dans la nuit.', start: safeStart(c, n, r), tasks: picks.sort((a, b) => a - b).map((q) => ({ k: 'post', n: q })), due: 285, letter: ['Monsieur Jacques,', n === 1 ? 'Votre dévouement vous honore. La nuit, elle, est toujours la même.' : `Vous êtes ${n} en service cette nuit. Merci de ne pas vous gêner.`], note: 'Il n\'y a pas de dernière nuit.' };
}
const runsOf = (c: Contract) => c.runs.map((r) => Run.decode(r));
const blameTxt = (c: Contract) => { const m = maxBlames(c); return m > 20 ? `Blâmes : ${c.blames}` : `Blâmes : <span class="blames">${'X'.repeat(c.blames)}${'.'.repeat(Math.max(0, m - c.blames))}</span>`; };
const maxBlames = (c: Contract) => (c.endless && c.diff === 'stagiaire' ? 5 : DIFFS[c.diff].blames);

function order() {
  const c = save.contract!, n = nightOf(c), runs = runsOf(c); state = 'order'; unlock(); if (!cine || cine.kind !== 'title') { clearStage(); cine = new Cinema('title', gfx, c.night, save.set.bright); } music(Math.min(4, c.night));
  const D = DIFFS[c.diff], due = n.due + D.due;
  const acts = n.tasks.filter((t) => t.k === 'act') as Extract<Night['tasks'][number], { k: 'act' }>[], posts = n.tasks.filter((t) => t.k === 'post') as { n: number }[];
  show(`<div class="veil"><div class="paper"><div class="head"><span>ORDRE DE SERVICE n° ${c.night}</span><span>${n.day}, 22 h 00</span><span>${blameTxt(c)}</span></div>
    <div class="cols"><div><h2>${n.title}</h2>${n.letter.map((p) => `<p>${p}</p>`).join('')}
      <ul class="list box">${acts.map((a) => `<li><span class="red">${a.label} ${a.from ? `entre ${hhmm(T_VITRE0)} et ${hhmm(a.by)}` : `avant ${hhmm(a.by)}`}</span></li>`).join('')}<li>Pointer : ${posts.map((p) => `${p.n} ${postByN(p.n).name}`).join(', ')}</li><li>Signer le registre de la loge avant ${hhmm(due)}</li></ul>
      <p class="dim">${n.note}</p></div>
      <div style="width:min-content"><canvas id="op"></canvas><p class="dim" style="margin-top:.5em">${runs.length ? (D.routes ? 'Trajets des veilles : ' + runs.map((r) => `<span style="color:${CSS_HUES[(r.night - 1) % 8]}">nuit ${r.night}</span>`).join(', ') + '.' : 'Aucun trajet : souvenez-vous.') : "Vous serez seul dans l'établissement."}</p>${c.night === 2 && !c.endless ? `<div class="rules">${SHORT.map((r) => `<div>- ${r}</div>`).join('')}</div>` : ''}</div></div>
    <p class="dim">${n.where} 1 seconde vaut 1 minute.</p>
    ${btn('go', 'Prendre son service', 'go def')}${runs.length ? btn('redo', 'Refaire la nuit précédente', 'go alt') : ''}${btn('back', 'Écran titre', 'go alt')}</div></div>`);
  const op = $<HTMLCanvasElement>('#op'); const s = Math.max(6, Math.floor(Math.min(innerWidth * 0.40 / 58, innerHeight * 0.5 / 43))); drawPlan(op, { scale: s, todo: new Set(posts.map((p) => p.n)), acts: acts.map((a) => ({ ...ACT_POS[a.id], done: false, label: a.label })), runs: D.routes ? runs.map((run) => ({ run })) : [], hasKey: c.night >= 3, end: true, me: { x: n.start.x, z: n.start.z, yaw: n.start.yaw } });
  on('go', start); on('back', title); on('redo', () => { c.runs.pop(); c.night--; persist(); order(); });
}

let sayT = 0, tut: [number, () => boolean, string][] = [], lastTasks = '';
function say(text: string, dur = 4, cls = '') { const e = $('.say', hud); if (!e) return; e.textContent = text; e.className = 'say ' + cls; sayT = dur; }
function start() {
  const c = save.contract!, n = nightOf(c); clearStage(); music(0); ui.innerHTML = ''; state = 'play'; lock();
  game = new Night3D(n, runsOf(c), c.diff, save.set, gfx, { fail, done: nightDone, ending, leaf: readLeaf, say }, { endless: c.endless, leaves: new Set(c.leaves) }); game.cam.aspect = gfx.w / gfx.h; game.cam.updateProjectionMatrix(); warm(game.scene, game.cam);
  hud.innerHTML = `<div class="tasks"></div><div class="clock"><canvas class="dial" width="32" height="32"></canvas><div><div class="h"></div><div class="r"></div></div></div><div class="hint"></div><div class="dotc"></div><div class="prompt hide"></div><div class="say" style="opacity:0"></div><div class="eye"><span>IL VOUS VOIT</span><div class="bar"><i></i></div></div><div class="arrow hide" id="ar"><i></i></div><div id="cues"></div><div class="plan hide"><canvas></canvas><div class="leg"></div></div>`;
  lastTasks = ''; input.use = input.plan = false; hud.classList.remove('po'); input.dx = input.dy = 0; keys.clear(); const g = game;
  tut = c.night === 1 && !c.endless ? [[1, () => g.dist > 2.5, 'Regardez à la souris. Marchez avec ZQSD, WASD ou les flèches.'], [4, () => g.planOpen || g.dist > 22, 'Tab : sortir le plan. Les postes à pointer sont en rouge.'], [9, () => g.donePosts.size > 0, 'Trouvez un poste (lampe rouge clignotante) et maintenez E pour pointer.'], [14, () => !g.p.lamp || g.donePosts.size > 1, 'F : éteindre ou rallumer votre lampe. C : vous accroupir. Maj : courir.']] : [];
  if (c.night > 1) say(n.where, 4);
}
/** Compile les shaders et charge les textures avant la première image. */
function warm(s: THREE.Scene, c: THREE.PerspectiveCamera) { gfx.r.setRenderTarget(gfx.rt); gfx.r.compile(s, c); }

function hudFrame(dt: number) {
  const g = game!; const h = $('.clock .h', hud), r = $('.clock .r', hud); const left = Math.max(0, Math.ceil(g.due - g.t)); h.textContent = hhmm(g.t); r.textContent = g.left() ? `à rendre à ${hhmm(g.due)}` : 'signez le registre'; r.classList.toggle('hot', left < 45); dial(g.t, left / g.due);
  const tk = g.acts.map((a) => { const d = g.doneActs.has(a.id), w = a.from && g.t < a.from; return `<div class="${d ? 'done' : g.t > a.by - 25 ? 'hot' : ''}">${a.label} <span class="t">${d ? '' : w ? 'dès ' + hhmm(a.from!) : 'avant ' + hhmm(a.by)}</span></div>`; }).join('') + [...g.posts].map((n) => `<div class="${g.donePosts.has(n) ? 'done' : ''}">${n} ${postByN(n).name}</div>`).join('') + (g.left() ? '' : '<div class="hot">Loge : signer le registre</div>'); if (tk !== lastTasks) $('.tasks', hud).innerHTML = lastTasks = tk;
  const hi = $('.hint', hud); const ht = `${g.p.lamp ? 'lampe allumée' : 'lampe éteinte'}${g.p.crouching ? ', accroupi' : ''}`; if (hi.textContent !== ht) hi.textContent = ht;
  const pr = $('.prompt', hud), P = g.prompt; pr.classList.toggle('hide', !P); if (P) { const html = P.bad ? P.bad : `<span class="k">E</span>${P.label}`; if (pr.dataset.k !== P.key + P.label) { pr.dataset.k = P.key + P.label; pr.innerHTML = html + (P.bad ? '' : '<div class="bar"><i></i></div>'); pr.classList.toggle('bad', !!P.bad); } const b = pr.querySelector<HTMLElement>('.bar'); if (b) { b.style.visibility = P.hold > 0.3 ? 'visible' : 'hidden'; (b.firstChild as HTMLElement).style.width = `${100 * g.hold / P.hold}%`; } }
  if (tut.length && g.t > tut[0][0]) { if (tut[0][1]()) tut.shift(); else if (sayT <= 0.1) say(tut[0][2], 0.4); }
  if (!locked() && !drag && sayT <= 0 && g.t > 2) say('Cliquez pour regarder à la souris.', 0.3, 'soft');
  sayT -= dt; const s = $('.say', hud); s.style.opacity = sayT > 0 ? '1' : '0';
  let top = g.echoes[0]; for (const e of g.echoes) if (e.sus > (top?.sus ?? 0)) top = e; const v = top ? top.sus : 0, eye = $('.eye', hud), ar = $('#ar', hud); const sh = v > 0.03 && !(g.awake === top); eye.style.opacity = sh ? '1' : '0'; if (sh) { $('.bar i', eye).style.width = `${Math.min(100, v * 100)}%`; $('span', eye).textContent = g.seenBy ? 'VOUS VOUS ÊTES VU' : top.seeing > 0 ? 'IL VOUS VOIT' : 'IL HÉSITE'; }
  ar.classList.toggle('hide', !sh); if (sh) { const a = Math.atan2(-(top.pose.x - g.p.x), -(top.pose.z - g.p.z)) - g.p.yaw; ar.style.transform = `rotate(${-a}rad)`; }
  const cu = $('#cues', hud); if (g.cues.length) { for (const q of g.cues) { const d = document.createElement('div'); d.className = 'arrow cue'; d.style.transform = `rotate(${-(q.a - g.p.yaw)}rad)`; d.style.opacity = String(0.25 + q.v * 0.75); d.innerHTML = '<i></i>'; cu.append(d); setTimeout(() => d.remove(), 380); } g.cues.length = 0; }
  const pl = $('.plan', hud); if (g.planOpen !== input.plan) { g.planOpen = input.plan; pl.classList.toggle('hide', !input.plan); hud.classList.toggle('po', input.plan); audio.paper(); planT = 0; }
  if (g.planOpen) { planT -= dt; if (planT <= 0) { planT = 0.12; planDraw(g, pl); } }
}
let planT = 0;
function planDraw(g: Night3D, pl: HTMLElement) {
  const D = DIFFS[g.diff], cv = $<HTMLCanvasElement>('canvas', pl);
  drawPlan(cv, { scale: planScale(), todo: g.posts, done: g.donePosts, acts: g.acts.map((a) => ({ ...ACT_POS[a.id], done: g.doneActs.has(a.id), label: a.label })), runs: D.routes ? g.echoes.map((e) => ({ run: e.run })) : [], hot: g.t, hasKey: g.hasKey, end: true, me: g.p, live: D.live ? g.echoes.filter((e) => e.pose.alive).map((e) => ({ x: e.pose.x, z: e.pose.z, i: e.index })) : undefined });
  const leg = $('.leg', pl), t = g.echoes.length && D.routes ? g.echoes.map((e) => `<span style="color:${CSS_HUES[e.index % 8]}">nuit ${e.run.night}${e.pose.alive ? '' : ' (parti)'}</span>`).join('') + '<span>En gras : où ils sont maintenant, à 4 minutes près.</span>' : `<span>Il est ${hhmm(g.t)}.</span>`; if (leg.innerHTML !== t) leg.innerHTML = t;
}
let dialC: CanvasRenderingContext2D | null = null;
function dial(t: number, k: number) { const c = $<HTMLCanvasElement>('.dial', hud); dialC = c.getContext('2d')!; const g = dialC, m = 22 * 60 + t; g.clearRect(0, 0, 32, 32); g.fillStyle = '#b08a3a'; g.beginPath(); g.arc(16, 16, 16, 0, 7); g.fill(); g.fillStyle = '#e8e0c0'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(163,38,26,.55)'; g.beginPath(); g.moveTo(16, 16); g.arc(16, 16, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - k)); g.fill(); g.strokeStyle = '#14100c'; g.lineWidth = 2; const H = (a: number, l: number) => { g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(a) * l, 16 - Math.cos(a) * l); g.stroke(); }; H((m % 60) / 60 * 6.283, 11); g.lineWidth = 3; H(((m / 60) % 12) / 12 * 6.283, 7); }

function readLeaf(n: Night) { const c = save.contract!; if (!c.leaves.includes(n.n)) c.leaves.push(n.n); persist(); const d = document.createElement('div'); d.className = 'plan'; d.style.cssText = 'left:3vw;right:auto;max-width:34vw;top:46%'; d.innerHTML = `<div style="color:var(--ink);padding:.6em .8em"><div class="b">${n.leaf.text[0]}</div>${n.leaf.text.slice(2).map((q) => `<div style="margin-top:.5em">${q}</div>`).join('')}<div style="margin-top:.6em;opacity:.6">Feuillet ${c.leaves.length} sur 6</div></div>`; hud.append(d); setTimeout(() => d.remove(), 13000); }

function fail(k: FailKind, i: { night?: number; t: number; room: string; text?: string }) {
  const c = save.contract!, n = nightOf(c); c.blames++; c.fails++; persist(); state = 'fail'; unlock(); game?.hush(); audio.stamp(); const max = maxBlames(c), out = c.blames >= max;
  const why = k === 'vu' ? `Le veilleur de la nuit ${c.night} a été vu par le veilleur de la nuit ${i.night}.` : k === 'retard' ? "Le registre n'a pas été signé à temps." : i.text ?? '';
  const adv = k === 'vu' ? ['Il refera exactement le même geste au même instant. Vous savez maintenant quand.', 'Une lampe éteinte ne trahit personne.', 'Il ne peut pas vous voir pendant qu\'il pointe.', 'Si un trajet vous bloque, refaites la nuit d\'où il vient.', 'Le plan (Tab) épaissit le trajet là où il se trouve en ce moment.'][c.fails % 5] : k === 'retard' ? 'Courir fait du bruit, mais le bruit ne compte que si quelqu\'un écoute.' : 'Commencez par ce qui a une heure.';
  ui.innerHTML = ''; show(`<div class="veil"><div class="paper" style="max-width:calc(430px*var(--k))"><div class="head"><span>PROCÈS-VERBAL</span><span>${hhmm(i.t)}</span></div><h2>${k === 'vu' ? 'Vous vous êtes vu' : k === 'retard' ? 'Retard' : 'Anomalie'}</h2><p>${why}</p><p>Lieu : ${i.room || 'indéterminé'}. ${blameTxt(c)}</p><p>${out ? "L'Établissement en a pris note pour la dernière fois." : 'La nuit est annulée. Elle est à refaire.'}</p><p class="dim">${adv}</p>
    ${out ? btn('out', 'Signer le procès-verbal', 'go def') : btn('again', 'Reprendre la nuit', 'go def') + (c.runs.length ? btn('redo', 'Refaire la nuit précédente', 'go alt') : '') + btn('back', 'Écran titre', 'go alt')}<div style="height:calc(44px*var(--k))"></div><div class="stamp${out ? ' two' : ''}">${out ? 'MAINTENU<br>EN POSTE' : 'BLÂME'}</div></div></div>`);
  on('again', start); on('redo', () => { c.runs.pop(); c.night--; persist(); clearStage(); order(); }); on('back', title); on('out', () => { if (c.endless) endlessOver(); else playCine('C'); }); void n;
}
function nightDone(run: Run) {
  const c = save.contract!, g = game!; state = 'end'; unlock(); g.hush(); c.grazes += g.grazes; c.runs.push(run.encode()); const was = c.night; c.night++; if (c.endless) save.best = Math.max(save.best, was); persist();
  const all = c.runs.map((r) => Run.decode(r));
  show(`<div class="veil"><div class="paper"><div class="head"><span>REGISTRE DE LA LOGE</span><span>signé à ${hhmm(run.dur)}</span></div><div class="cols"><div style="max-width:calc(240px*var(--k))"><h2>Nuit ${was} rendue</h2>
    <p>${was === 1 ? 'Voici ce que vous avez fait cette nuit, à la minute près.' : 'Voici ce que vous avez ajouté à la nuit.'}</p><p>${was === 1 ? '<span class="red">Demain, il le refera. Exactement. Et vous serez là aussi.</span>' : `Vous serez ${was + 1} demain.`}</p>
    <p class="dim">Frôlements : ${g.grazes}. Distance : ${Math.round(g.dist)} m. ${blameTxt(c)}</p>${c.leaves.length ? `<p class="dim">Feuillets : ${c.leaves.length} sur 6.</p>` : ''}
    ${btn('next', 'Rentrer dormir', 'go def')}${btn('redo', 'Refaire cette nuit', 'go alt')}</div><canvas id="rp"></canvas></div></div></div>`);
  const cv = $<HTMLCanvasElement>('#rp'), s = Math.max(6, Math.floor(Math.min(innerWidth * 0.5 / 58, innerHeight * 0.62 / 43))); let t = 0; const id = setInterval(() => { if (!cv.isConnected) return clearInterval(id); t += run.dur / 70; drawPlan(cv, { scale: s, runs: [...all.slice(0, -1).map((r) => ({ run: r })), { run, upTo: t }], hasKey: was >= 3 }); if (t > run.dur) clearInterval(id); }, 45);
  on('next', () => { clearStage(); order(); }); on('redo', () => { c.runs.pop(); c.night--; persist(); clearStage(); order(); });
}
function endlessOver() { const c = save.contract!; save.contract = null; persist(); show(`<div class="fin"><h1>Heures supplémentaires</h1><div>${c.night - 1} nuit${c.night > 2 ? 's' : ''} rendue${c.night > 2 ? 's' : ''}. Record : ${save.best}.</div><div class="menu">${btn('again', 'Recommencer', 'def')}${btn('back', 'Écran titre', '')}</div></div>`); on('again', () => chooseDiff(true)); on('back', title); state = 'fin'; }

const LINES: Record<'A' | 'B' | 'C', [number, string][]> = {
  A: [[1, "Vous signez. L'encre des cinq lignes du dessus est encore humide. C'est la même signature."], [7, 'Quelqu\'un ouvre la porte de la loge. Puis quelqu\'un d\'autre. Ils ont tous fini leur ronde.'], [14, 'Personne ne se regarde. Chacun éclaire les mains du suivant.'], [21, "L'Établissement vous remercie de votre présence. Une nuit pleine n'a plus besoin de matin."]],
  B: [[0.8, 'Il vous regarde longtemps. Il dit : « Je rêvais que je faisais ma ronde. »'], [6.5, '« Rentre chez toi. Sonne les matines en passant. » « Et vous ? » « Nous ne sommes jamais venus. »'], [13, 'Une à une, derrière vous, les lampes s\'éteignent.'], [18, 'Il est six heures une. Ding. Dang. Dong.']],
  C: [[1, "L'Établissement ne renvoie personne. Il n'a qu'une nuit, et vous êtes dedans."], [7, 'Vous vous êtes vu trop souvent. On ne sait plus lequel est le bon.'], [13, 'Ne bougez plus. Laissez-vous regarder.']],
};
function ending(k: 'A' | 'B') { const c = save.contract!; LINES.B.length = 4; if (k === 'B' && c.leaves.length >= 6) LINES.B[4] = [24, 'Dans sa poche, il trouvera six feuillets de votre écriture. Il ne reviendra pas mardi.']; setTimeout(() => playCine(k), k === 'B' ? 1400 : 900); state = 'wait'; }
let cineK: 'A' | 'B' | 'C' | null = null, cineI = 0;
function playCine(k: 'A' | 'B' | 'C') {
  unlock(); const n = save.contract?.leaves.length ?? 0; clearStage(); music(0); ui.innerHTML = ''; cine = new Cinema(k as Kind, gfx, 6, save.set.bright); state = 'cine'; cineK = k; cineI = 0; if (!save.seen.includes(k)) save.seen.push(k); hud.innerHTML = '<div class="cine"></div>';
  const c = save.contract; if (c) { c.steps = n; if (k === 'C') { c.blames = Math.max(0, maxBlames(c) - 2); } else save.contract = null; } persist();
  if (audio.ready) { if (k === 'A') theme = audio.canon(4, 0.8, audio.mus, { repeat: true, v: 0.2 }); if (k === 'B') { for (let r = 0; r < 4; r++) [62, 57, 62].forEach((q, i) => audio.bell(q, 16 + r * 5.4 + i * 1.3, 0.75)); audio.loop('AS_AMB_indoor_pool_A_room_bed_loop', 0.2); } if (k === 'C') { audio.play('AS_STG_dread_swell_01', { v: 0.6 }); audio.loop('AS_DRN_04_bowed_metal_Dm_loop', 0.6); } }
}
const FIN: Record<'A' | 'B' | 'C', [string, string, number]> = { A: ['LA RONDE EST COMPLÈTE', 'Fin : titularisé. Il y avait une autre façon de quitter la nuit.', 29], B: ['LES MATINES', 'Fin : réveillé. Aucun de vous n\'est jamais venu.', 27], C: ['VOUS RESTEZ', 'Fin : maintenu en poste.', 18] };
function cineFrame() {
  if (!cineK || !cine) return; const L = LINES[cineK], e = $('.cine', hud); if (cineI < L.length && cine.t > L[cineI][0]) { if (e) { e.textContent = L[cineI][1]; } cineI++; if (cineK !== 'B') audio.play('AS_VHS_tracking_flutter_02', { v: 0.12 }); }
  if (cine.t > FIN[cineK][2] && state === 'cine') { state = 'fin'; const k = cineK, f = FIN[k]; hud.innerHTML = ''; show(`<div class="fin ${k === 'B' ? 'light' : ''}"><h1>${f[0]}</h1><div>${f[1]}<br>Fins vues : ${save.seen.length} sur 3.${save.seen.length === 1 ? '<br>Les heures supplémentaires sont ouvertes.' : ''}</div><div class="menu">${k === 'C' && save.contract ? btn('again', 'Reprendre le contrat (deux blâmes effacés)', 'def') : btn('again', 'Signer un nouveau contrat', 'def')}${btn('cred', 'Crédits', '')}${btn('back', 'Écran titre', '')}</div></div>`); on('again', () => { if (k === 'C' && save.contract) { clearStage(); order(); } else { clearStage(); title(); chooseDiff(false); } }); on('cred', () => credits(title)); on('back', title); }
}

function pause() {
  if (state !== 'play' || paused) return; paused = true; unlock(); if (audio.ctx) void audio.ctx.suspend(); const c = save.contract!;
  show(`<div class="veil"><div class="paper" style="min-width:calc(260px*var(--k))"><div class="head"><span>PAUSE</span><span>${hhmm(game!.t)}</span></div>
    <p>${btn('go', 'Reprendre', 'go def')}</p><p>${btn('leaves', `Relire les feuillets (${c.leaves.length} sur 6)`, 'go alt')}</p><p>${btn('how', 'Comment jouer', 'go alt')}</p><p>${btn('set', 'Réglages', 'go alt')}</p><p>${btn('re', 'Recommencer la nuit', 'go alt')}</p><p>${btn('back', 'Écran titre (la nuit en cours est perdue)', 'go alt')}</p></div></div>`);
  const again = () => { paused = false; pause(); };
  on('go', resume); on('how', () => how(again)); on('set', () => settings(again)); on('re', () => { void audio.ctx?.resume(); start(); }); on('back', () => { void audio.ctx?.resume(); title(); });
  on('leaves', () => { show(`<div class="veil"><div class="paper"><h2>Carnet du veilleur</h2>${c.leaves.length ? [...c.leaves].sort().map((n) => `<p>${NIGHTS[n - 1].leaf.text.filter(Boolean).map((t, i) => (i ? t : `<span class="red">${t}</span>`)).join('<br>')}</p>`).join('') : '<p>Aucun feuillet pour l\'instant. Il y en a un par nuit, quelque part sur le chemin.</p>'}${btn('b', 'Retour', 'go def')}</div></div>`); on('b', again); });
}
function resume() { paused = false; ui.innerHTML = ''; keys.clear(); if (audio.ctx) void audio.ctx.resume(); lock(); }

function how(back: () => void) {
  show(`<div class="veil"><div class="paper"><h2>Comment jouer</h2><p>Chaque nuit, pointez les postes demandés et signez le registre de la loge. Chaque nuit est la même nuit : les veilleurs que vous avez été y refont exactement ce que vous avez fait. <span class="red">Aucun ne doit vous voir.</span></p>
    <div class="keys"><kbd>Souris</kbd><span>regarder</span><kbd>ZQSD, WASD, flèches</kbd><span>marcher</span><kbd>Maj</kbd><span>courir (cela s'entend)</span><kbd>C</kbd><span>s'accroupir, se relever</span><kbd>F ou clic droit</kbd><span>lampe</span><kbd>E ou clic gauche</kbd><span>agir (maintenir)</span><kbd>Tab ou M</kbd><span>plan et trajets des veilles</span><kbd>Échap</kbd><span>pause</span></div>
    <div class="rules">${RULES.map((r) => `<div>- ${r}</div>`).join('')}</div><p class="dim">Tout ce que vous faites reste dans la nuit : où vous traînez, où vous regardez, votre lampe. Jouez cette nuit en pensant à la suivante.</p>${btn('b', 'Retour', 'go def')}</div></div>`); on('b', back);
}
function settings(back: () => void) {
  const s = save.set, R = (k: keyof Settings, t: string, a: number, b: number, st: number, f = (v: number) => `${Math.round(v * 100)} %`) => `<label>${t}</label><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"><span data-v="${k}">${f(s[k] as number)}</span>`;
  const T = (k: keyof Settings, t: string) => `<label>${t}</label><button class="tog" data-t="${k}">${s[k] ? 'oui' : 'non'}</button><span></span>`; const fm: Partial<Record<keyof Settings, (v: number) => string>> = { fov: (v) => `${v}`, def: (v) => `${v} l.` };
  show(`<div class="veil"><div class="paper"><h2>Réglages</h2><div class="set">${R('master', 'Volume général', 0, 1, 0.05)}${R('sfx', 'Bruits', 0, 1, 0.05)}${R('amb', 'Ambiance', 0, 1, 0.05)}${R('mus', 'Musique', 0, 1, 0.05)}${R('bright', 'Luminosité', 0.6, 1.8, 0.05)}${R('sens', 'Sensibilité', 0.2, 3, 0.1)}${R('fov', 'Champ de vision', 60, 100, 1, fm.fov)}${R('def', 'Définition', 180, 540, 90, fm.def)}${R('grain', 'Grain', 0, 1, 0.1)}${T('invert', 'Axe vertical inversé')}${T('cues', 'Afficher la direction des pas')}${T('bob', 'Balancement de la marche')}${T('shadows', 'Ombres des lampes (nuit suivante)')}</div>${btn('b', 'Retour', 'go def')}</div></div>`);
  ui.querySelectorAll<HTMLInputElement>('input').forEach((e) => e.addEventListener('input', () => { const k = e.dataset.k as keyof Settings; (s as any)[k] = Number(e.value); $(`[data-v="${k}"]`).textContent = (fm[k] ?? ((v: number) => `${Math.round(v * 100)} %`))(Number(e.value)); apply(); }));
  ui.querySelectorAll<HTMLButtonElement>('.tog').forEach((e) => e.addEventListener('click', () => { const k = e.dataset.t as keyof Settings; (s as any)[k] = !s[k]; e.textContent = s[k] ? 'oui' : 'non'; apply(); })); on('b', back);
}
function apply() { const s = save.set; Object.assign(audio.vol, { master: s.master, sfx: s.sfx, amb: s.amb, mus: s.mus }); audio.setVol(); if (gfx.target !== s.def) { gfx.target = s.def; resize(); } if (cine) cine.bright = s.bright; persist(); }
function credits(back: () => void) {
  show(`<div class="veil"><div class="paper credits"><h2>Crédits</h2><p>Tous les éléments téléchargés viennent d'itch.io, gratuits et marqués sans IA générative.</p>
    <p><span class="red">PSX Textures - 90 Seamless PS1-Style Textures</span><br>Francisco Cidade (fcidade), d'après ambientCG. CC0 1.0<br>fcidade.itch.io/psx-textures-vol-1</p>
    <p><span class="red">WRONG HOUSE - PSX Horror Interior Props</span><br>ItsXSteve. Licence de l'auteur, usage libre dans un jeu<br>steveonly4.itch.io/ps1-psx-glitchedmodels</p>
    <p><span class="red">PSX Abandoned Hospital Pack (Free)</span><br>Nickben12. Licence de l'auteur, usage libre dans un jeu<br>nickben12.itch.io/psx-abandoned-hospital-pack-free</p>
    <p><span class="red">Archive Static Lite</span><br>Staticfoundry. Licence libre de droits de l'auteur<br>staticfoundry.itch.io/archive-static-lite</p>
    <p><span class="red">Footstep Sound Effects</span><br>Anton Z. (Trade-A-Chest). Licence de l'auteur, usage libre dans un jeu<br>trade-a-chest.itch.io/footstep-sound-effects</p>
    <p><span class="red">PIXA - Pixel Font</span><br>Torki4. SIL Open Font License 1.1<br>torki4.itch.io/pixa</p>
    <p>« Frère Jacques » : air traditionnel, domaine public, arrangé ici en mineur et joué par le programme.</p>
    <p>Fait pour ce jeu : plan de l'établissement, veilleurs, architecture, colonnes, fontaine, piano, gramophone, chaudière, plantes, panneaux, horloges, eau, vapeur, et tous les bruits de mécanisme, cloches, portes et boîte à musique, synthétisés. Moteur 3D : Three.js (MIT).</p>${btn('b', 'Retour', 'go def')}</div></div>`); on('b', back);
}

// ------------------------------------------------------------------ commandes
const typing = () => ui.childElementCount > 0;
addEventListener('keydown', (e) => {
  if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F1'].includes(e.code)) e.preventDefault(); if (e.repeat && !typing()) return;
  if (typing()) {
    const b = [...ui.querySelectorAll<HTMLButtonElement>('button:not([disabled])')], i = b.findIndex((q) => q.classList.contains('sel')); const inp = document.activeElement instanceof HTMLInputElement; 
    if (['ArrowDown', 'KeyS', 'ArrowRight', 'Tab'].includes(e.code) && !(inp && e.code === 'ArrowRight')) { const n = b[(i + 1) % b.length]; select(n); n?.scrollIntoView({ block: 'nearest' }); audio.play('AS_UI_crt_menu_cursor_01', { v: 0.2 }); }
    if (['ArrowUp', 'KeyW', 'ArrowLeft'].includes(e.code) && !(inp && e.code === 'ArrowLeft')) { const n = b[(i - 1 + b.length) % b.length]; select(n); n?.scrollIntoView({ block: 'nearest' }); audio.play('AS_UI_crt_menu_cursor_01', { v: 0.2 }); }
    if (['Enter', 'Space', 'KeyE', 'NumpadEnter'].includes(e.code) && !e.repeat && b[i]) { e.preventDefault(); b[i].click(); }
    if (e.code === 'Escape' && paused) { const r = ui.querySelector<HTMLButtonElement>('[data-a="go"],[data-a="b"]'); r?.click(); } return;
  }
  if (state === 'cine' && ['Enter', 'Space', 'Escape'].includes(e.code) && cine && cineK && cine.t > 2) { cine.t = Math.max(cine.t, FIN[cineK][2]); return; }
  if (state !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return; }
  if (e.code === 'Tab' || e.code === 'KeyM') input.plan = !input.plan; if (e.code === 'KeyF') input.tapLamp = true; if (e.code === 'KeyC') input.tapCrouch = true; if (e.code === 'KeyE' || e.code === 'Enter') { input.use = true; input.tapUse = true; } keys.add(e.code);
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyE' || e.code === 'Enter') input.use = false; });
addEventListener('blur', () => { keys.clear(); input.use = false; pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let drag = false; const locked = () => document.pointerLockElement === canvas;
addEventListener('mousemove', (e) => { if (state !== 'play' || paused) return; if (locked() || drag) { input.dx += Math.max(-250, Math.min(250, e.movementX)); input.dy += Math.max(-250, Math.min(250, e.movementY)); } });
addEventListener('mousedown', (e) => { if (state !== 'play' || paused || typing()) return; if (!locked()) { lock(); drag = true; if (!document.pointerLockElement && e.button === 0) return; } if (e.button === 0) input.use = true; if (e.button === 2) input.tapLamp = true; });
addEventListener('mouseup', (e) => { drag = false; if (e.button === 0) input.use = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
let hadLock = false; document.addEventListener('pointerlockchange', () => { if (locked()) { hadLock = true; if (state !== 'play' || paused) { hadLock = false; document.exitPointerLock(); } } else if (hadLock) { hadLock = false; if (state === 'play' && !paused) pause(); } });
addEventListener('pointerdown', () => { void audio.init().then(() => { if (state === 'title' && !theme) music(Math.min(4, save.contract?.night ?? 1)); if (state === 'play' && game && !game.voices.length) game.echoes.forEach((e, i) => { game!.voices[i] = audio.voice(e.wear); }); }); }, { capture: true });
addEventListener('keydown', () => { if (!audio.ctx) void audio.init().then(() => { if (state === 'title' && !theme) music(Math.min(4, save.contract?.night ?? 1)); }); }, { capture: true });
function axes() { const k = (...c: string[]) => (c.some((q) => keys.has(q)) ? 1 : 0); input.f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); input.s = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); input.run = !!k('ShiftLeft', 'ShiftRight'); }

function resize() { const h = innerHeight; const k = h < 560 || innerWidth < 900 ? 1 : h < 1250 ? 2 : h < 1800 ? 3 : 4; document.documentElement.style.setProperty('--k', String(k)); gfx.resize(game?.cam ?? cine?.cam ?? new THREE.PerspectiveCamera()); if (cine) { cine.cam.aspect = gfx.w / gfx.h; cine.cam.updateProjectionMatrix(); } }
addEventListener('resize', resize);

// ------------------------------------------------------------------ boucle
let last = performance.now(); const perf = { frame: 0, ms: 0 };
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; const t0 = performance.now();
  if (game) { if (game.cam.aspect !== gfx.w / gfx.h) { game.cam.aspect = gfx.w / gfx.h; game.cam.updateProjectionMatrix(); } if (!paused && (state === 'play' || state === 'wait' || state === 'fail' || state === 'end')) { axes(); dbg.pre?.(game, input, dt); game.update(dt, input, state === 'play' ? speed : 1); if (state === 'play' && game) hudFrame(dt); } if (game) gfx.render(game.scene, game.cam); }
  else if (cine) { if (cine.cam.aspect !== gfx.w / gfx.h) { cine.cam.aspect = gfx.w / gfx.h; cine.cam.updateProjectionMatrix(); } cine.update(dt * (state === 'cine' ? speed : 1)); cineFrame(); if (cine) gfx.render(cine.scene, cine.cam); }
  perf.frame++; perf.ms += performance.now() - t0;
}
// accès réservé aux essais automatiques : dist/index.html#essai
const dbg: { pre?: (g: Night3D, i: Input, dt: number) => void } = {};
if (location.hash === '#essai') Object.assign(window as any, { __dv: { get game() { return game; }, get cine() { return cine; }, get state() { return state; }, get paused() { return paused; }, set speed(v: number) { speed = v; }, get speed() { return speed; }, save, input, dbg, gfx, perf, start, order, title, playCine, audio, lib: { ...MAP, Run, NIGHTS } } });

(async () => {
  ui.innerHTML = '<div class="load">Relève de nuit...</div>'; resize();
  await Promise.all([document.fonts.load('20px PIXA'), document.fonts.load('20px PIXA-Bold')]); await loadAll(() => {}); paintAll(); void TEX; apply(); resize(); title(); requestAnimationFrame(frame);
})();
