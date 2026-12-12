# Refonte « Le fil » : document de conception

Date : 12 décembre 2026. Branche : `feat/refonte-le-fil`, partie de `dev`.
Statut : phases 1 (direction « Le fil »), 2 (système de design), 3 (pages) et 4 (mouvement) validées par Florentin
le 12 décembre 2026. **Phase 5 : le [plan de construction](../plans/2026-12-12-refonte-le-fil.md) attend sa
validation.** Aucun code du site n'est écrit avant (voir §13).

Sources, dans l'ordre où elles priment en cas de conflit :

1. ce document ;
2. le cahier des charges « Master prompt » donné par Florentin le 12 décembre 2026, dont les règles
   sont reprises ici : phases avec validation, rien d'inventé, trois directions avant de choisir ;
3. [CREATIVE_DIRECTION.md](../../CREATIVE_DIRECTION.md) ;
4. [PORTFOLIO_DESIGN_BRIEF.md](../../PORTFOLIO_DESIGN_BRIEF.md) ;
5. la spec du 5 septembre 2026, qui reste valable pour les fondations techniques mais dont la
   direction visuelle (§5), la structure des pages (§6) et la règle « aucune bibliothèque
   d'animation » (§3) sont remplacées.

**Référence visuelle : [le prototype](../../design/prototype-le-fil/index.html).** Il s'ouvre
directement dans un navigateur. `?fr` montre le titre français, `?still` la version sans mouvement, `?bare` masque les réglages.
C'est une maquette jetable : on en reprend les réglages et l'allure, pas le code tel quel.

**Composants et états : [la planche du système de design](../../design/systeme-design/index.html).** Quand
elle et le prototype diffèrent, la planche prime.

**Pages : [les six maquettes](../../design/pages/pages-accueil.html)**, reliées entre elles comme un vrai site :
accueil, Work, étude de cas IssueSync, About, Expertise, Contact. `?fr` les montre en français. Le bouton
« Points à confirmer » affiche ce que Florentin doit vérifier. Pour la composition des pages, elles priment
sur le prototype et sur la planche.

**Mouvement : [la planche de mouvement](../../design/mouvement/index.html)**, qui joue onze interactions dans
les vraies maquettes, avec ralenti, format téléphone et mouvement réduit. Elle a besoin d'un petit serveur :
lancer la configuration `maquettes` de `.claude/launch.json`, puis ouvrir `http://localhost:4173/mouvement/`
dans Chrome. Les passages entre pages ne se jouent pas dans le panneau intégré de Claude, qui montre un film à
la place.

Les décisions marquées **(proposé)** sont des choix faits par Claude, à corriger si besoin. Les
autres viennent de Florentin ou de ses deux documents.

---

## 1. Intention

Le portfolio doit faire comprendre en quelques secondes que Florentin ne fait pas qu'écrire du code :
il prend un problème embrouillé et en tire un système clair. L'idée directrice de ses documents est
« Engineering meets creativity », et leur principe : montrer comment il pense, pas seulement ce
qu'il construit.

Visiteurs visés : recruteurs internationaux, directeurs techniques, entreprises, fondateurs, clients.

Ce que Florentin a demandé avec ses mots : un premier écran **cinématique**, une typographie **en
escalier**, une **onde animée** intégrée au titre, et un résultat **mémorable**. Ce qu'il a rejeté :
tout ce qui « fait trop IA ».

### L'idée

Un ruban fait de dizaines de fils traverse le titre, en passant devant certaines lettres et derrière
d'autres. Quand on défile, le visiteur entre dans le ruban, les fils se démêlent et viennent se
ranger en cinq lignes : les cinq domaines de Florentin. L'animation ne décore pas, elle raconte le
métier : démêler, puis structurer.

Ce fil revient ensuite partout : visuel des projets sans capture, déroulé de la méthode, frise du
parcours, dernière section où il redevient une seule ligne.

## 2. Objectifs

- L'identité professionnelle est comprise dès le premier écran, sans défiler.
- Un projet se découvre en deux temps : un aperçu sur place, puis l'étude de cas complète.
- Les contacts arrivent réellement dans la boîte de Florentin. Aujourd'hui, **ni le site en ligne ni
  la branche `dev` n'envoient le formulaire : les deux affichent un succès sans rien transmettre.**
- Anglais par défaut, français complet, adresses propres à chaque langue.
- Tout ce qui est affiché est vrai et vérifiable.
- Cibles Lighthouse mobile : Performance 90, Accessibilité 95, Bonnes pratiques 95, SEO 95.

### Hors périmètre

- Thème clair **(proposé)** : la palette validée et le ruban sont conçus pour le sombre. Le sélecteur
  de thème et `next-themes` disparaissent.
- Section Insights : construite plus tard, quand il y aura de vrais articles. D'ici là, elle n'est ni
  dans le menu, ni dans le sitemap, ni accessible.
- Contenu géré par Sanity (voir §9), scènes 3D, curseur personnalisé, témoignages, blog importé.

### Ce qui ferait échouer la refonte même si tout fonctionne

- Le site ressemble à un modèle généré : petite étiquette en capitales au-dessus de chaque titre,
  numéros « 01 / ABOUT », grille de cartes identiques, bandeau de statistiques, halos, texte en
  dégradé, pastille « disponible » qui clignote, colonne latérale de métadonnées.
- Un recruteur pressé doit subir l'animation avant d'atteindre les projets.
- Un chiffre, un rôle ou un lien affiché est faux.
- Le site est fluide sur un bon ordinateur et saccade sur un téléphone Android moyen.

## 3. Approches envisagées

### Direction visuelle (validée par Florentin)

Le dossier de phase 1 compare trois pistes rendues à l'écran. Florentin a validé « Le fil » le
12 décembre 2026.

| Piste                    | Ce qu'elle apporte                                           | Ce qu'elle coûte                                                |
| ------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------- |
| **Le fil** (retenue)     | Titre en escalier, ruban animé, récit au défilement          | Plus de travail, fluidité à prouver sur téléphone               |
| Le plan                  | Dessin technique annoté : dit « architecte » tout de suite   | Style répandu sur les sites techniques, froid                   |
| La coupe                 | Cinq strates de couleur : les domaines lisibles sans défiler | Moins sombre que demandé, évoque la géologie avant le numérique |
| Escalier et colonne info | Titre fort, informations visibles                            | Rejetée par Florentin : « ça fait encore trop IA »              |

Le fil reprend les schémas annotés du Plan dans les études de cas.

Deux enseignements de la recherche sont intégrés :

- une vague de lignes seule est devenue banale, il en existe des composants tout faits. Ce qui nous
  distingue est le récit : emmêlé, traversé, rangé ;
- le premier prototype ressemblait trop à la référence Sparkk (fond vert, escalier, dernier mot en
  italique vert). Le dernier mot est maintenant **tissé par les fils** (§5).

### Façon de construire (proposé)

| Approche                                       | Avantage                                                                    | Inconvénient                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------- |
| Retoucher les pages actuelles une à une        | Rapide au début                                                             | Deux identités mélangées pendant des semaines   |
| **Garder le socle, refaire toute l'interface** | Conserve langues, SEO, redirections, tests et intégration continue de `dev` | Il faut adapter les tests liés à l'ancien style |
| Repartir d'un dépôt vide                       | Aucun héritage                                                              | Refait un socle déjà relu et testé              |

### Dessin du ruban (proposé)

| Technique         | Avantage                                                                   | Inconvénient                                         |
| ----------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| Vidéo             | Simple à afficher                                                          | Lourde, floue, ne réagit ni au scroll ni à la souris |
| SVG animé         | Net, accessible                                                            | Trop lent avec 80 lignes animées                     |
| Three.js          | Très documenté                                                             | Environ 150 Ko pour un seul objet                    |
| **WebGL2 direct** | Quelques Ko, 6,3 ms par image mesurées sur la carte graphique de Florentin | Code plus spécialisé, à isoler et à documenter       |

## 4. Contraintes

- Socle existant : Next.js 16.3.4 (App Router), React 19, Tailwind v4, next-intl, Zod, Vitest,
  Playwright, Husky. Node 24 demandé par le dépôt ; la machine de Florentin a
  Node 22.19. Essai du 12 décembre : installation, tests et construction passent aussi avec Node 22, avec un
  avertissement. La mise à jour est conseillée, pas bloquante.
- shadcn/ui pour les composants d'interface, demandé par Florentin. Il n'est pas encore initialisé.
- Aucune invention : emploi, résultat, certification, témoignage, adresse, disponibilité.
- Aucune information confidentielle d'un employeur ou d'un client.
- Aucune numérotation artificielle des sections.
- **Aucune phase n'est sautée** : la suivante commence après l'accord de Florentin (§13).
- Avant d'installer une bibliothèque, sa compatibilité est vérifiée dans sa documentation officielle.
- Pas de défilement détourné : le scroll natif pilote l'animation, il n'est jamais bloqué ni ralenti.
- L'intégration continue vérifie le formatage de tout le dépôt : les deux documents de Florentin dans
  `docs/` devront passer par Prettier avant d'être envoyés. Le prototype en est exclu.
- La production (`main`) reste l'ancien site jusqu'à la validation finale de Florentin.

## 5. Identité visuelle

### Couleurs

Palette Forest Digital, déclarée une seule fois comme variables et reliée aux noms de shadcn.

| Rôle             | Valeur    | Variable shadcn              | Usage                                             |
| ---------------- | --------- | ---------------------------- | ------------------------------------------------- |
| Fond             | `#101512` | `background`                 | Fond dominant                                     |
| Surface          | `#171F1A` | `card`                       | Panneaux                                          |
| Surface haute    | `#202B24` | `popover`, `muted`, `accent` | Survol, menus                                     |
| Vert forêt       | `#1F5140` | `secondary`                  | Grandes surfaces : projets, menu plein écran      |
| Menthe           | `#6CC3A2` | `primary`                    | Action principale, fils, contours du mot tissé    |
| Menthe claire    | `#9FE3C8` | `mint-light`                 | **(proposé)** accent lisible sur vert forêt       |
| Ivoire           | `#E9E8E0` | `foreground`                 | Texte                                             |
| Texte secondaire | `#A2ADA5` | `muted-foreground`           | Texte secondaire **sur fond sombre seulement**    |
| Filet            | `#29352D` | `border`                     | Séparateurs décoratifs                            |
| Contour de champ | `#6B7B71` | `input`                      | **(proposé)** bord des champs, contraste 4,1      |
| Vert acide       | `#D6FF58` | `ring`                       | Rare : contour de focus, quelques points du ruban |
| Alerte           | `#FF9C82` | `destructive`                | **(proposé)** Erreurs de formulaire, rien d'autre |

`accent` n'est pas relié au vert acide : shadcn l'utilise comme fond de survol dans ses menus et ses
boutons discrets.

Contrastes calculés : alerte sur fond 9,1 ; focus sur forêt 7,9 ; menthe claire sur forêt 6,2 ; ivoire sur fond 15,0 ; ivoire sur forêt 7,4 ; secondaire sur fond 8,0 ; menthe
sur fond 8,8 ; fond sur menthe 8,8. Deux associations interdites pour du texte courant : secondaire
sur forêt (3,9) et menthe sur forêt (4,3). Sur forêt, le texte secondaire est de l'ivoire à 86 %.

### Typographie

| Rôle         | Police                                        | Emploi                                                                                       |
| ------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Titres       | **Archivo** variable, axes graisse et largeur | Capitales, graisse 800, interlettrage −0,045 em                                              |
| Mot accentué | **Newsreader** italique léger                 | Un seul mot par grand titre : _matter._, _code._, _work_                                     |
| Texte        | **Inter** 400 et 500                          | Tout le reste                                                                                |
| Technique    | **IBM Plex Mono**                             | Technologies, dates, schémas d'architecture, extraits de code. Jamais en sur-titre décoratif |

Le mot accentué du titre d'accueil est **tissé** : lettres ivoire entourées de quatre contours menthe
concentriques, comme si les fils du ruban le dessinaient. Ce traitement est réservé à ce seul mot ; les
autres mots accentués restent en italique simple, menthe sur fond sombre et ivoire sur vert forêt.

Pourquoi Archivo plutôt que Space Grotesk, proposée par le brief : sa largeur est réglable. Le titre
français, plus long, déborde de l'écran à la taille anglaise ; Archivo se resserre à 86 % et l'escalier
tient. Space Grotesk n'a pas ce réglage, il faudrait réduire nettement le titre français.

Échelle **(proposé)** : les grands titres suivent la fenêtre comme dans le prototype et dépassent les
bornes du brief (144 px pour le titre d'accueil). C'est cette échelle qui donne l'effet que Florentin a
aimé. Tout le reste respecte le brief.

| Élément                              | Ordinateur                                    | Sous 820 px   |
| ------------------------------------ | --------------------------------------------- | ------------- |
| Titre d'accueil                      | environ 164 px à 1440 de large, 219 px à 1920 | 17 à 20 vw    |
| Titres de section de l'accueil       | 130 à 147 px à 1440                           | 15 à 16 vw    |
| Domaines et noms de projets          | environ 62 px à 1440                          | 30 px, 7,4 vw |
| H1 des autres pages                  | 64 à 88 px                                    | 44 à 56 px    |
| H2 et H3 courants                    | 44 à 64 px, 28 à 36 px                        | 32 px, 24 px  |
| Introduction, texte, petits libellés | 18 à 23 px, 15 à 17 px, 13 px minimum         | idem          |

Trois pages s'ouvrent sur un **titre d'affiche**, plus grand que la ligne « H1 des autres pages » : le nom du
projet en tête d'une étude de cas (18,6 vw), FLORENTIN / TCHANGAI sur About (13 vw) et la question de
Contact (6,3 vw). **(proposé)**

Les libellés s'écrivent en minuscules normales : pas de petites capitales espacées.

Le titre d'accueil est réglé **par langue**, jamais par une simple réduction :

| Réglage               | Anglais                                      | Français                                               |
| --------------------- | -------------------------------------------- | ------------------------------------------------------ |
| Lignes                | I BUILD / DIGITAL / SYSTEMS / THAT _matter._ | JE BÂTIS / DES SYSTÈMES / NUMÉRIQUES / QUI _comptent._ |
| Largeur Archivo       | 104 %                                        | 86 %, et 78 % sous 820 px                              |
| Taille                | 100 %                                        | 92 %, et 90 % sous 820 px                              |
| Décalages, ordinateur | 0, 11, 30, 26 vw                             | 0, 6, 25, 20 vw                                        |
| Décalages, mobile     | 0, 7, 12, 0 vw                               | 0, 0, 9, 0 vw                                          |

Sous 820 px, le français a besoin d'un peu plus d'espace entre les mots (environ 0,06 em).

### Espace, grille et formes

| Réglage                 | Valeurs                                                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Espacements             | 4, 8, 12, 16, 24, 32, 48, 72, 112, 168 px. Jusqu'à 24 : à l'intérieur d'un bloc. 32 à 72 : entre les blocs. 112 et 168 : entre les sections, réduits à 72 et 112 sur mobile |
| Mobile, jusqu'à 819 px  | 4 colonnes, marges de 20 px                                                                                                                                                 |
| Tablette, 820 à 1199 px | 8 colonnes                                                                                                                                                                  |
| Ordinateur, dès 1200 px | 12 colonnes, contenu limité à 1440 px, marges jusqu'à 72 px                                                                                                                 |
| Bords                   | Images et aplats à angle droit ; champs 4 px en haut ; aperçu mobile 18 px en haut ; boutons et filtres en pilule                                                           |
| Profondeur              | Trois surfaces (`#101512`, `#171F1A`, `#202B24`). Aucune ombre, aucun dégradé                                                                                               |

La scène d'accueil et les grands aplats occupent toute la largeur, même au-delà de 1440 px
**(proposé)**. Les compositions sont asymétriques.

### Composants et états

Chaque élément interactif a un repos, un survol, un appui, un focus clavier, et s'il y a lieu un état
d'attente et un état désactivé. La planche les montre tous.

- **Bouton principal** : menthe, texte sombre, 48 px de haut. Un seul par écran. **Sur la forêt, il passe
  en ivoire**, où la menthe se détache mal. Version compacte de 44 px, en ivoire, pour Menu et Fermer.
- **Action secondaire** : lien souligné d'un fil, qui s'épaissit au survol. Pas de bouton à contour.
- **Attente** : trois fils qui se tendent l'un après l'autre, avec un texte (« Sending »).
- **Champ** : libellé toujours visible, surface `#171F1A` posée sur un fil. Au focus, deux autres fils se
  tendent au-dessus, en plus du contour acide. **(proposé)**
- **Erreur** : trait, icône et phrase qui dit quoi faire. Elle apparaît à l'envoi, se corrige pendant la
  saisie. Le focus va au premier champ en erreur.
- **Filtre** : pilule à contour, pleine et ivoire quand elle est active.
- **Ligne de projet** : au survol, le nom avance de 18 px et les autres passent à 55 % d'opacité.
- **Fiche d'aperçu** : libellé à gauche, texte à droite, un filet entre les lignes.
- **Schéma d'architecture** : nœuds nommés en IBM Plex Mono, reliés par des faisceaux de trois fils. Un
  seul nœud, le point de décision, porte un trait acide.

### Famille de visuels : le fil

Une seule fonction calcule la géométrie du ruban à partir d'une graine. Elle sert à :

- le ruban animé de l'accueil ;
- son image fixe (SVG), affichée avant le chargement du script, sans WebGL ou sans mouvement ;
- le motif unique de chaque projet sans capture publiable, dérivé de son identifiant ;
- les images de partage sur les réseaux ;
- les traits des sections Méthode, Parcours et Contact.

Les captures de projets apparaissent en deux tons (menthe et vert sombre) dans les listes, et en
couleurs réelles dans l'aperçu et l'étude de cas.

## 6. Mouvement

Un mouvement n'existe que s'il raconte un des trois gestes du fil (s'emmêler, se tendre, relier) ou s'il
répond à une action. Tout le reste est immobile.

### Outils (proposé)

GSAP et ScrollTrigger pour la scène d'accueil seulement. CSS et l'API d'animation du navigateur pour le menu,
l'aperçu, les survols et les tracés. Passages entre pages : View Transitions du navigateur, sans bibliothèque.
Le brief autorise aussi Motion for React : il n'est pas ajouté, rien ne l'exige.

Vérifié le 12 décembre 2026 dans une copie jetable : la version installée de Next.js (16.3.4) joue ces passages
sans réglage ni bibliothèque, et l'aperçu devient bien la couverture en 620 ms. Une limite vient de React : le
bouton Retour du navigateur change la page d'un coup, sans animation. Les 200 ms du retour valent donc pour les
liens de la page. Un navigateur qui ne connaît pas ces passages change simplement de page.

### Réglages communs

| Nom            | Valeur                             | Emploi                                       |
| -------------- | ---------------------------------- | -------------------------------------------- |
| `ease-out`     | `cubic-bezier(0.23, 1, 0.32, 1)`   | Survols, pressions, retours en place         |
| `ease-in-out`  | `cubic-bezier(0.77, 0, 0.175, 1)`  | Ce qui est déjà à l'écran et change de place |
| `ease-panel`   | `cubic-bezier(0.32, 0.72, 0, 1)`   | Menu et aperçu                               |
| Retour au clic | 140 ms, échelle 0,97               | Boutons                                      |
| Survol         | 180 à 350 ms                       | Listes, liens                                |
| Menu           | ouverture 480 ms, fermeture 280 ms | Rideau ; mots décalés de 35 ms               |
| Aperçu         | ouverture 440 ms, fermeture 260 ms | Entre par la droite, par le bas sur mobile   |
| Étude de cas   | aller 620 ms, retour 200 ms        | L'aperçu devient la couverture               |
| Page à page    | 380 ms au plus, menu vers page 420 | Fondu court, soulignement qui glisse         |
| Filtres        | 420 ms, départ 160 ms, arrivée 260 | Les planches glissent à leur place           |

Règles :

- Une sortie est plus courte que l'entrée, et se fait par où l'élément est entré.
- Menu et aperçu sont **interruptibles** : un mouvement coupé repart de la position visible à l'écran.
- On n'anime que `transform`, `opacity` et `clip-path`. Seule exception : la longueur des traits SVG
  (`stroke-dasharray`), par petits tronçons pour que seule la partie en cours soit repeinte.
- Les survols ne s'appliquent qu'aux appareils à souris, et rien d'utile n'en dépend.
- Aucun texte ni aucune image n'attend un défilement pour apparaître.

### Scène d'accueil

Épinglée, pilotée par le scroll natif, quatre temps :

1. **Le titre.** Les contours des lettres sont visibles tout de suite, puis se remplissent en 1,6 s. Le ruban
   naît en 2 s et passe devant et derrière les lettres. Texte et boutons sont entièrement visibles à 0,8 s et
   cliquables dès le départ. Sur ordinateur, le ruban s'écarte sous la souris.
2. **On entre.** Les lignes du titre partent de chaque côté, se vident, la vue plonge dans le ruban.
3. **« Beyond writing _code._ »** et sa phrase d'explication.
4. **Les fils se rangent** en cinq faisceaux horizontaux, un par domaine, avec nom et description.

Longueur : 3,8 hauteurs d'écran sur ordinateur, 2,8 sur mobile. Le bouton « Explore my work » et le menu mènent
directement aux projets sans traverser la scène image par image.

### Le fil au défilement et les tracés

- **Accueil, de la méthode au contact** : la pointe du fil reste aux trois quarts de l'écran, avec 130 ms de
  lissage. Elle avance et recule avec le défilement. Chaque point du parcours s'allume en 320 ms quand elle
  l'atteint.
- **About** : un curseur traverse les années en 2,2 s, chaque expérience s'allonge tant qu'elle dure. Une fois.
- **Expertise** : chaque dessin se découvre de gauche à droite en 1,1 s. Une fois.
- **IssueSync** : les liens des schémas se tracent dans l'ordre des étapes, 380 ms chacun, un départ toutes les
  240 ms. Les boîtes et leurs noms sont déjà là. Une fois.
- **Contact** : à la réponse du serveur, les quatre faisceaux quittent les champs et rejoignent le message de
  confirmation ou d'erreur en 720 ms.

### Au doigt

L'aperçu se tire vers le bas depuis son image. Il se ferme au-delà de 30 % de sa hauteur ou d'une vitesse de
0,4 px par ms, sinon il remonte en 320 ms. Un doigt arrêté avant de lâcher ne compte pas comme un lancer. Le
bouton Close reste toujours disponible.

### Ce qui ne bouge pas

Pas de blocs qui montent en fondu au défilement, pas de défilement ralenti ou détourné, pas de curseur dessiné
ni de bouton aimanté, pas de parallaxe sur les captures de projets, pas d'écran de chargement.

### Garde-fous

- **Mouvement réduit** : ruban immobile, rien n'est épinglé, tous les tracés sont complets. Les déplacements
  disparaissent, les fondus courts (160 ms) restent.
- **Sans WebGL2** : le ruban est remplacé par son dessin SVG fixe, derrière et devant les lettres.
- **Sans JavaScript** : image SVG du ruban et tout le texte lisible. À vérifier sur le site : les maquettes
  écrivent leur titre par script et ne peuvent pas le montrer.
- Le rendu s'arrête quand la scène sort de l'écran ou que l'onglet est caché.
- Mobile : 55 lignes de 170 segments au lieu de 80 de 280. Densité de pixels plafonnée à 2 sur mobile, 1,75 sur
  ordinateur.
- Si la moyenne dépasse 24 ms par image pendant deux secondes de suite, un fil sur deux disparaît ; si cela ne
  suffit pas, le ruban se fige. La durée est comptée en temps réel, pas en images. **(proposé)**
- Le script d'animation se charge après l'affichage du titre : 60 Ko compressés maximum, GSAP compris.

### Mesures des maquettes, 12 décembre 2026

Sur l'ordinateur de Florentin (carte graphique intégrée). **Aucun vrai téléphone n'a été essayé.**

| Mesure                                                         | Résultat              |
| -------------------------------------------------------------- | --------------------- |
| Scène d'accueil, écran d'ordinateur                            | 60 images par seconde |
| Scène d'accueil, format téléphone                              | 58 images par seconde |
| Fil au défilement, format téléphone, processeur ralenti 4 fois | 18 ms par image       |
| Fil au défilement, format téléphone, processeur ralenti 6 fois | 26 ms par image       |
| Scripts d'animation de l'accueil, compressés                   | 51 Ko, GSAP compris   |
| Débordements, 6 pages, 2 langues, 6 largeurs de 335 à 1920 px  | Aucun                 |

## 7. Navigation

Solution hybride, vue dans le prototype.

- **Barre** : nom à gauche, liens au centre, heure de Lomé, langue et bouton Menu à droite. Après un
  quart d'écran de défilement, il ne reste que le nom, posé sur une pilule sombre, et le bouton Menu.
- **Menu plein écran** : fond vert forêt, liens géants en Archivo, page courante en italique
  Newsreader. En bas : e-mail, LinkedIn, GitHub, CV, lieu, langue.
- Liens : Home, Work, About, Expertise, Contact. Insights s'ajoute quand la section existe.
- Sous 1200 px : nom, langue, bouton Menu ; les liens passent dans le menu, car ils ne tiennent pas en
  français. Sous 360 px, la langue y passe aussi. **(proposé)**
- La page courante est soulignée d'un fil dans la barre, et passe en italique dans le menu.
- Focus enfermé dans le menu, Échap ferme, le focus revient au bouton. Lien d'évitement conservé.

Le nom affiché est **Florentin Tchangai**, comme dans le code actuel et le CV ; `kybaloo` reste
l'identifiant sur les réseaux.

## 8. Pages

Les textes anglais cités entre guillemets viennent du brief ou du prototype. Les autres seront rédigés
en anglais et en français, puis relus par Florentin avant la mise en ligne.

### Accueil

Maquette : [pages-accueil.html](../../design/pages/pages-accueil.html).

| Ordre | Section      | Contenu et forme                                                                                                                                                                                           |
| ----- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Titre        | « I build digital systems that matter. » Phrase de soutien et deux boutons : « Explore my work », « Let's connect »                                                                                        |
| 2     | Introduction | « Beyond writing code. » et : « Every system starts tangled: a business question, constraints, data, people. The work is finding the structure inside it. »                                                |
| 3     | Domaines     | Cinq lignes tenues par les fils (textes ci-dessous). Chaque ligne mène à la partie correspondante de la page Expertise                                                                                     |
| 4     | Projets      | « Selected work », fond vert forêt, **index** de 3 à 5 projets : grands noms, une phrase, l'image suit le curseur. Sur écran tactile, l'image est affichée sous chaque nom                                 |
| 5     | Méthode      | « My approach ». Cinq verbes en grand : Understand, Define, Design, Build and validate, Improve and scale. Un trait embrouillé au départ se redresse d'étape en étape. Liste ordonnée, sans numéro visible |
| 6     | Parcours     | « Experience since 2021 ». Frise verticale : un fil, un nœud par poste. Organisation, rôle, période, deux ou trois faits. Lien vers la page About et CV                                                    |
| 7     | Contact      | « Have a challenge in mind? » « Let's turn your ideas into working solutions. » Les fils redeviennent une seule ligne qui souligne l'e-mail. LinkedIn, GitHub, lien vers la page Contact                   |
| 8     | Pied de page | Nom, navigation, réseaux, langue, droits, retour en haut                                                                                                                                                   |

**Un seul fil continu** relie les sections 5 à 7 : il entre par le bord de l'écran, s'emmêle à la première
étape, se redresse jusqu'à la dernière, porte un nœud par poste, puis devient la ligne qui souligne l'e-mail.
Nœud plein : poste en cours. Nœud vide : poste terminé.

Textes des domaines :

- Technology strategy : « Turning business goals into a technology roadmap. »
- Solution architecture : « Deciding how the pieces fit before anyone builds them. »
- Software engineering : « Building the product, shipping it and maintaining it. »
- Data and analytics : « Turning raw data into something a business can act on. »
- Infrastructure and systems : « Keeping it all running, secure and observable. »

Écarts assumés avec le brief **(proposé)** : pas de sur-titre « SOFTWARE ENGINEERING / ARCHITECTURE /
DATA », que les cinq domaines rendent inutile et qui fait partie des tics à éviter ; les domaines
passent avant les projets, parce que c'est là que l'animation prend son sens ; la méthode perd ses
numéros, comme l'exige la direction créative.

### Aperçu d'un projet

Panneau à droite sur ordinateur (760 px maximum), feuille montante sur mobile. Il contient : image,
nom, catégorie, contexte, problème métier, solution, rôle, contributions, technologies. Une rubrique
sans contenu vérifié n'est pas affichée. Puis les actions : « View
full case study », « Visit live project », « Source on GitHub », chacune affichée seulement si le lien
existe et a été vérifié.

- La ligne de projet est un vrai lien vers l'étude de cas. Un clic simple ouvre l'aperçu ; un
  clic du milieu, un nouvel onglet ou l'absence de JavaScript mènent à la page.
- L'aperçu ouvert a sa propre adresse (`?preview=<projet>`) : le bouton Retour le ferme, le lien se
  partage. L'adresse de référence pour les moteurs reste celle de la page.

### Work (`/work`)

Tous les projets publiés en **planches** : images d'abord, formats et décalages inégaux (seconde
variante du prototype). Même aperçu au clic. Filtres par catégorie parmi celles du brief, limités aux
catégories qui ont au moins un projet, et absents s'il n'y en a qu'une.

Maquette : [pages-work.html](../../design/pages/pages-work.html). Trois filtres ont aujourd'hui du contenu : Fintech
and finance, Platforms, Software engineering. Un projet sans capture publiable montre son motif de fils.

### Étude de cas (`/work/<projet>`)

Grande image ou motif, puis les treize parties du brief dans leur ordre, de l'introduction aux projets
liés. **Une partie sans contenu vérifié n'est pas affichée**, ni son titre. Les schémas d'architecture
reprennent le vocabulaire du fil (traits et nœuds), restent lisibles en texte et ne montrent que des
décisions réelles. Une fiche avec seulement les informations de l'aperçu reste une page valable, plus
courte.

Maquette : [pages-issuesync.html](../../design/pages/pages-issuesync.html). Elle fixe le modèle : couverture forêt avec
le nom du projet traversé par les fils, fiche de faits (rôle, date, technologies, licence), contexte et
problème, la commande annotée, deux schémas (architecture et trajet d'une issue), les choix et leur prix, un
extrait du vrai code, les limites connues, puis le projet suivant. Les schémas sont horizontaux dès 1200 px et
verticaux en dessous.

### About (`/about`)

Introduction, parcours (frise complète), façon de penser, formation, CV à télécharger en anglais et en
français, contact.

Maquette : [pages-about.html](../../design/pages/pages-about.html). Le parcours descend **en escalier, à l'échelle du
temps** : chaque poste part de sa date de début, son faisceau a la longueur de sa durée et se ferme par un
nœud. Un poste en cours sort de l'écran par la droite. Sous 820 px, la frise devient verticale. La façon de
penser est montrée par deux faisceaux, le métier et la technique, qui finissent en un seul.

**Portrait : à fournir.** Dans la maquette, le nom en affiche en tient lieu. `about-me.png` et `about-me-one.png` contiennent une signature numérique qui les
déclare générées par ChatGPT. Elles ne sont pas reprises tant que Florentin n'a pas tranché : vraie photo,
ou pas de portrait. Les images de partage utilisent le fil, pas ce portrait.

### Expertise (`/expertise`)

Les cinq domaines : description, problèmes traités, capacités, outils, projets liés. Aucun
pourcentage de compétence. Un domaine n'affiche que des outils utilisés dans un projet ou un poste réel.

Maquette : [pages-expertise.html](../../design/pages/pages-expertise.html). Un dessin de fils par domaine : démêler
(stratégie), aiguiller (architecture), tresser (logiciel), mesurer (données), tenir (infrastructure). Aucun
projet vérifié n'illustre encore l'infrastructure (§15).

### Contact (`/contact`)

Texte court, formulaire (nom, e-mail, sujet, message), e-mail, LinkedIn, GitHub.

Maquette : [pages-contact.html](../../design/pages/pages-contact.html). Les fils partent d'un nœud en bas à gauche, et
chaque faisceau devient la ligne d'un champ. Les états d'erreur, d'attente, de succès et d'échec s'y essaient ;
rien n'est envoyé.

- Envoi réel avec Resend vers l'adresse choisie par Florentin (§15). Réponse possible directement à
  l'expéditeur. Sans nom de domaine vérifié, Resend ne livre qu'à l'adresse du titulaire du compte :
  le compte doit donc être ouvert avec cette adresse, ou un domaine ajouté.
- États : vérification des champs, envoi, succès, échec. **Le succès ne s'affiche que si Resend a
  accepté le message.** En cas d'échec ou de clé absente : message clair, texte conservé, lien e-mail.
- Protection contre les robots par champ piégé et limite de fréquence simple, sans CAPTCHA. **(proposé)**
- Messages d'erreur dans la langue de la page (aujourd'hui tous en français).

## 9. Contenu

### Source (proposé)

Les pages lisent aujourd'hui `src/lib/projects-data.ts`. Sanity est installé, mais aucune page ne s'en
sert et rien n'indique qu'un projet Sanity ait été créé. Le brief demande de ne pas introduire d'outil
de gestion de contenu sans besoin démontré.

Décision : la refonte sort avec du **contenu dans le dépôt**, typé et vérifié, en deux langues. Les
pages passent par quelques fonctions de lecture uniques, pour qu'un branchement sur Sanity plus tard ne
touche pas l'interface. Le code Sanity existant reste en place, sans être nécessaire au lancement.

Cela remplace ma proposition précédente de garder Sanity comme source.

### Règles vérifiées automatiquement

La construction du site échoue si :

- un projet publié n'a pas ses textes dans les deux langues ;
- un projet mis en avant n'a pas de problème, de solution ou de rôle rédigé ;
- un lien vaut `#` ou est vide ;
- une clé de traduction manque dans une langue.

### Deux parcours contradictoires

Le dépôt contient deux CV qui ne racontent pas la même chose. Aucun poste, date ou diplôme n'est publié
avant que Florentin ait dit lequel est exact.

| Sujet         | CV en texte                                | CV en PDF (`cv.pdf`, `resume.pdf`)                                                   |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Ecobank       | Depuis septembre 2022                      | Ecobank Togo de mai à novembre 2024, puis Ecobank Transnational depuis novembre 2024 |
| Avant         | Indépendant 2021-2022, Tech Solutions Togo | Artifice Corporation, NITCH-CORP, XOTUFE-Group, KY Digitals                          |
| Master        | 2018 à 2020                                | Commencé en décembre 2023, en cours                                                  |
| Chiffres clés | 50 M$, 40 %, 98 %, plus de 20 applications | Absents                                                                              |

La page About en ligne décrit le même parcours que les PDF (Ecobank Transnational, Ecobank Togo, Artifice,
NITCH-CORP, XOTUFE-Group, KY Digitals). Ce parcours sert donc de base, à confirmer avant publication.
Deux différences restent sur le Master : la page le note 2023 à 2025 en architecture logicielle, les PDF le
donnent en cours en génie logiciel.

**`cv.pdf` est public sur le site en ligne et contient le nom, le téléphone et l'e-mail de trois
personnes de référence**, ainsi que le téléphone et le quartier de Florentin. Les nouveaux CV n'en
contiennent aucun.

### État des projets existants

| Projet        | Ce qui est prêt                                               | Ce qui manque ou pose problème                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| IssueSync     | Paquet publié sur npm, étude de cas maquettée d'après le code | Accord pour afficher les limites : 100 premières issues seulement, pull requests copiées comme des issues, jalons et responsables non copiés, issues fermées recréées ouvertes, aucun test       |
| SmartLoan     | Technologies                                                  | Nature du projet : le site parle de crédit aux clients, les CV PDF de demandes de prêt du **personnel** d'Ecobank Togo, de mai à octobre 2024. Accord pour en parler. Rôle exact                 |
| Univ-Check    | Captures, code public                                         | **Le site en ligne répond 404.** Le CV indique « développeur frontend » et ne mentionne pas de reconnaissance faciale. Les captures montrent des noms de professeurs et des chiffres : fictifs ? |
| Expo MIT 2023 | Captures, site en ligne                                       | Réalisé chez Artifice Corporation : accord et crédit. Problème, solution, rôle                                                                                                                   |
| CodArena      | Capture, site en ligne                                        | Réalisé chez Artifice Corporation : accord et crédit. Problème, solution, rôle                                                                                                                   |
| Sapientia     | Captures, site en ligne                                       | Rôle limité à l'interface d'administration selon le CV. Une adresse e-mail est visible sur la capture                                                                                            |
| VA-Hire       | Description, captures, site en ligne                          | Le lien GitHub répond 404                                                                                                                                                                        |
| Chatbot       | Code public                                                   | Utilise la capture d'Univ-Check                                                                                                                                                                  |

### Affirmations à retirer ou à confirmer

- **Retirées d'office**, car absentes du CV et des archives : disponibilité de 99,9 %, temps de
  réponse inférieur à 400 ms, 0 % de fraude, 100 % de fiabilité.
- **IssueSync, retirées parce que le code les contredit** : empreinte ou signature pour repérer les doublons
  (il compare le titre exact), API GraphQL (il utilise REST), Commander (il utilise yargs), fidélité de 100 %,
  respect des limites de débit de GitHub.
- **Masquées jusqu'à confirmation**, car présentes seulement dans le CV en texte et absentes des PDF :
  plus de 50 M$ de demandes traitées, 40 % de performance gagnée, 98 % de clients satisfaits, plus de
  20 applications.
- Le titre « Technology Architect » devient « Software engineer and solution architect », qui suit le
  positionnement du brief. Les CV ne portent pas ce titre : à confirmer. **(proposé)**

La rédaction des textes manquants se fait avec Florentin, projet par projet : Claude pose les
questions, Florentin répond, Claude rédige dans les deux langues, Florentin valide.

## 10. Langues et adresses

- Anglais par défaut. `/` redirige selon la langue du navigateur, sinon vers `/en`.
- Mêmes chemins dans les deux langues, comme le recommande le brief : `/en/work` et `/fr/work`. Les
  chemins traduits actuels (`/fr/travaux`) n'ont jamais été en production : ils disparaissent.
- Redirections permanentes des adresses du site en ligne, qui est en anglais par défaut : `/about` et
  `/resume` vers `/en/about`, `/projects` vers `/en/work`, `/contact` vers `/en/contact`. `/blog` et
  ses articles vont vers `/en`, **provisoirement**, tant qu'Insights n'existe pas. `/admin` répond
  toujours 410.
- Le changement de langue garde la page courante.
- Titre, description, adresse de référence, `hreflang` et image de partage propres à chaque page et à
  chaque langue. Sitemap et données structurées mis à jour.

## 11. Accessibilité

- Un seul `h1` par page. Les lettres doublées du titre sont masquées aux lecteurs d'écran, qui lisent
  la phrase entière une fois.
- Tout est utilisable au clavier, avec un contour de focus visible (vert acide).
- Les textes de la scène épinglée sont dans la page dans l'ordre de lecture, jamais créés par script.
- Cibles tactiles de 44 px minimum. Aucun débordement horizontal de 320 à 1920 px.
- Chaque composant shadcn garde son comportement d'origine ; seule son apparence change.

## 12. Vérification

Terminé veut dire :

1. les critères d'acceptation du brief (§14) sont remplis ;
2. les tests automatiques passent : langues, redirections, aperçu (souris, clavier, bouton Retour,
   sans JavaScript), menu, formulaire (succès, échec, clé absente), mouvement réduit, absence de
   débordement aux largeurs 320, 375, 768, 1024, 1440 et 1920 ;
3. les tests de l'ancien style (couleurs, thème clair, chemins traduits) sont réécrits pour les
   nouvelles décisions, pas supprimés ;
4. Lighthouse est mesuré sur la version de production, en local puis en ligne le jour de la mise en production
   (les aperçus Vercel demandent une connexion que l'outil n'a pas), et les résultats réels sont donnés à Florentin ;
5. **la fluidité est observée sur un vrai téléphone Android.** Elle ne l'a pas encore été : seules les
   maquettes ont été mesurées, sur ordinateur (§6) ;
6. un message de test envoyé depuis l'aperçu en ligne arrive dans la boîte de Florentin ;
7. chaque page est regardée à l'écran, dans les deux langues, et comparée à une image de référence à
   chaque changement (tests visuels Playwright, animation figée) ;
8. un rapport technique final donne ce qui a été construit, les mesures réelles, les limites connues et
   ce qui reste à faire. Une construction réussie ne suffit jamais à déclarer le projet terminé.

## 13. Phases et validations

Chaque phase se termine par une présentation à Florentin. La suivante attend son accord.

| Phase                    | Ce qui est livré                                                                                                                                       | État                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| 1. Direction créative    | Recherche, planche de références, trois directions rendues, recommandation                                                                             | Validée, « Le fil » |
| 2. Système de design     | Planche à l'écran : couleurs, typographie, espacements, grille, bords, boutons, navigation, cartes, champs et tous leurs états, règles d'accessibilité | Validée             |
| 3. Pages                 | Maquettes ordinateur et mobile : accueil entier, menu, aperçu, Work, une étude de cas, About, Expertise, Contact                                       | Validée             |
| 4. Mouvement             | Réglages et démonstrations : scène d'accueil, menu, aperçu, passage vers l'étude de cas, versions mobile et sans mouvement                             | Validée             |
| 5. Construction          | [Plan écrit](../plans/2026-12-12-refonte-le-fil.md), puis les cinq lots ci-dessous                                                                     | **Plan à valider**  |
| 6. Contrôle et livraison | Vérifications du §12, rapport technique, mise en production                                                                                            | Après accord        |

### Lots de la phase 5

Chaque lot est visible en ligne sur un aperçu Vercel et montré à Florentin avant le suivant.

1. **Socle** : Node, shadcn, couleurs, polices, langues et adresses, barre, menu, pied de page.
2. **Accueil** : version complète et immobile d'abord, puis le ruban et le scroll.
3. **Projets** : index, planches, aperçu, études de cas.
4. **Autres pages** : About, Expertise, Contact avec envoi réel.
5. **Finition** : référencement, images de partage, performance, téléphone réel.

La collecte des contenus avec Florentin commence dès la phase 2 : c'est elle qui risque le plus de
retarder la mise en ligne.

Au début de la phase 4, deux groupes de compétences ont été ajoutés dans `.claude/skills/` : les skills GSAP officiels
(`greensock/gsap-skills`, licence MIT) et ceux de DjaiFlow : `frontend-design`, `emil-design-eng`,
`animate`, `animation-performance`, `review-animations`, `improve-animations`,
`find-animation-opportunities`, `animation-vocabulary`, `apple-design`, `mobile-native`,
`pick-ui-library`, `prototype` et `break-ui`.

## 14. Laissé au constructeur

- Organisation des fichiers, noms des composants, découpage entre serveur et navigateur.
- Composants shadcn retenus et primitives sous-jacentes.
- Méthode d'allègement des polices, tant que le titre ne change pas de largeur au chargement.
- Courbes exactes du ruban et position des cinq faisceaux, tant que l'allure du prototype est
  conservée. Le réglage du prototype est le point de départ.

## 15. À confirmer par Florentin

Par ordre d'importance. Ces réponses bloquent des contenus, pas la phase 4.

| Question                                                                                                      | Tant qu'il n'y a pas de réponse                 |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Le parcours des maquettes (page About en ligne et PDF) est-il exact ? Quel Master, fini en 2025 ou en cours ? | Parcours des PDF, rien n'est publié             |
| Portrait : vraie photo, ou pas de portrait ?                                                                  | Pas de portrait                                 |
| Pour chaque projet montré : ton rôle exact, et as-tu le droit d'en parler (Ecobank, Artifice) ?               | Seul IssueSync est publiable                    |
| Quels projets au lancement ? DjaiFlow, FAYCE et FACAM sont-ils publiables ?                                   | IssueSync, SmartLoan, Univ-Check, Expo MIT 2023 |
| Quelle adresse reçoit les messages ? Le site en ligne et les CV n'affichent pas la même. Un nom de domaine ?  | Formulaire absent, lien e-mail seulement        |
| Afficher une disponibilité ?                                                                                  | Aucune mention                                  |
| Montrer les limites d'IssueSync dans son étude de cas ?                                                       | Montrées dans la maquette                       |
| Un projet ou un poste réel illustre-t-il l'infrastructure ?                                                   | Domaine affiché sans exemple                    |
| La certification DataCamp « Associate Data Scientist », présente dans un PDF, est-elle obtenue ?              | Pas affichée                                    |
