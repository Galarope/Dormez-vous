// Plan de l'établissement : pièces, portes, meubles, postes. Tout est en mètres, 1 case = 1 m.
export const W = 58;
export const H = 43;

export interface Room {
  id: string;
  name: string;
  short: string;
  x0: number; z0: number; x1: number; z1: number; // cases incluses
  h: number; // hauteur sous plafond
  floor: string; wains: string; wall: string; ceil: string;
  wainsTint?: number; wallTint?: number; floorTint?: number; ceilTint?: number;
  step: 'stone' | 'wood' | 'water';
  amb: 'pool' | 'hall' | 'small' | 'steam' | 'boiler' | 'garden';
  steam?: number;
  service?: boolean;
}

export const ROOMS: Room[] = [
  { id: 't', name: 'Buvette de la source', short: 'BUVETTE', x0: 1, z0: 1, x1: 13, z1: 12, h: 4, floor: 'Tiles078', wains: 'Tiles032', wall: 'PaintedPlaster015', ceil: 'hosp_ceil', wainsTint: 0xb0d8c0, wallTint: 0xd8d0a8, step: 'stone', amb: 'hall' },
  { id: 'b', name: 'Grand bassin', short: 'GRAND BASSIN', x0: 15, z0: 1, x1: 38, z1: 12, h: 6.4, floor: 'Tiles040', wains: 'Tiles032', wall: 'Tiles036', ceil: 'Plaster001', floorTint: 0xa8c0b4, wallTint: 0xb8d0c0, ceilTint: 0x8fa89a, step: 'stone', amb: 'pool' },
  { id: 'c', name: 'Cabines de bain', short: 'CABINES', x0: 40, z0: 1, x1: 56, z1: 12, h: 3.2, floor: 'Tiles036', wains: 'hosp_wains', wall: 'hosp_plaster', ceil: 'hosp_ceil', floorTint: 0x9fb0a4, step: 'stone', amb: 'small' },
  { id: 'g', name: 'Galerie des curistes', short: 'GALERIE', x0: 1, z0: 14, x1: 56, z1: 16, h: 3.6, floor: 'hosp_floor', wains: 'hosp_wains', wall: 'hosp_plaster', ceil: 'hosp_ceil', step: 'stone', amb: 'hall' },
  { id: 'h', name: "Hall d'entrée", short: 'HALL', x0: 1, z0: 18, x1: 13, z1: 28, h: 4.6, floor: 'Tiles074', wains: 'Wood060', wall: 'hosp_plaster', ceil: 'Plaster001', wainsTint: 0xb0907c, floorTint: 0xd8d8c0, ceilTint: 0xa8a890, step: 'stone', amb: 'hall' },
  { id: 'l', name: 'Loge du veilleur', short: 'LOGE', x0: 15, z0: 18, x1: 20, z1: 22, h: 2.8, floor: 'WoodFloor040', wains: 'Wood060', wall: 'PaintedPlaster015', ceil: 'Plaster004', wallTint: 0xc8bc90, step: 'wood', amb: 'small' },
  { id: 'd', name: 'Direction', short: 'DIRECTION', x0: 15, z0: 24, x1: 20, z1: 28, h: 3, floor: 'WoodFloor051', wains: 'Wood067', wall: 'Fabric023', ceil: 'Plaster001', wallTint: 0x9aa8a0, step: 'wood', amb: 'small' },
  { id: 'm', name: 'Salon de musique', short: 'SALON DE MUSIQUE', x0: 22, z0: 18, x1: 34, z1: 28, h: 4.4, floor: 'WoodFloor051', wains: 'Wood067', wall: 'Fabric026', ceil: 'Plaster001', wallTint: 0xc89080, ceilTint: 0xb0a090, step: 'wood', amb: 'hall' },
  { id: 'j', name: "Jardin d'hiver", short: "JARDIN D'HIVER", x0: 36, z0: 18, x1: 47, z1: 28, h: 5.6, floor: 'Tiles040', wains: 'Bricks003', wall: 'glasswall', ceil: 'glassroof', floorTint: 0x90a090, step: 'stone', amb: 'garden' },
  { id: 'v', name: 'Hammam', short: 'HAMMAM', x0: 49, z0: 18, x1: 56, z1: 28, h: 3.4, floor: 'Tiles052', wains: 'Tiles032', wall: 'Tiles036', ceil: 'Plaster004', wainsTint: 0x80c0d0, wallTint: 0x90b8c0, step: 'water', amb: 'steam', steam: 1, service: true },
  { id: 'x', name: 'Couloir de service', short: 'COULOIR DE SERVICE', x0: 1, z0: 30, x1: 56, z1: 31, h: 2.6, floor: 'Concrete030', wains: 'Concrete032', wall: 'Bricks003', ceil: 'Concrete030', wallTint: 0xb8a898, step: 'stone', amb: 'small', service: true },
  { id: 'i', name: 'Infirmerie', short: 'INFIRMERIE', x0: 1, z0: 33, x1: 13, z1: 41, h: 3.2, floor: 'hosp_floor', wains: 'hosp_wains', wall: 'PaintedPlaster015', ceil: 'hosp_ceil', wallTint: 0xc8d0b8, step: 'stone', amb: 'small', service: true },
  { id: 's', name: 'Salle des soins', short: 'SALLE DES SOINS', x0: 15, z0: 33, x1: 31, z1: 41, h: 3.4, floor: 'Tiles036', wains: 'Tiles036', wall: 'PaintedPlaster006', ceil: 'hosp_ceil', floorTint: 0x90a8a8, wainsTint: 0xb0d0c8, wallTint: 0xb0b8a8, step: 'stone', amb: 'pool', steam: 0.25, service: true },
  { id: 'r', name: 'Lingerie', short: 'LINGERIE', x0: 33, z0: 33, x1: 42, z1: 41, h: 3, floor: 'WoodFloor040', wains: 'Plaster004', wall: 'Plaster001', ceil: 'Plaster004', wallTint: 0xc0b8a0, step: 'wood', amb: 'small', service: true },
  { id: 'k', name: 'Chaufferie', short: 'CHAUFFERIE', x0: 44, z0: 33, x1: 56, z1: 41, h: 4, floor: 'Concrete032', wains: 'Bricks085', wall: 'Bricks085', ceil: 'Concrete030', wallTint: 0x907868, wainsTint: 0x786050, step: 'stone', amb: 'boiler', service: true },
];
export const roomById = (id: string) => ROOMS.find((r) => r.id === id)!;

export interface Door {
  x: number; z: number; // première case
  n: number; // nombre de cases (le long du mur)
  axis: 'x' | 'z'; // axe de passage
  kind: 'swing' | 'arch' | 'cloth';
  service?: boolean; // exige la clef de service
  id: number;
}
const D = (x: number, z: number, n: number, axis: 'x' | 'z', kind: Door['kind'], service = false): Door => ({ x, z, n, axis, kind, service, id: 0 });
export const DOORS: Door[] = [
  D(6, 13, 3, 'z', 'arch'), // buvette - galerie
  D(14, 6, 2, 'x', 'swing'), // buvette - bassin
  D(19, 13, 2, 'z', 'swing'), // bassin - galerie
  D(33, 13, 2, 'z', 'swing'),
  D(39, 2, 1, 'x', 'swing'), // bassin - cabines
  D(39, 11, 1, 'x', 'swing'),
  D(42, 13, 1, 'z', 'swing'), // cabines - galerie
  D(54, 13, 1, 'z', 'swing'),
  D(5, 17, 4, 'z', 'arch'), // hall - galerie
  D(14, 20, 1, 'x', 'swing'), // hall - loge
  D(14, 26, 1, 'x', 'swing'), // hall - direction
  D(21, 26, 1, 'x', 'swing'), // direction - salon
  D(27, 17, 2, 'z', 'swing'), // salon - galerie
  D(35, 23, 1, 'x', 'swing'), // salon - jardin
  D(41, 17, 2, 'z', 'arch'), // jardin - galerie
  D(52, 17, 2, 'z', 'swing', true), // hammam - galerie
  D(48, 25, 1, 'x', 'swing', true), // hammam - jardin
  D(3, 29, 2, 'z', 'swing', true), // hall - service
  D(30, 29, 1, 'z', 'swing', true), // salon - service
  D(41, 29, 1, 'z', 'swing', true), // jardin - service
  D(54, 29, 1, 'z', 'swing', true), // hammam - service
  D(7, 32, 1, 'z', 'swing', true), // infirmerie
  D(18, 32, 1, 'z', 'swing', true), // soins
  D(28, 32, 1, 'z', 'swing', true),
  D(37, 32, 1, 'z', 'swing', true), // lingerie
  D(49, 32, 2, 'z', 'swing', true), // chaufferie
  D(14, 37, 1, 'x', 'cloth', true), // infirmerie - soins
  D(32, 39, 1, 'x', 'swing', true), // soins - lingerie
  D(43, 36, 1, 'x', 'swing', true), // lingerie - chaufferie
].map((d, i) => ({ ...d, id: i }));

// Vitres (murs où la lumière passe). clear : on voit à travers ; frost : verre dépoli.
export interface Glass { x: number; z: number; n: number; axis: 'x' | 'z'; clear: boolean }
export const GLASS: Glass[] = [
  { x: 16, z: 17, n: 3, axis: 'z', clear: true }, // loge - galerie
  { x: 49, z: 17, n: 3, axis: 'z', clear: false }, // hammam - galerie
  { x: 54, z: 17, n: 3, axis: 'z', clear: false },
  { x: 37, z: 17, n: 3, axis: 'z', clear: true }, // jardin - galerie
  { x: 44, z: 17, n: 3, axis: 'z', clear: true },
];

// 0 mur, 1 sol, 2 porte, 3 vitre claire, 4 verre dépoli, 5 eau
export const grid = new Uint8Array(W * H);
export const roomGrid = new Int8Array(W * H).fill(-1);
export const doorGrid = new Int8Array(W * H).fill(-1);
export const ix = (x: number, z: number) => z * W + x;

export const POOL = { x0: 19, z0: 5, x1: 34, z1: 8 }; // cases d'eau incluses

ROOMS.forEach((r, i) => {
  for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) { grid[ix(x, z)] = 1; roomGrid[ix(x, z)] = i; }
});
for (let z = POOL.z0; z <= POOL.z1; z++) for (let x = POOL.x0; x <= POOL.x1; x++) grid[ix(x, z)] = 5;
DOORS.forEach((d) => {
  for (let k = 0; k < d.n; k++) {
    const x = d.axis === 'z' ? d.x + k : d.x, z = d.axis === 'z' ? d.z : d.z + k;
    grid[ix(x, z)] = 2; doorGrid[ix(x, z)] = d.id;
  }
});
GLASS.forEach((g) => {
  for (let k = 0; k < g.n; k++) {
    const x = g.axis === 'z' ? g.x + k : g.x, z = g.axis === 'z' ? g.z : g.z + k;
    grid[ix(x, z)] = g.clear ? 3 : 4;
  }
});

export const roomAt = (x: number, z: number): Room | null => {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (cx < 0 || cz < 0 || cx >= W || cz >= H) return null;
  const i = roomGrid[ix(cx, cz)];
  return i < 0 ? null : ROOMS[i];
};
export const DOOR_H = 2.35;

// ---------------------------------------------------------------- meubles
export interface Prop {
  t: string; x: number; z: number; r?: number; // r en quarts de tour (0..3) ou angle libre pour les objets sans collision
  s?: number; y?: number; v?: number; w?: number; d?: number; h?: number; tint?: number;
}
const p = (t: string, x: number, z: number, r = 0, o: Partial<Prop> = {}): Prop => ({ t, x, z, r, ...o });

export const PROPS: Prop[] = [];
const add = (...a: Prop[]) => PROPS.push(...a);

// Demi-dimensions au sol + hauteur (pour la collision et la vue)
export const SIZE: Record<string, [number, number, number]> = {
  armchair: [0.45, 0.42, 1.05], bathtub: [0.4, 0.85, 0.62], bed: [0.5, 1.03, 0.9], bookcase: [0.47, 0.18, 1.8], bucket: [0.2, 0.2, 0.4],
  chair: [0.23, 0.23, 0.9], crate: [0.33, 0.33, 0.6], dresser: [0.53, 0.28, 0.89], floor_lamp: [0.12, 0.12, 0.5], nightstand: [0.25, 0.22, 0.6],
  radiator: [0.4, 0.06, 0.68], standing_mirror: [0.3, 0.2, 1.75], table: [0.6, 0.35, 0.78], wardrobe: [0.48, 0.3, 1.96],
  Bed_Hospital_01: [0.5, 1.05, 1], Folding_Screen_01: [0.88, 0.14, 1.81], IV_Stand_01: [0.18, 0.18, 0.4], Nightstand_01: [0.25, 0.22, 0.76],
  Oxygen_Tank_01: [0.19, 0.18, 1.1], Wheelchair_01: [0.34, 0.45, 0.96],
  pillar: [0.38, 0.38, 9], fountain: [1.15, 1.15, 0.95], fountaincol: [0.4, 0.4, 2.6], counter: [0.35, 2.5, 1.12], bar: [0.4, 2.8, 1.12],
  piano: [0.75, 0.65, 1.15], gramophone: [0.32, 0.32, 1.35], bench: [0.9, 0.22, 0.48], planter: [1.5, 1, 2.1], statue: [0.5, 0.5, 2.3],
  slab: [1.1, 1.6, 0.55], tilebench: [0.35, 1.6, 0.5], boiler: [1.3, 1.3, 3.2], tank: [0.7, 0.7, 2.4], coal: [1, 0.7, 0.7],
  shelf: [0.9, 0.25, 2.1], partV: [0.05, 0.75, 2.05], partH: [0.75, 0.05, 2.05], partL: [0.05, 1.5, 2.05], shower: [0.05, 0.9, 2.05],
  sheet: [1.5, 0.05, 2.1], desk: [0.8, 0.4, 0.8], console: [0.5, 0.2, 0.85],
};
export const SOFT = new Set(['sheet']); // bloque la vue, se traverse

// Buvette : la fontaine au centre, le comptoir, des guéridons
add(p('fountain', 7.5, 6.5), p('fountaincol', 7.5, 6.5), p('bar', 1.9, 5));
add(p('pillar', 4.5, 10.5), p('pillar', 10.5, 10.5), p('pillar', 4.5, 2.5), p('pillar', 10.5, 2.5));
add(p('table', 11.6, 5.4, 1), p('chair', 11.6, 4.2, 2), p('chair', 11.6, 6.7, 0), p('table', 11.8, 9.6, 1), p('chair', 11.7, 8.4, 2));
add(p('radiator', 3, 12.88, 2), p('radiator', 12, 12.88, 2), p('standing_mirror', 1.5, 9.4, 1));
// Grand bassin : colonnes autour de l'eau, bancs contre les murs
for (const x of [18.4, 22.5, 26.5, 30.5, 34.6 + 1]) add(p('pillar', x, 4.2), p('pillar', x, 9.8));
add(p('bench', 24.5, 1.35), p('bench', 32, 1.35), p('bench', 24.5, 12.6, 2), p('bench', 29, 12.6, 2), p('wheel', 0, 0));
PROPS.pop();
add(p('Folding_Screen_01', 16.4, 3.4, 1), p('Folding_Screen_01', 37.4, 6.6, 1), p('Wheelchair_01', 16.2, 11.4, 1), p('bucket', 37.6, 9.3));
// Cabines : deux îlots dos à dos
for (const z0 of [4.5, 8.9]) {
  add(p('partSpine', 48, z0, 0, { w: 5.25, h: 2.05 }));
  for (let k = 0; k <= 7; k++) add(p('partL', 42.75 + k * 1.5, z0));
}
add(p('bench', 56.6, 9.5, 1), p('bench', 56.6, 3, 1), p('radiator', 47, 0.99 + 0.08), p('bucket', 44.1, 4.9), p('chair', 49.4, 3.9, 2), p('chair', 46.4, 9.3, 0), p('bucket', 52.6, 8.5), p('standing_mirror', 50.9, 5.2, 2));
// Galerie : bancs, radiateurs, plantes ; de quoi s'abriter
add(p('bench', 11.8, 14.32), p('bench', 24.6, 14.32), p('radiator', 23, 16.88, 2), p('radiator', 32, 16.88, 2), p('bench', 46.6, 14.32), p('radiator', 49.5, 14.1));
add(p('pillar', 13.5, 16.5), p('pillar', 22.4, 16.5), p('pillar', 31, 14.5), p('pillar', 38.6, 14.5), p('pillar', 48.4, 16.5), p('palm', 1.7, 16.3), p('palm', 36.3, 16.3), p('palm', 25.7, 16.4), p('wardrobe', 16.4, 14.35));
// Hall : le comptoir d'accueil, deux colonnes, des banquettes
add(p('counter', 10.4, 22.6), p('pillar', 4.5, 20.5), p('pillar', 4.5, 26.2), p('pillar', 9.5, 20), p('pillar', 9.4, 26.6), p('bench', 6.9, 28.55, 2), p('bench', 1.35, 19.6, 1), p('palm', 12.5, 18.6), p('palm', 12.4, 28.3), p('dresser', 13.6, 23.4, 3), p('radiator', 10.5, 28.88, 2));
// Loge : bureau, lit de camp, armoire
add(p('desk', 19.1, 18.6), p('chair', 19.1, 19.4, 2), p('bed', 20.3, 21.4), p('wardrobe', 15.7, 22.55, 2), p('radio', 19.65, 18.55, 0, { y: 0.8 }), p('crate', 17.6, 22.5));
// Direction : bureau, bibliothèques
add(p('desk', 18, 25.8), p('armchair', 18, 24.75, 0), p('bookcase', 15.7, 28.7, 2), p('bookcase', 16.75, 28.7, 2), p('bookcase', 19.7, 28.7, 2), p('chair', 17.3, 26.8, 2), p('floor_lamp', 20.4, 24.5), p('dresser', 15.6, 24.4, 0));
// Salon : piano, gramophone, rangées de chaises tournées vers la scène
add(p('piano', 24, 19.6, 0), p('gramophone', 33.3, 19.2, 0), p('floor_lamp', 22.6, 18.6), p('floor_lamp', 34.4, 24.8), p('armchair', 23, 27.8, 2), p('armchair', 33.8, 27.9, 2), p('Folding_Screen_01', 30.6, 25.6, 1), p('Folding_Screen_01', 25.2, 26.6, 0), p('bookcase', 28.2, 28.72, 2), p('pillar', 25.6, 22.7), p('pillar', 31.4, 22.7));
for (const z of [22, 23.3, 24.6]) for (const x of [27.4, 28.5, 29.6]) add(p('chair', x, z, 0));
// Jardin d'hiver : quatre massifs, une statue
add(p('planter', 39, 20.8), p('planter', 45, 20.8), p('planter', 39, 26.2), p('planter', 45, 26.2), p('statue', 42, 23.5), p('bench', 36.5, 23.4, 1), p('bench', 47.6, 22.4, 1));
// Hammam : dalle chaude, banquettes
add(p('slab', 52.5, 23.4), p('tilebench', 56.6, 21.5), p('tilebench', 49.4, 21.5), p('tilebench', 56.6, 26), p('pillar', 50.8, 26.6), p('pillar', 54.4, 20.2), p('bucket', 50.2, 23.6), p('bucket', 49.5, 27.4));
// Couloir de service
add(p('crate', 11.5, 30.4), p('crate', 11.6, 31.1, 1), p('Oxygen_Tank_01', 16.3, 30.25), p('Wheelchair_01', 24, 31.4, 3), p('crate', 33.4, 31.6), p('shelf', 46, 30.28), p('bucket', 36.2, 30.35), p('Bed_Hospital_01', 21.4, 30.55, 1), p('wardrobe', 52, 31.62, 2));
// Infirmerie : lits et paravents
for (const [x, z] of [[2.6, 34.6], [5, 34.6], [9.4, 34.6], [11.8, 34.6]]) add(p('Bed_Hospital_01', x, z, 0));
for (const [x, z] of [[4, 40.3], [6.6, 40.3], [9.4, 40.3], [11.9, 40.3]]) add(p('Bed_Hospital_01', x, z, 2));
add(p('Folding_Screen_01', 3.8, 35, 1), p('Folding_Screen_01', 10.6, 35, 1), p('Folding_Screen_01', 5.3, 39.6, 1), p('Folding_Screen_01', 10.6, 39.6, 1), p('IV_Stand_01', 6, 33.9), p('IV_Stand_01', 8, 40.8), p('Nightstand_01', 1.4, 33.6), p('Nightstand_01', 12.9, 33.5), p('Nightstand_01', 2.9, 41.5, 2), p('Wheelchair_01', 7.4, 37.4, 1), p('Pill_Bottles_01', 1.4, 33.6, 0, { y: 0.76 }));
// Soins : baignoires séparées par des cloisons, douches au fond
for (const x of [16.6, 20.4, 22.8, 25.2]) add(p('bathtub', x, 34.3, 0));
for (const x of [19.2, 21.6, 24, 26.4]) add(p('shower', x, 34.1));
for (const x of [17, 20, 23, 26, 29]) add(p('shower', x, 40.9));
for (const x of [21.5, 27.5]) add(p('bathtub', x, 40.8, 0));
add(p('Folding_Screen_01', 22.5, 37.5, 0), p('Folding_Screen_01', 27.3, 37.5, 0), p('table', 18.6, 37.4, 0), p('Clipboard_01', 18.4, 37.4, 0, { y: 0.79 }), p('Oxygen_Tank_01', 30.6, 33.5), p('IV_Stand_01', 24.1, 36.2), p('bucket', 30.3, 40.6));
// Lingerie : draps tendus, étagères
add(p('sheet', 35.2, 35.6), p('sheet', 39.8, 35), p('sheet', 37.4, 37), p('sheet', 34.9, 38.6), p('sheet', 40.2, 38.4), p('sheet', 37.6, 40), p('shelf', 34.2, 33.3), p('shelf', 41.9, 40.6, 1), p('crate', 42.4, 33.5), p('crate', 41.7, 33.5, 1), p('table', 35, 41.4), p('bucket', 36.3, 41.5));
// Chaufferie : la chaudière, le ballon, le charbon
add(p('boiler', 48.2, 37.6), p('tank', 53.6, 35), p('coal', 45.3, 40.9), p('pillar', 52.4, 38.6), p('crate', 55.3, 41.4), p('crate', 55.6, 40.7, 1), p('crate', 55.4, 41.3, 0, { y: 0.6 }), p('shelf', 53, 41.5, 2), p('bucket', 46.6, 40.8), p('chair', 46.2, 35, 1));

export interface Box { x0: number; z0: number; x1: number; z1: number; h: number; soft: boolean; t: string; y0: number }
export const BOXES: Box[] = [];
for (const q of PROPS) {
  if (q.t === 'partSpine') { BOXES.push({ x0: q.x - q.w!, x1: q.x + q.w!, z0: q.z - 0.05, z1: q.z + 0.05, h: q.h!, soft: false, t: q.t, y0: 0 }); continue; }
  if (q.y) continue;
  const s = SIZE[q.t]; if (!s) continue;
  const odd = (q.r ?? 0) % 2 === 1; const hx = odd ? s[1] : s[0], hz = odd ? s[0] : s[1];
  BOXES.push({ x0: q.x - hx, x1: q.x + hx, z0: q.z - hz, z1: q.z + hz, h: s[2], soft: SOFT.has(q.t), t: q.t, y0: 0 });
}

// ---------------------------------------------------------------- postes de pointage et interactions
export interface Post { n: number; name: string; x: number; z: number; nx: number; nz: number; room: string }
const P = (n: number, name: string, room: string, x: number, z: number, nx: number, nz: number): Post => ({ n, name, room, x, z, nx, nz });
export const POSTS: Post[] = [
  P(1, 'Buvette', 't', 7.5, 1, 0, 1),
  P(2, 'Grand bassin', 'b', 28.4, 1, 0, 1),
  P(3, 'Cabines', 'c', 57, 6.6, -1, 0),
  P(4, 'Galerie est', 'g', 57, 15.4, -1, 0),
  P(5, "Jardin d'hiver", 'j', 42.6, 29, 0, -1),
  P(6, 'Salon de musique', 'm', 35, 21, -1, 0),
  P(7, 'Hall', 'h', 1, 27.6, 1, 0),
  P(8, 'Hammam', 'v', 57, 24, -1, 0),
  P(9, 'Salle des soins', 's', 24.6, 42, 0, -1),
  P(10, 'Infirmerie', 'i', 1, 37.5, 1, 0),
  P(11, 'Lingerie', 'r', 38.7, 33, 0, 1),
  P(12, 'Chaufferie', 'k', 57, 38, -1, 0),
];
export const postByN = (n: number) => POSTS.find((q) => q.n === n)!;

export interface Spot { x: number; z: number; y: number; r: number }
export const SPOTS: Record<string, Spot> = {
  registre: { x: 18.7, z: 18.7, y: 0.85, r: 1.35 },
  telLoge: { x: 19.35, z: 18.85, y: 0.85, r: 1.35 },
  telDir: { x: 18.4, z: 25.9, y: 0.85, r: 1.4 },
  disjoncteur: { x: 44.2, z: 38.2, y: 1.5, r: 1.35 },
  gramophone: { x: 33.3, z: 19.2, y: 1, r: 1.4 },
  purge: { x: 50, z: 37.4, y: 1.3, r: 1.5 },
};
// Où se tenir, dans le hammam, derrière le verre dépoli
export const VITRE = { x: 50.5, z: 18.7, r: 0.75 };

// ---------------------------------------------------------------- géométrie de jeu
export const isDoorLocked = (d: Door, hasKey: boolean) => !!d.service && !hasKey;

/** Pousse un disque hors des murs et des meubles. Modifie p en place. */
export function collide(pos: { x: number; z: number }, r: number, hasKey: boolean) {
  for (let it = 0; it < 3; it++) {
    const cx = Math.floor(pos.x), cz = Math.floor(pos.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
      let solid = true;
      if (x >= 0 && z >= 0 && x < W && z < H) {
        const g = grid[ix(x, z)];
        if (g === 1) solid = false;
        else if (g === 2) solid = isDoorLocked(DOORS[doorGrid[ix(x, z)]], hasKey);
      }
      if (!solid) continue;
      push(pos, r, x, z, x + 1, z + 1);
    }
    for (const b of BOXES) {
      if (b.soft || pos.x < b.x0 - r || pos.x > b.x1 + r || pos.z < b.z0 - r || pos.z > b.z1 + r) continue;
      push(pos, r, b.x0, b.z0, b.x1, b.z1);
    }
  }
}
function push(pos: { x: number; z: number }, r: number, x0: number, z0: number, x1: number, z1: number) {
  const nx = Math.max(x0, Math.min(pos.x, x1)), nz = Math.max(z0, Math.min(pos.z, z1));
  const dx = pos.x - nx, dz = pos.z - nz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; return; }
  const l = pos.x - x0, ri = x1 - pos.x, t = pos.z - z0, b = z1 - pos.z, m = Math.min(l, ri, t, b);
  if (m === l) pos.x = x0 - r; else if (m === ri) pos.x = x1 + r; else if (m === t) pos.z = z0 - r; else pos.z = z1 + r;
}

/** Vrai si rien n'arrête le regard entre a et b. hBlock : hauteur à partir de laquelle un meuble cache la cible. */
export function sight(ax: number, az: number, bx: number, bz: number, hBlock: number, doorOpen: Float32Array | null): boolean {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-4) return true;
  // parcours de grille
  let cx = Math.floor(ax), cz = Math.floor(az);
  const ex = Math.floor(bx), ez = Math.floor(bz);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tx = dx !== 0 ? ((dx > 0 ? cx + 1 - ax : ax - cx) * tdx) : Infinity;
  let tz = dz !== 0 ? ((dz > 0 ? cz + 1 - az : az - cz) * tdz) : Infinity;
  for (let i = 0; i < 140; i++) {
    if (cx < 0 || cz < 0 || cx >= W || cz >= H) return false;
    const g = grid[ix(cx, cz)];
    if (g === 0 || g === 4) return false;
    if (g === 2) { const d = DOORS[doorGrid[ix(cx, cz)]]; if (d.kind !== 'arch' && (!doorOpen || doorOpen[d.id] < 0.45)) { if (!(cx === ex && cz === ez) && !(i === 0)) return false; } }
    if (cx === ex && cz === ez) break;
    if (tx < tz) { tx += tdx; cx += sx; } else { tz += tdz; cz += sz; }
  }
  for (const b of BOXES) {
    if (b.h < hBlock) continue;
    let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-9) { if (ax < b.x0 || ax > b.x1) continue; } else { let a = (b.x0 - ax) / dx, c = (b.x1 - ax) / dx; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-9) { if (az < b.z0 || az > b.z1) continue; } else { let a = (b.z0 - az) / dz, c = (b.z1 - az) / dz; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    return false;
  }
  return true;
}
