# Dormez-vous ?

Jeu d'horreur à la première personne, dans un navigateur. Vingt à trente minutes. Casque conseillé.

Vous êtes engagé comme veilleur de nuit aux thermes de Vaucreuse, pour six services. Par mesure d'économie, l'Établissement ne dispose que d'une seule nuit. Elle est réutilisée à chaque service.

Le mardi, vous n'êtes donc plus seul : le veilleur du lundi fait encore sa ronde. C'est vous. Il refait exactement ce que vous avez fait hier, au pas près. Et il ne doit pas vous voir.

## Lancer le jeu

Double-cliquez sur `Jouer.cmd`. Le jeu s'ouvre dans votre navigateur. Rien à installer, pas de connexion nécessaire.

Vous pouvez aussi ouvrir directement `dist/index.html`. Le jeu a été essayé avec Chromium, la base de Chrome et d'Edge. Firefox devrait convenir, mais n'a pas été essayé. L'accélération matérielle doit être activée.

## Comment ça marche

- **Chaque nuit**, pointez les postes demandés avec votre mouchard, puis allez signer le registre dans la loge avant l'heure limite. Une seconde vaut une minute.
- **Tout ce que vous faites est enregistré** : votre trajet, où vous regardez, votre lampe, vos arrêts. La nuit suivante, un veilleur de plus rejoue tout cela. Au sixième service, vous êtes six.
- **Aucun de vos doubles ne doit vous voir.** Il voit ce que sa lampe éclaire, et il voit la vôtre de très loin. Colonnes, portes, draps et vapeur vous cachent. Courir s'entend.
- **Écoutez-les.** Ils fredonnent. Quand l'un d'eux se tait, il a cru voir quelque chose.
- **Ce qui vous a surpris les premières nuits** finira par devenir votre travail. Il faudra que cela ait eu lieu.
- Si une ronde passée vous bloque, vous pouvez refaire la nuit d'où elle vient. Jouez donc chaque nuit en pensant à la suivante.

Un feuillet est caché chaque nuit, quelque part sur le chemin. Il y a trois fins, puis un mode sans fin, « Heures supplémentaires ».

Trois niveaux : Stagiaire (le plan montre où sont les veilleurs, fautes illimitées), Titulaire (le plan montre leurs trajets, cinq blâmes), Émérite (rien sur le plan, deux blâmes).

La partie est sauvegardée dans le navigateur entre deux nuits.

## Commandes

| Touche | Action |
|---|---|
| Souris | regarder |
| ZQSD, WASD ou flèches | marcher |
| Maj | courir (cela s'entend) |
| C | s'accroupir, se relever |
| F ou clic droit | lampe |
| E ou clic gauche, maintenu | agir |
| Tab ou M | plan |
| Échap ou P | pause |

Les réglages (volumes, luminosité, sensibilité, champ de vision, définition de l'image, grain) sont au menu et en pause. Si vous jouez sans son, activez « Afficher la direction des pas ».

## Modifier le jeu

Il faut Node.js 20 ou plus.

```
npm install
npm run dev      # http://localhost:5211
npm run build    # refait dist/index.html
```

### Reconstruire le jeu

`npm run build` produit un seul fichier, `dist/index.html`, qui contient les images, les modèles et les sons.

### Où est quoi

| Fichier | Rôle |
|---|---|
| `src/nights.ts` | Les six nuits : textes, postes, heures des événements, niveaux de difficulté |
| `src/map.ts` | Plan de l'établissement, portes, meubles, collisions, lignes de vue |
| `src/run.ts` | Enregistrement et relecture d'une ronde |
| `src/game.ts` | Simulation d'une nuit : joueur, doubles, ce qu'ils voient, gestes |
| `src/ghost.ts` | Corps, lampe et animation des veilleurs |
| `src/world.ts` | Construction du décor, lumière précalculée, eau, vitres |
| `src/gfx.ts` | Matériaux et traitement d'image |
| `src/audio.ts` | Sons spatialisés, bruits synthétisés, « Frère Jacques » en canon |
| `src/plan.ts` | Le plan de papier |
| `src/cinema.ts` | Écran titre et fins |
| `src/main.ts` | Menus, affichage, commandes, sauvegarde |

## Limites connues

- Clavier et souris seulement : ni manette, ni écran tactile.
- Effacer les données du navigateur efface la partie.
- Les menus se parcourent au clavier, mais les curseurs des réglages se règlent à la souris.
- L'image est volontairement basse définition. Le réglage « Définition » permet de l'affiner.

Les sources des éléments graphiques et sonores sont dans `CREDITS.md`.
