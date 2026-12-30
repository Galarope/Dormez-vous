// Le contrat : six services dans la même nuit. Textes, ordres et moments fixes.
export type Task =
  | { k: 'post'; n: number }
  | { k: 'act'; id: 'tel' | 'disj' | 'gramo' | 'vitre' | 'purge'; label: string; by: number; from?: number };

export interface Night {
  n: number; title: string; day: string; start: { x: number; z: number; yaw: number }; where: string;
  tasks: Task[]; due: number; letter: string[]; note: string; leaf: { x: number; z: number; y: number; text: string[] };
  tint: [number, number, number]; sat: number; fog: number; fogC: number; amb: number;
}

// Moments fixes de l'unique nuit (secondes depuis 22 h 00 ; 1 seconde = 1 minute)
export const T_TEL = 45, TEL_LEN = 24, T_CUT = 80, CUT_LEN = 32, T_GRAMO = 120, GRAMO_LEN = 42, T_PURGE = 160, PURGE_LEN = 45, T_OFF = 225;
export const T_VITRE0 = 60, T_VITRE1 = 125;

const post = (...n: number[]): Task[] => n.map((k) => ({ k: 'post', n: k }));

export const NIGHTS: Night[] = [
  {
    n: 1, day: 'Lundi', title: 'Prise de service', where: "Vous entrez par la grande porte.",
    start: { x: 2.2, z: 23.5, yaw: -Math.PI / 2 }, due: 300,
    tasks: post(1, 2, 3, 5, 6),
    letter: [
      "Monsieur Jacques,",
      "Nous avons le plaisir de confirmer votre engagement comme veilleur de nuit, pour six services.",
      "Par mesure d'économie, l'Établissement ne dispose que d'une seule nuit. Elle est réutilisée à chaque service. Vous voudrez bien la laisser dans l'état où vous l'avez trouvée.",
      "Ce soir, pointez les postes demandés avec votre mouchard, dans l'ordre qui vous convient, puis signez le registre de la loge.",
    ],
    note: "Prenez vos habitudes. Vous allez y tenir.",
    leaf: { x: 32, z: 1.4, y: 0.49, text: ["Frère Jacques,", "", "J'ai trouvé mon écriture dans le carnet du veilleur. La page est vieille. Je suis arrivé ce soir.", "Tu regardes trop derrière toi. Demain tu le regretteras."] },
    tint: [0.86, 1.02, 0.94], sat: 1, fog: 0.034, fogC: 0x07100e, amb: 1,
  },
  {
    n: 2, day: 'Mardi', title: 'Le veilleur de la veille', where: "Vous vous réveillez sur un banc du jardin d'hiver.",
    start: { x: 37.3, z: 23.4, yaw: -Math.PI / 2 }, due: 270,
    tasks: post(2, 4, 6, 7, 1),
    letter: [
      "Monsieur Jacques,",
      "C'est la même nuit qu'hier. Le veilleur d'hier s'y trouve encore. Il fait sa ronde : exactement celle que vous avez faite.",
      "Il ne doit pas vous voir. S'il vous voyait, il n'aurait pas fait hier ce qu'il a fait, et vous ne seriez pas là pour nous lire.",
      "Son trajet figure sur votre plan. Vous le connaissez mieux que nous.",
    ],
    note: "Il fredonne en marchant. S'il se tait, c'est qu'il a cru voir quelque chose.",
    leaf: { x: 11.6, z: 5.4, y: 0.8, text: ["Frère Jacques,", "", "Hier, je me suis arrêté au milieu de la galerie. J'avais senti quelqu'un dans mon dos.", "C'était moi. J'étais derrière la colonne et je retenais mon souffle."] },
    tint: [0.86, 0.98, 1.06], sat: 0.95, fog: 0.038, fogC: 0x070d12, amb: 0.95,
  },
  {
    n: 3, day: 'Mercredi', title: 'La clef de service', where: "Vous vous réveillez dans un lit de l'infirmerie.",
    start: { x: 7.2, z: 38.6, yaw: 0 }, due: 280,
    tasks: post(10, 9, 12, 8, 6, 2),
    letter: [
      "Monsieur Jacques,",
      "Vous trouverez à votre trousseau la clef de l'aile de service. Les veilleurs de lundi et de mardi ne l'ont pas : ils ne vous y suivront pas.",
      "Vous, demain, si.",
      "Une plainte nous est parvenue : on aurait vu une silhouette derrière la vitre du hammam. Le hammam est fermé la nuit. Merci d'y passer.",
    ],
    note: "Une vapeur épaisse vaut une porte fermée.",
    leaf: { x: 18.6, z: 37.4, y: 0.82, text: ["Dormez-vous ?", "", "Nous sommes trois maintenant. Je les entends marcher quand je m'arrête.", "Je sais toujours où ils vont. Ce que je ne sais plus, c'est lequel je suis."] },
    tint: [1.02, 0.98, 0.84], sat: 0.85, fog: 0.042, fogC: 0x0e0c07, amb: 0.85,
  },
  {
    n: 4, day: 'Jeudi', title: 'Entretien', where: 'Vous vous réveillez assis dans une cabine.',
    start: { x: 46.5, z: 5.3, yaw: Math.PI }, due: 285,
    tasks: [
      { k: 'act', id: 'disj', label: 'Chaufferie : abaisser le disjoncteur', by: T_CUT },
      { k: 'act', id: 'gramo', label: 'Salon : remonter le gramophone', by: T_GRAMO },
      ...post(11, 5, 3, 7),
    ],
    letter: [
      "Monsieur Jacques,",
      "Vous nous avez signalé, lundi, une coupure de courant à 23 h 20 et de la musique au salon à minuit. Nous avons cherché le responsable.",
      "Merci de faire en sorte que cela ait bien eu lieu. Le disjoncteur doit être abaissé avant 23 h 20 ; le gramophone, remonté avant minuit.",
      "Un manquement serait très fâcheux pour lundi.",
    ],
    note: "Ce qui vous a fait peur est désormais de votre ressort.",
    leaf: { x: 41.7, z: 33.5, y: 0.62, text: ["Dormez-vous ?", "", "J'ai coupé le courant et je l'ai entendu s'arrêter, là-haut, dans le noir. Il a eu peur.", "J'ai eu envie de lui parler. Le règlement l'interdit, donc c'est la chose à faire."] },
    tint: [1.06, 0.9, 0.82], sat: 0.78, fog: 0.046, fogC: 0x100907, amb: 0.75,
  },
  {
    n: 5, day: 'Vendredi', title: 'Présence', where: 'Vous vous réveillez dans un fauteuil du salon.',
    start: { x: 24.2, z: 27.6, yaw: 0.6 }, due: 290,
    tasks: [
      { k: 'act', id: 'tel', label: 'Direction : téléphoner à la loge', by: T_TEL },
      { k: 'act', id: 'vitre', label: 'Hammam : se tenir derrière la vitre', by: T_VITRE1, from: T_VITRE0 },
      { k: 'act', id: 'purge', label: 'Chaufferie : ouvrir la purge', by: T_PURGE },
      ...post(9, 4, 1),
    ],
    letter: [
      "Monsieur Jacques,",
      "Lundi, le téléphone a sonné à la loge à 22 h 45. Lundi, une silhouette se tenait derrière la vitre du hammam. Mercredi, la vapeur a envahi la galerie.",
      "Personne d'autre que vous n'a la clef.",
      "Nous comptons sur votre présence.",
    ],
    note: "Tenez-vous contre le verre dépoli, à l'ouest de la porte, entre 23 h 00 et 00 h 05.",
    leaf: { x: 49.5, z: 22.7, y: 0.53, text: ["Sonnez les matines.", "", "À cinq, nous formons presque une ronde. Je crois que c'est ce qu'ils attendent : que le cercle se ferme.", "Une nuit pleine n'a plus besoin de matin."] },
    tint: [0.98, 0.84, 0.98], sat: 0.65, fog: 0.05, fogC: 0x0c0810, amb: 0.62,
  },
  {
    n: 6, day: 'Samedi', title: 'Titularisation', where: 'Vous vous réveillez sur la dalle du hammam. Il y a de l\'eau partout.',
    start: { x: 52.5, z: 25.6, yaw: Math.PI }, due: 300,
    tasks: post(2, 6, 10),
    letter: [
      "Monsieur Jacques,",
      "Après cinq services irréprochables, l'Établissement est heureux de vous titulariser. Une dernière ronde, une dernière signature, et la nuit sera complète.",
      "La nuit fuit un peu. N'y prêtez pas attention.",
      "Vous n'aurez plus à revenir : vous y serez.",
    ],
    note: "(en marge, votre écriture :) Le premier ne dort pas encore tout à fait. RÉVEILLE-LE.",
    leaf: { x: 28.2, z: 28.3, y: 0.03, text: ["Ding, dang, dong.", "", "Celui de lundi n'a encore rien vu. Tant qu'il ne sait pas, il peut partir. S'il part, aucun de nous n'est jamais venu.", "Va le trouver. Laisse-le te regarder. Dis-lui de sonner les matines."] },
    tint: [0.82, 0.94, 1.0], sat: 0.5, fog: 0.04, fogC: 0x080c10, amb: 0.66,
  },
];

export const RULES: string[] = [
  "Il voit ce que sa lampe éclaire, jusqu'à treize mètres. Lampe éteinte, il ne voit pas à cinq.",
  "Votre propre lampe se voit de très loin. Éteignez-la (F) quand il regarde de votre côté.",
  "Accroupi (C), vous passez derrière les bancs et les comptoirs, et il vous remarque plus tard.",
  "Courir s'entend : il tourne la tête. La vapeur, les colonnes, les draps et les portes vous cachent.",
  "Il fredonne en marchant. S'il se tait, c'est qu'il a cru voir quelque chose.",
  "Il pointe face au mur : c'est le moment de passer derrière lui.",
];

export const SHORT: string[] = ["Il voit ce que sa lampe éclaire.", "Il voit la vôtre de loin : F l'éteint.", "C : s'accroupir. Courir s'entend."];

export type Diff = 'stagiaire' | 'titulaire' | 'emerite';
export const DIFFS: Record<Diff, { name: string; blames: number; sus: number; due: number; live: boolean; routes: boolean; text: string }> = {
  stagiaire: { name: 'Stagiaire', blames: 99, sus: 0.6, due: 45, live: true, routes: true, text: 'Le plan montre où sont les veilleurs. Fautes illimitées.' },
  titulaire: { name: 'Titulaire', blames: 5, sus: 1, due: 0, live: false, routes: true, text: 'Le plan montre les trajets passés. Cinq blâmes et vous restez.' },
  emerite: { name: 'Émérite', blames: 2, sus: 1.35, due: -20, live: false, routes: false, text: 'Aucun trajet sur le plan : souvenez-vous. Deux blâmes.' },
};
