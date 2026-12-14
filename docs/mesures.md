# Mesures

Relevées le 14 décembre 2026 sur un portable Windows (4 cœurs, 6 Go de mémoire, carte
graphique AMD Vega 6), site construit et servi sur la machine même. Aucune autre construction ni
aucun autre parcours ne tournait, mais la machine n'était pas vide : l'éditeur et la session de
travail restaient ouverts, avec 1,2 à 1,6 Go de mémoire libre. Les chiffres de Lighthouse sont donc
plutôt pessimistes ; ceux du site en ligne restent à relever.

## Poids de l'accueil

Format téléphone, octets compressés tels que reçus, formulaire de contact compris.
`tests/e2e/budget.spec.ts` refuse tout dépassement.

| Mesure                    | Limite | Avant  | Après  |
| ------------------------- | ------ | ------ | ------ |
| Polices                   | 180 Ko | 169 Ko | 169 Ko |
| Scripts, avant la scène   | 200 Ko | 216 Ko | 196 Ko |
| Scripts de la scène       | 60 Ko  | —      | 32 Ko  |
| Décalage de la page (CLS) | 0,05   | tenu   | 0      |

Les 196 Ko comptent 10 Ko que l'accueil charge d'avance pour la page Contact. Ce qui a été retiré :

- l'analyseur de messages de `next-intl`, 10 Ko : les messages sont préparés à la construction ;
- la fusion des classes Tailwind (`cn`), 10 Ko : le code envoyé au navigateur les joint avec
  `clsx` (`cn/lite`), et un composant ne reçoit donc jamais une classe qui contredit les siennes ;
- les deux rubans de la page immobile, 25 Ko d'images demandées en priorité puis cachées par la
  scène. Seule la page immobile les demande.

En économie de données (`navigator.connection.saveData`), ni la scène ni GSAP ne sont demandés.

## Lighthouse, mobile

Version 13.8, réglages d'origine (processeur ralenti 4 fois, 1,6 Mbit/s simulé), construction
publique. Accueil : médiane de trois passages ; autres pages : un seul.

| Page                 | Performance | Accessibilité | Bonnes pratiques | Référencement | Plus grand élément | Blocage | CLS    |
| -------------------- | ----------- | ------------- | ---------------- | ------------- | ------------------ | ------- | ------ |
| Cible                | 90          | 95            | 95               | 95            |                    |         |        |
| `/en`                | **86**      | 100           | 100              | 100           | 1,1 s              | 541 ms  | 0      |
| `/fr`                | **87**      | 100           | 100              | 100           | 1,2 s              | 505 ms  | 0      |
| `/en/work`           | 95          | 100           | 100              | 100           | 2,7 s              | 115 ms  | 0      |
| `/en/work/issuesync` | 97          | 100           | 100              | 100           | 1,5 s              | 210 ms  | 0      |
| `/en/about`          | 99          | 100           | 100              | 100           | 1,3 s              | 123 ms  | 0      |
| `/en/expertise`      | 99          | 100           | 100              | 100           | 1,0 s              | 146 ms  | 0      |
| `/en/contact`        | 99          | 100           | 100              | 100           | 0,9 s              | 117 ms  | 0,0004 |

Les trois passages de l'accueil : 88, 85 et 86.

**L'accueil manque encore la cible de performance, de peu.** Il partait de 65 : titre à 4,9 s, blocage de
771 ms. Trois changements, sans toucher au dessin :

- le titre est visible, en léger, dès la première image, au lieu de partir de zéro ;
- la scène n'est demandée qu'une fois le titre affiché ;
- elle démarre en plusieurs temps et attend la carte graphique sans bloquer la page.

Le blocage restant se partage entre la mise en route de React, 250 à 310 ms d'affilée, et celle de la
scène, 150 à 270 ms d'affilée contre près de 500 avant.

## Arriver sur Work par un lien

Du clic au début du passage, médiane de trois essais. React attend la première image au plus 800 ms.

| Réseau                        | Ordinateur | Téléphone | Téléphone, clic aussitôt |
| ----------------------------- | ---------- | --------- | ------------------------ |
| Sans limite                   | 252 ms     | 155 ms    | 126 ms                   |
| 4G lente (1,6 Mbit/s, 150 ms) | 295 ms     | 225 ms    | 773 ms                   |
| 3G (400 kbit/s, 400 ms)       | 239 ms     | 1475 ms   | 1953 ms                  |

Une image qui n'arrive jamais ne retient pas le visiteur : 254 ms en 4G lente sur ordinateur.

## Scène à 1440 px

Fenêtre visible, trois passages : 60 images par seconde au repos comme au défilement. La pire image
dure 29,5 ms (26,6 et 27,4 aux deux autres passages), une seule fois, au début du défilement ; 99 %
tiennent en 22 ms. Aucune tâche longue.

## Pourquoi `/en/work` dépassait parfois 30 secondes en test

Le serveur local (`next start`) convertit lui-même les images. Quand un navigateur abandonne une
image 3 à 5 ms après l'avoir demandée, ce que fait un test qui change de page, la conversion peut ne
jamais se terminer : toute demande suivante de la même adresse attend alors sans réponse. Sur 33
adresses abandonnées puis redemandées, 3 sont restées bloquées. Une page qui en contient une ne finit
plus de charger : c'est la cause la plus probable de ces tests.

Le reste est de la charge : seule, la page se charge en 0,6 s, et en 1,8 s sur un serveur qui vient de
démarrer ; à quatre navigateurs à la fois, processeur à 100 %, les pages prennent 2 à 17 s, que
le serveur soit froid ou chaud et les images prêtes ou non.

`scripts/e2e.mjs` convertit donc les images avant les tests.

Sur Vercel, un service à part convertit les images : ce blocage du serveur de Next.js ne devrait pas
s'y produire. Rien n'a donc été changé dans le site. À confirmer sur le site en ligne.

## À faire par Florentin

- [ ] **Téléphone Android réel.** Noter le modèle. Sur l'accueil : défiler lentement puis vite
      jusqu'aux domaines, revenir en haut, tourner l'écran, ouvrir et fermer le menu. Dire si la scène
      saccade, chauffe ou se coupe. Si elle saccade, baisser d'abord le nombre de fils sur téléphone
      (`threads: 55` dans `src/fil/scene/mount.ts`).
- [ ] Sur ce téléphone, Work : ouvrir un aperçu, le fermer en le tirant vers le bas, puis par Retour.
- [ ] Sur ce téléphone, Contact : remplir le formulaire avec le vrai clavier, envoyer une adresse
      fausse, puis un vrai message.
- [ ] **Lecteur d'écran** (TalkBack sur ce téléphone, ou NVDA sous Windows), en français puis en
      anglais. Accueil : le titre est lu une seule fois, en entier ; les rubans ne sont pas annoncés.
- [ ] Menu et aperçu d'un projet : l'ouverture est annoncée, la lecture n'en sort pas, et elle revient
      au bon endroit à la fermeture.
- [ ] Contact : chaque erreur est lue avec son champ, et la réponse après l'envoi est annoncée.
- [ ] Noter ici le modèle, la date et ce qui n'allait pas.
