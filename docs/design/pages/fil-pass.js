/* Chargé dans l'en-tête, avant le premier affichage : dit au navigateur quel passage jouer. */
/* Ralenti de la planche de mouvement : 1 = vitesse réelle. Réservé aux maquettes, rien de ceci n'ira sur le site. */
const BANC = window.name.startsWith('banc') ? window.name.split(':') : [];
window.FIL_RATE = +(BANC[1] || 1); window.FIL_CALM = BANC[2] === 'calme';
const slow = a => { if (a && window.FIL_RATE !== 1) a.playbackRate = window.FIL_RATE; return a; };
addEventListener('transitionrun', e => e.target.getAnimations().forEach(slow));
const slowPass = t => t && t.ready.then(() => document.documentElement.getAnimations({ subtree: true }).filter(a => a.effect.pseudoElement && a.effect.pseudoElement.startsWith('::view')).forEach(slow), () => {});
addEventListener('pagereveal', e => {
  window.FIL_PASSE = !!e.viewTransition;
  const t = e.viewTransition, g = id => document.getElementById(id), clear = () => ['menu', 'sheet', 'sheet-title'].forEach(id => { const x = g(id); if (x) x.style.viewTransitionName = ''; });
  /* Retour arrière : la page revient telle qu'on l'a quittée ; le menu, lui, ne se rouvre pas */
  const m = g('menu'); if (m && m.open) { m.close(); m.style.viewTransitionName = ''; document.documentElement.style.overflow = ''; }
  if (!t) return clear();
  if (t.types) t.types.add(sessionStorage.fil || 'page');
  slowPass(t);
  t.finished.then(clear, clear);
});
