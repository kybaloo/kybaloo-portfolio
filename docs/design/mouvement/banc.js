/* Banc de mouvement : joue chaque interaction dans la vraie maquette, affichée dans un cadre. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nb = s => s.replace(/ ([?!:;»%])/g, ' $1').replace(/« /g, '« ').replace(/(\d) (ms|s|px|écrans?|ans)\b/g, '$1 $2');
for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('script')) w.currentNode.data = nb(w.currentNode.data);
const set = { demo: 'ouverture', rate: 1, size: innerWidth < 820 ? 'phone' : 'large', calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
const P = '../pages/pages-';

/* ---------- Les mouvements ---------- */
const DEMOS = [
  { id: 'ouverture', group: 0, name: 'L’ouverture', page: 'accueil', why: 'Les contours du titre sont là, puis les mots se remplissent pendant que le fil arrive. On lit la phrase avant de regarder la forme.',
    facts: [['Déclencheur', 'L’arrivée sur l’accueil'], ['Ce qui bouge', 'Remplissage des lettres par un masque, fondu des boutons, naissance du ruban'], ['Durée', 'Titre rempli en 1,6 s, quatre lignes décalées de 100 ms. Boutons dès 0,3 s'], ['Téléphone', 'Même séquence, 55 fils au lieu de 80'], ['Mouvement réduit', 'Titre déjà rempli, ruban immobile']],
    run: async c => { c.say('Les boutons répondent avant la fin.'); await c.wait(2400); c.say(c.calm ? 'Tout est en place dès la première image.' : 'Le ruban continue de respirer, et s’écarte un peu de la souris.'); } },
  { id: 'traversee', group: 0, name: 'La traversée', page: 'accueil', why: 'On avance dans l’emmêlement, les lignes du titre s’écartent, et les fils finissent rangés sous les cinq domaines. C’est ton métier en un seul geste.',
    facts: [['Déclencheur', 'Le défilement, dans les deux sens'], ['Ce qui bouge', 'La caméra dans le ruban, les lignes du titre, la phrase, puis les cinq rangées'], ['Longueur', '3,8 écrans sur ordinateur, 2,8 au téléphone'], ['Inertie', '0,6 s de retard au plus, 0,4 s au téléphone'], ['Mouvement réduit', 'Rien n’est épinglé : les trois parties se lisent l’une sous l’autre']],
    run: async c => { c.say('Je fais défiler à ta place.'); await c.wait(1300, 1); const h = c.w.innerHeight, end = c.calm ? c.top('.work') - h * .3 : h * (c.small ? 2.8 : 3.8); await c.scroll(0, end * .42, 3600); c.say('On est à l’intérieur du nœud.'); await c.wait(700, 1); await c.scroll(end * .42, end, 4600); c.say('Les fils se rangent : un faisceau par domaine.'); } },
  { id: 'demeler', group: 0, name: 'Démêler', page: 'accueil', why: 'Le même fil descend de ta méthode à ton parcours, puis souligne ton adresse. Sa pointe te suit pendant la lecture.',
    facts: [['Déclencheur', 'Le défilement, dans les deux sens'], ['Ce qui bouge', 'Le tracé du fil seulement. Les textes sont toujours là'], ['Réglage', 'La pointe reste aux trois quarts de l’écran, avec 130 ms de lissage'], ['Étapes', 'Un point s’allume en 320 ms quand le fil l’atteint'], ['Téléphone', 'Le fil passe dans la marge gauche, avec moins de brins'], ['Mouvement réduit', 'Fil entièrement dessiné']],
    run: async c => { const t = c.top('#run'), h = c.w.innerHeight; c.w.scrollTo(0, t - h * .55); c.say('Le fil entre emmêlé.'); await c.wait(900, 1); await c.scroll(t - h * .55, c.top('.past') - h * .3, 5200); c.say('Il se tend, et relie les expériences.'); await c.scroll(c.top('.past') - h * .3, c.top('.mail') - h * .45, 5600); c.say('Il finit en soulignant ton adresse.'); } },
  { id: 'annees', group: 0, name: 'Les années', page: 'about', why: 'Les années défilent, et chaque expérience s’allonge tant qu’elle dure. On voit tout de suite ce qui se chevauche et ce qui continue.',
    facts: [['Déclencheur', 'L’escalier entre à l’écran, une seule fois'], ['Ce qui bouge', 'La longueur des fils, puis leur nœud de fin'], ['Durée', '2,2 s pour toute la frise'], ['Téléphone', 'Même principe, escalier plus serré'], ['Mouvement réduit', 'Frise complète dès le départ']],
    run: async c => { c.say('Un curseur invisible traverse les années.'); const t = c.top('#stairs'); await c.scroll(0, t - c.w.innerHeight * (c.small ? .2 : .14), 900); await c.wait(2600); c.say('Le fil du haut reste ouvert : ce poste est en cours.'); } },
  { id: 'schema', group: 0, name: 'Le schéma', page: 'issuesync', why: 'Les liens se tracent dans l’ordre où l’outil travaille. Le schéma s’explique tout seul, sans légende à suivre.',
    facts: [['Déclencheur', 'Un tiers du schéma est visible, une seule fois'], ['Ce qui bouge', 'Les liens entre les étapes. Les boîtes et leurs noms sont déjà là'], ['Durée', '380 ms par lien, un départ toutes les 240 ms'], ['Téléphone', 'Le schéma devient vertical, même ordre'], ['Mouvement réduit', 'Schéma complet']],
    run: async c => { const a = c.small ? '#a2' : '#a1', b = c.small ? '#b2' : '#b1'; c.say('Les modules d’IssueSync, dans l’ordre des appels.'); c.w.scrollTo(0, c.top(a) - c.w.innerHeight * .25); await c.wait(3000); c.say('Puis le trajet d’une issue.'); await c.scroll(c.w.scrollY, c.top(b) - c.w.innerHeight * .3, 1100); await c.wait(2200); } },

  { id: 'menu', group: 1, name: 'Le menu', page: 'accueil', curve: 'panel', why: 'Un rideau vert descend, les mots montent. Si tu changes d’avis à mi-course, il repart de là où il est.',
    facts: [['Déclencheur', 'Le bouton Menu. Échap et Close le ferment'], ['Ouverture', 'Rideau 480 ms, mots décalés de 35 ms'], ['Fermeture', '280 ms'], ['Vers une page', 'Le rideau remonte et découvre la page choisie, 420 ms'], ['Mouvement réduit', 'Fondu de 160 ms']],
    run: async c => { await c.wait(1700, 1); c.say('J’ouvre.'); c.click('#open-menu'); await c.wait(1300); c.say('Je ferme.'); c.click('#menu [data-close]'); await c.wait(600); c.say('J’ouvre, et je change d’avis à mi-course.'); c.click('#open-menu'); await c.wait(130); c.click('#menu [data-close]'); await c.wait(800); c.say('Je choisis About.'); c.click('#open-menu'); await c.wait(1100); await c.go('#menu a[href*="about"]'); c.say(c.w.FIL_PASSE || c.calm ? 'Le rideau découvre la page.' : 'Ici la page change d’un coup : ce navigateur ne joue pas les passages entre pages. Dans Chrome, le rideau remonte.'); } },
  { id: 'apercu', group: 1, name: 'L’aperçu', page: 'work', curve: 'panel', why: 'Le résumé glisse par-dessus la liste, sans quitter la page. Au téléphone il monte du bas, et se renvoie d’un coup de pouce.',
    facts: [['Déclencheur', 'Un clic sur un projet'], ['Ouverture', '440 ms, depuis la droite ou depuis le bas'], ['Fermeture', '260 ms, le clavier revient sur le projet'], ['Au doigt', 'Tiré de 30 % de sa hauteur ou lancé à plus de 0,4 px par ms, il se ferme. Sinon il remonte en 320 ms'], ['Mouvement réduit', 'Fondu de 160 ms']],
    run: async c => {
      await c.wait(700, 1); c.say('J’ouvre un projet.'); c.click('[data-proj="univ-check"]'); await c.wait(1500);
      if (c.small) { c.say('Je tire un peu, il revient.'); await c.drag(90, 320, 90); await c.wait(900); c.say('Je le lance vers le bas, il se ferme.'); await c.drag(230, 190, 0); await c.wait(700); c.say('Ouvre un projet, et tire l’image vers le bas.'); }
      else { c.say('Je ferme, et je rouvre aussitôt.'); c.click('#sheet [data-close]'); await c.wait(700); c.click('[data-proj="va-hire"]'); await c.wait(1300); c.click('#sheet [data-close]'); await c.wait(500); c.say('Essaie : clique un projet, puis ferme avant la fin.'); }
    } },
  { id: 'etude', group: 1, name: 'Entrer dans l’étude', page: 'work', curve: 'inout', why: 'L’aperçu s’élargit jusqu’à devenir la couverture, et le nom du projet grandit avec lui. C’est le seul passage spectaculaire entre deux pages.',
    facts: [['Déclencheur', 'Le bouton View full case study'], ['Ce qui bouge', 'Le panneau, le nom, puis le ruban qui passe devant'], ['Durée', '620 ms'], ['Retour', 'Fondu de 200 ms, plus court que l’aller'], ['Technique', 'Passage natif du navigateur, sans bibliothèque. S’il manque, la page change simplement'], ['Mouvement réduit', 'Changement de page simple']],
    run: async c => { await c.wait(600, 1); c.say('J’ouvre IssueSync.'); c.click('[data-proj="issuesync"]'); await c.wait(1300); c.say('Je demande l’étude complète.'); await c.go('#sheet .acts .btn'); if (c.calm) return c.say('La page change simplement.'); if (c.w.FIL_PASSE) return c.say('L’aperçu est devenu la couverture.'); await c.wait(500, 1); c.film(); } },
  { id: 'filtres', group: 1, name: 'Les filtres', page: 'work', curve: 'inout', why: 'Les planches glissent à leur nouvelle place. On suit des yeux celles qui restent, au lieu de chercher ce qui a changé.',
    facts: [['Déclencheur', 'Un clic sur un filtre'], ['Planches qui restent', 'Déplacement en 420 ms'], ['Planches qui partent', 'Fondu de 160 ms'], ['Planches qui arrivent', 'Fondu de 260 ms'], ['Mouvement réduit', 'Changement immédiat']],
    run: async c => { c.w.scrollTo(0, c.small ? 220 : 130); await c.wait(900, 1); for (const [k, t] of [['platforms', 'Plateformes.'], ['software', 'Ingénierie logicielle.'], ['all', 'Retour à tous les projets.']]) { c.say(t); c.click(`#filter [data-k="${k}"]`); await c.wait(1500); } } },
  { id: 'survol', group: 1, name: 'Le survol', page: 'accueil', curve: 'out', why: 'Le nom s’avance, les autres s’effacent, et l’image suit la souris. Sans souris, rien de tout cela n’existe et rien ne manque.',
    facts: [['Déclencheur', 'La souris sur un projet'], ['Nom', 'Décalage de 18 px en 350 ms'], ['Image', 'Se découvre en 450 ms, suit la souris avec 0,5 s d’inertie'], ['Sortie', '180 ms'], ['Téléphone', 'Aucun survol : un appui ouvre l’aperçu'], ['Mouvement réduit', 'Les autres noms s’effacent, rien ne se déplace']],
    run: async c => { c.w.scrollTo(0, c.top('#list') - c.w.innerHeight * .3); await c.wait(500, 1); c.say(c.small ? 'Au téléphone, un appui ouvre l’aperçu. Essaie.' : 'À toi : passe la souris sur les projets.'); } },
  { id: 'message', group: 1, name: 'Le message', page: 'contact', curve: 'inout', why: 'Les quatre faisceaux partaient du nœud vers les quatre champs. Une fois le message envoyé, ils se rejoignent sur la confirmation.',
    facts: [['Déclencheur', 'La réponse du serveur'], ['Faisceaux', '720 ms'], ['Confirmation', 'Fondu et 10 px de montée, 320 ms'], ['Erreur', 'Même tracé, vers le message d’erreur. Le texte saisi est gardé'], ['Mouvement réduit', 'Tracé et message immédiats']],
    run: async c => { c.say('Je remplis avec des données d’essai. Rien ne part.'); for (const [id, v] of [['name', 'Nom d’essai'], ['email', 'nom@exemple.com'], ['subject', 'Un projet'], ['message', 'Bonjour, parlons-en.']]) { c.d.getElementById(id).value = v; await c.wait(260, 1); } c.w.scrollTo(0, c.small ? c.top('#send') - c.w.innerHeight * .75 : 0); c.say('J’envoie.'); c.click('#send'); await c.wait(1600, 1); c.say('Envoyé : les fils se rejoignent.'); await c.wait(1000); if (c.small) await c.scroll(c.w.scrollY, c.top('.note') - 220, 500); } }
];

/* ---------- Le cadre ---------- */
const stage = $('#stage'), film = $('#film'), W = { large: [1280, 800], phone: [390, 780] }; let frame = null, token = 0;
const fit = () => {
  const [w, h] = W[set.size], box = stage.clientWidth, tall = set.size === 'phone' ? Math.min(h, Math.max(520, innerHeight * .82)) : box * h / w, k = set.size === 'phone' ? tall / h : box / w;
  stage.style.height = tall + 'px'; if (frame) Object.assign(frame.style, { width: w + 'px', height: h + 'px', transform: `scale(${k}) translateX(-50%)` });
};
const say = t => $('#say').textContent = nb(t);

async function play() {
  const me = ++token, demo = DEMOS.find(d => d.id === set.demo), alive = () => { if (me !== token) throw 'stop'; };
  film.hidden = true; frame?.remove(); frame = document.createElement('iframe'); frame.title = 'Maquette, ' + demo.name; frame.name = `banc:${set.rate}:${set.calm ? 'calme' : ''}`; frame.src = `${P}${demo.page}.html`; stage.prepend(frame); fit(); say('Chargement de la maquette.');
  const loaded = () => new Promise(r => frame.addEventListener('load', r, { once: true }));
  const c = {
    calm: set.calm, small: set.size === 'phone', say: t => { alive(); say(t); },
    hook() {
      this.w = frame.contentWindow; this.d = frame.contentDocument; this.d.head.insertAdjacentHTML('beforeend', '<style>html{scrollbar-width:none}.lab{display:none}</style>'); this.w.addEventListener('keydown', e => e.isTrusted && take());
      for (const ev of ['wheel', 'pointerdown', 'touchstart']) this.w.addEventListener(ev, e => e.isTrusted && take(), { passive: true });
    },
    /* fixed : l'attente ne s'allonge pas au ralenti */
    wait: async (ms, fixed) => { await new Promise(r => setTimeout(r, fixed ? ms : ms / set.rate)); alive(); },
    top(s) { return this.d.querySelector(s).getBoundingClientRect().top + this.w.scrollY; },
    click(s) { alive(); this.d.querySelector(s).dispatchEvent(new this.w.MouseEvent('click', { bubbles: true, cancelable: true, view: this.w })); },
    async go(s) { const l = loaded(); this.click(s); await l; alive(); this.hook(); },
    scroll(a, b, ms) {
      const T = set.calm ? 500 : ms * (set.rate < 1 ? 2 : 1), q = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; let t0;
      return new Promise((ok, no) => { const f = n => { if (me !== token) return no('stop'); t0 ??= n; const t = Math.min(1, (n - t0) / T); this.w.scrollTo(0, a + (b - a) * q(t)); t < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
    },
    async drag(dist, ms, hold) {
      const el = this.d.querySelector('#sheet .shot'), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 40, ev = (n, d) => el.dispatchEvent(new this.w.PointerEvent(n, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y + d, bubbles: true, isPrimary: true }));
      ev('pointerdown', 0); const t0 = performance.now(), T = ms / Math.max(set.rate, .5); await new Promise(ok => { const f = () => { const t = Math.min(1, (performance.now() - t0) / T); ev('pointermove', dist * (hold ? 1 - (1 - t) ** 2 : t)); t < 1 ? requestAnimationFrame(f) : ok(); }; f(); });
      if (hold) for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, hold / 8)); ev('pointermove', dist); } ev('pointerup', dist); alive();
    },
    film() { alive(); film.src = ''; film.src = 'etude.webp'; film.hidden = false; say('Ce navigateur ne joue pas les passages entre pages. Voici le film pris dans Chrome, quatre fois plus lent.'); }
  };
  const take = () => { if (me !== token) return; token++; say('Tu as la main. Rejouer relance la démonstration.'); };
  try { await loaded(); alive(); c.hook(); await c.d.fonts.ready; await demo.run(c); } catch (e) { if (e !== 'stop') { console.error(e); say('La démonstration s’est arrêtée : ' + (e.message || e)); } }
}

/* ---------- Commandes ---------- */
const GROUPS = ['Le fil raconte', 'L’interface répond'];
$('#pick').innerHTML = GROUPS.map((g, i) => `<div><h2>${g}</h2><ul>${DEMOS.filter(d => d.group === i).map(d => `<li><button data-id="${d.id}" aria-pressed="false">${d.name}</button></li>`).join('')}</ul></div>`).join('');
const CURVE = { out: ['Réponse', 'cubic-bezier(0.23, 1, 0.32, 1)', [.23, 1, .32, 1], 'Survols, pressions, retours en place. Presque tout est fait dans le premier tiers.'], panel: ['Panneau', 'cubic-bezier(0.32, 0.72, 0, 1)', [.32, .72, 0, 1], 'Menu et aperçu : de grandes surfaces qui doivent se poser sans rebond.'], inout: ['Déplacement', 'cubic-bezier(0.77, 0, 0.175, 1)', [.77, 0, .175, 1], 'Ce qui est déjà à l’écran et change de place : planches, couverture, faisceaux.'] };
function paint() {
  const d = DEMOS.find(x => x.id === set.demo);
  $$('#pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === d.id)); $$('#rate button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === set.rate)); $$('#size button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === set.size)); $('#calm').setAttribute('aria-pressed', set.calm);
  const facts = d.curve ? [...d.facts.slice(0, -1), ['Courbe', CURVE[d.curve][0]], d.facts.at(-1)] : d.facts;
  $('#card').innerHTML = nb(`<div><h3>${d.name}</h3><p class="intro">${d.why}</p></div><dl class="facts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`);
}
const go = () => { paint(); play(); const r = $('.desk').getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({ top: r.bottom - innerHeight + 8, behavior: set.calm ? 'auto' : 'smooth' }); };
$('#pick').onclick = e => { const b = e.target.closest('button'); if (b) { set.demo = b.dataset.id; history.replaceState(null, '', '#' + set.demo); go(); } };
$('#again').onclick = play; $('#calm').onclick = () => { set.calm = !set.calm; go(); };
for (const k of ['rate', 'size']) $('#' + k).onclick = e => { const b = e.target.closest('button'); if (b) { set[k] = k === 'rate' ? +b.dataset.v : b.dataset.v; go(); } };
addEventListener('resize', fit);

/* ---------- Courbes : chacune est un fil, un point la parcourt ---------- */
$('#curves').innerHTML = nb(Object.entries(CURVE).map(([k, [n, css, [a, b, c, d], t]]) => `<div data-k="${k}"><svg viewBox="-6 -20 332 250" aria-hidden="true"><path d="M0 220H320" stroke="#29352D"/>${[-4, 0, 4].map(o => `<path d="M0 ${220 + o * .3}C${a * 320} ${220 - b * 220 + o} ${c * 320} ${220 - d * 220 + o} 320 ${o}" fill="none" stroke="${o ? '#3f8a70' : '#6CC3A2'}" stroke-width="${o ? 1.1 : 1.6}"/>`).join('')}<circle r="7" cx="0" cy="220" fill="#101512" stroke="#E9E8E0" stroke-width="2"/></svg><b>${n}</b><p>${t}</p><p><code>${css}</code></p></div>`).join(''));
const bez = ([a, b, c, d], x) => { let lo = 0, hi = 1, t = .5; const f = (p, q, t) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3; for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; f(a, c, t) < x ? lo = t : hi = t; } return f(b, d, t); };
let race = 0;
$('#race').onclick = () => { const me = ++race, t0 = performance.now(), T = 1600; const f = n => { if (me !== race) return; const x = set.calm ? 1 : Math.min(1, Math.max(0, (n - t0) / T)); $$('#curves > div').forEach(v => { const o = $('circle', v); o.setAttribute('cx', 320 * x); o.setAttribute('cy', 220 * (1 - bez(CURVE[v.dataset.k][2], x))); }); if (x < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };

if (DEMOS.some(d => '#' + d.id === location.hash)) set.demo = location.hash.slice(1);
document.fonts.ready.then(() => { paint(); play(); });
