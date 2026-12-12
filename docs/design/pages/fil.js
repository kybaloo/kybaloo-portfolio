/* Maquettes « Le fil », phase 3 : langue, barre, menu, aperçu, pied de page, dessin des fils. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const FR = new URLSearchParams(location.search).has('fr');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still') || !!window.FIL_CALM;
const nb = s => s.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ');
const L = (en, fr) => FR ? nb(fr) : en;
const PAGE = document.body.dataset.page;
const MAIL = 'kybalooflo@gmail.com', LINKEDIN = 'https://linkedin.com/in/kybaloo', GITHUB = 'https://github.com/kybaloo';

if (FR) {
  document.documentElement.lang = 'fr';
  $$('[data-fr]').forEach(e => e.innerHTML = nb(e.dataset.fr));
  $$('[data-fr-label]').forEach(e => e.setAttribute('aria-label', nb(e.dataset.frLabel)));
}

document.documentElement.classList.toggle('calm', still);

/* ---------- Le fil : une seule géométrie, une graine par nom ---------- */
const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) ^ (h >>> 13)) >>> 0) / 4294967296; };
/* front: true ne garde que les portions du ruban qui passent devant les lettres */
function ribbon(name, w, h, { n = 46, amp = .3, front = false, edge = '#6CC3A2', core = '#3f8a70', gain = 1 } = {}) {
  const r = seed(name), a = r() * 6.28, b = r() * 6.28, f = .8 + r() * .7, tw = 1.1 + r() * 1.2, tilt = (r() - .5) * .5; let out = '';
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1) * 2 - 1, e = Math.abs(v); let d = '', pen = false;
    for (let k = 0; k <= 90; k++) {
      const u = k / 90, t = u * 6.28, q = a + u * 3.14 * tw;
      if (front && v * Math.sin(q) < .02) { pen = false; continue; }
      const y = .5 + tilt * (u - .5) + amp * .55 * Math.sin(b + t * f) + v * amp * Math.cos(q) + .03 * v * Math.sin(t * 2 + a);
      d += (pen ? 'L' : 'M') + (u * (w + 80) - 40).toFixed(1) + ' ' + (y * h).toFixed(1); pen = true;
    }
    if (d) out += `<path d="${d}" fill="none" stroke="${e > .93 ? edge : core}" stroke-opacity="${((.28 + e * .6) * gain).toFixed(2)}" stroke-width="1.1" vector-effect="non-scaling-stroke"/>`;
  }
  return out;
}
const ribbonSvg = (name, w = 640, h = 400, o) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${w}" height="${h}" fill="#101512"/>${ribbon(name, w, h, o)}</svg>`;
$$('svg[data-rib]').forEach(s => {
  const h = +(s.dataset.h || 560); s.setAttribute('viewBox', `0 0 1600 ${h}`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ribbon(s.dataset.rib, 1600, h, { n: innerWidth < 820 ? 40 : 66, amp: +(s.dataset.amp || .23), front: 'front' in s.dataset, ...(s.dataset.tone === 'forest' ? { edge: '#9FE3C8', core: '#6CC3A2', gain: .8 } : {}) });
});

/* ---------- Projets : seulement ce qui est vérifié dans le code, les CV ou en ligne ---------- */
const RIGHTS = 'À confirmer : ton rôle exact, et ton droit de parler de ce projet.';
const PROJECTS = [
  { id: 'smartloan', name: 'SmartLoan', group: 'finance', cat: ['Fintech and finance', 'Fintech et finance'], what: ['Loan request automation for bank staff', 'Automatisation des demandes de prêt du personnel'],
    lead: ['A web application that automates staff loan requests at Ecobank Togo.', 'Une application web qui automatise les demandes de prêt du personnel d’Ecobank Togo.'],
    role: ['.NET developer, front end and back end', 'Développeur .NET, interface et serveur'], stack: 'ASP.NET Core MVC, jQuery, SQL Server', check: RIGHTS },
  { id: 'issuesync', name: 'IssueSync', group: 'software', cat: ['Software engineering, open source', 'Ingénierie logicielle, open source'], what: ['Command line tool that syncs GitHub issues', 'Outil en ligne de commande qui synchronise les issues GitHub'], img: 'p-issue.webp',
    lead: ['A command line tool and Node.js library that lists GitHub issues and copies them from one repository to another.', 'Un outil en ligne de commande et une bibliothèque Node.js qui listent les issues GitHub et les copient d’un dépôt à un autre.'],
    problem: ['Moving issues between repositories by hand loses their labels and their discussion.', 'Déplacer des issues à la main fait perdre leurs labels et leur discussion.'],
    solution: ['One tool that copies them from the terminal or inside a CI workflow, and skips the ones already there.', 'Un seul outil les copie, depuis le terminal ou dans une chaîne d’intégration, et ignore celles qui existent déjà.'],
    role: ['Author and only contributor', 'Auteur et seul contributeur'], stack: 'Node.js, Octokit, yargs', page: 'pages-issuesync.html', live: 'https://www.npmjs.com/package/issuesync', liveName: ['View on npm', 'Voir sur npm'], code: 'https://github.com/kybaloo/issuesync' },
  { id: 'univ-check', name: 'Univ-Check', group: 'platforms', cat: ['Platforms', 'Plateformes'], what: ['Attendance tracking for universities', 'Suivi des présences à l’université'], img: 'p-univ.webp',
    lead: ['A web client for tracking attendance at a university, with roles, schedules and secure sign-in.', 'Une interface web pour suivre les présences à l’université, avec rôles, emplois du temps et connexion sécurisée.'],
    role: ['Frontend developer', 'Développeur frontend'], stack: 'Next.js, React, Tailwind CSS', code: 'https://github.com/kybaloo/attendance-management-ui', check: 'À confirmer : les noms et les chiffres visibles sur la capture sont-ils fictifs ?' },
  { id: 'expo-mit', name: 'Expo MIT 2023', group: 'platforms', cat: ['Platforms', 'Plateformes'], what: ['Website for the Made in Togo exhibition', 'Site de l’exposition Made in Togo'], img: 'p-expo.webp',
    lead: ['Website for the Made in Togo 2023 exhibition, built at Artifice Corporation.', 'Site de l’exposition Made in Togo 2023, réalisé chez Artifice Corporation.'],
    role: ['Full-stack developer', 'Développeur full-stack'], stack: 'Laravel, Livewire, Vue.js', live: 'https://expo.togopride.com', check: RIGHTS },
  { id: 'va-hire', name: 'VA-Hire', group: 'platforms', cat: ['Platforms', 'Plateformes'], what: ['Recruitment platform for IT professionals', 'Plateforme de recrutement de professionnels de l’IT'], img: 'p-vahire.webp',
    lead: ['A platform for recruiting IT professionals and managing their assignments.', 'Une plateforme de recrutement et de gestion de missions pour les professionnels de l’IT.'], stack: 'Node.js, Express, React, MongoDB', live: 'https://va-hire.vercel.app/', check: RIGHTS },
  { id: 'sapientia', name: 'Sapientia', group: 'platforms', cat: ['Platforms', 'Plateformes'], what: ['Back office for an online quiz game', 'Administration d’un jeu de quiz en ligne'], img: 'p-sapientia.webp',
    lead: ['The back office of an online quiz game: user management and activity monitoring.', 'L’administration d’un jeu de quiz en ligne : gestion des utilisateurs et suivi de l’activité.'], role: ['Frontend developer', 'Développeur frontend'], stack: 'Next.js', live: 'https://quiz-game-web-seven.vercel.app/', check: RIGHTS },
  { id: 'codarena', name: 'CodArena', group: 'platforms', cat: ['Platforms', 'Plateformes'], what: ['Management platform for a startup incubator', 'Plateforme de gestion d’un incubateur de startups'], img: 'p-coda.webp',
    lead: ['A web application for managing a startup incubator, built at Artifice Corporation.', 'Une application web de gestion d’un incubateur de startups, réalisée chez Artifice Corporation.'], role: ['Web developer', 'Développeur web'], stack: 'Laravel', live: 'http://codearena.ethiksolutions.com/', check: RIGHTS }
];
const T = v => Array.isArray(v) ? L(v[0], v[1]) : v;
const shot = (p, duo) => p.img ? `<span class="shot ${duo ? 'duo' : ''}"><img src="${p.img}" alt="${duo ? '' : L('Screenshot of ', 'Capture de ') + p.name}"></span>` : `<span class="shot">${ribbonSvg(p.name)}</span>`;

/* ---------- Barre, menu, aperçu, pied de page ---------- */
const NAV = [['accueil', 'pages-accueil.html', 'Home', 'Accueil'], ['work', 'pages-work.html', 'Work', 'Projets'], ['about', 'pages-about.html', 'About', 'À propos'], ['expertise', 'pages-expertise.html', 'Expertise', 'Expertise'], ['contact', 'pages-contact.html', 'Contact', 'Contact']];
const here = k => k === PAGE ? ' aria-current="page"' : '';
const langs = `<div class="lang"><a href="?${location.hash}" lang="en" hreflang="en" aria-label="English"${FR ? '' : ' aria-current="true"'}>EN</a><a href="?fr${location.hash}" lang="fr" hreflang="fr" aria-label="Français"${FR ? ' aria-current="true"' : ''}>FR</a></div>`;
const ext = 'target="_blank" rel="noopener"';

document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">${L('Skip to content', 'Aller au contenu')}</a>
<header class="bar"><a class="id" href="pages-accueil.html">Florentin Tchangai</a>
  <nav class="fold" aria-label="${L('Main', 'Principale')}">${NAV.map(([k, u, e, f]) => `<a href="${u}"${here(k)}><span>${L(e, f)}${k === PAGE ? '<i class="now"></i>' : ''}</span></a>`).join('')}</nav>
  <span class="fold clock">Lomé <span id="time"></span></span>${langs.replace('class="lang"', 'class="lang fold"')}
  <button class="btn ivory sm" id="open-menu" aria-haspopup="dialog">Menu</button></header>`);

document.body.insertAdjacentHTML('beforeend', `<footer class="foot"><div class="wrap">
  <div><b>Florentin Tchangai</b><p data-check="À confirmer : ce titre n’est pas dans tes CV.">${L('Software engineer and solution architect', 'Ingénieur logiciel et architecte de solutions')}<br>Lomé, Togo</p></div>
  <nav aria-label="${L('Footer', 'Pied de page')}">${NAV.map(([k, u, e, f]) => `<a href="${u}"${here(k)}>${L(e, f)}</a>`).join('')}</nav>
  <nav aria-label="${L('Elsewhere', 'Ailleurs')}"><a href="mailto:${MAIL}">Email</a><a href="${LINKEDIN}" ${ext}>LinkedIn</a><a href="${GITHUB}" ${ext}>GitHub</a><a href="#cv">${L('Download CV', 'Télécharger le CV')}</a></nav>
  ${langs}
  <div class="low"><span>© 2026 Florentin Tchangai</span><a class="tlink" href="#top"><span>${L('Back to top', 'Retour en haut')}</span></a></div></div></footer>
<div class="peek" id="peek" aria-hidden="true"></div><div class="veil" id="veil"></div>
<dialog class="menu" id="menu" aria-label="Menu"><div class="menu-in">
  <div class="menu-top"><span class="id">Florentin Tchangai</span><button class="btn ivory sm" data-close>${L('Close', 'Fermer')}</button></div>
  <ul>${NAV.map(([k, u, e, f]) => `<li><a href="${u}"${here(k)}>${L(e, f)}</a></li>`).join('')}</ul>
  <div class="menu-foot on-forest"><a class="tlink" href="mailto:${MAIL}"><span>Email</span></a><a class="tlink" href="${LINKEDIN}" ${ext}><span>LinkedIn</span></a><a class="tlink" href="${GITHUB}" ${ext}><span>GitHub</span></a><a class="tlink" href="#cv"><span>${L('Download CV', 'Télécharger le CV')}</span></a><span>Lomé, Togo</span>${langs}</div></div></dialog>
<dialog class="sheet" id="sheet" aria-labelledby="sheet-title"><button class="btn ivory sm close" data-close>${L('Close', 'Fermer')}</button><div id="sheet-body"></div></dialog>
<button class="lab" id="lab" aria-pressed="false"></button>`);

$$('[data-end]').forEach(e => { e.className = 'end on-forest'; e.innerHTML = `<svg class="rib" data-late></svg><div class="wrap"><h2 class="h-sec">${L('HAVE A CHALLENGE<br>IN <em>mind?</em>', 'VOUS AVEZ UN DÉFI<br>EN <em>tête ?</em>')}</h2><p class="intro">${L('Let’s turn your ideas into working solutions.', 'Transformons vos idées en solutions qui fonctionnent.')}</p><div class="acts"><a class="btn" href="pages-contact.html">${L('Send a message', 'Envoyer un message')}</a><a class="tlink" href="mailto:${MAIL}"><span>${MAIL}</span></a></div></div>`;
  const s = $('svg', e); s.setAttribute('viewBox', '0 0 1600 560'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ribbon('fin ' + PAGE, 1600, 560, { n: 50, amp: .22, edge: '#9FE3C8', core: '#6CC3A2', gain: .7 }); });

if (FR) $$('a[href^="pages-"]').forEach(a => { const [u, h] = a.getAttribute('href').split('#'); a.href = u + '?fr' + (h ? '#' + h : ''); });

const tick = () => $('#time').textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lome', hour: '2-digit', minute: '2-digit' }).format(new Date());
tick(); setInterval(tick, 20000);
const bar = $('.bar'), fold = () => bar.classList.toggle('compact', scrollY > (PAGE === 'accueil' ? innerHeight * .25 : 48)); addEventListener('scroll', fold, { passive: true }); fold();

const PANEL = 'cubic-bezier(0.32, 0.72, 0, 1)', OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', INOUT = 'cubic-bezier(0.77, 0, 0.175, 1)', menu = $('#menu'), sheet = $('#sheet'), veil = $('#veil');
const lock = on => document.documentElement.style.overflow = on ? 'hidden' : '';
const play = (el, kf, o) => slow(el.animate(kf, { fill: 'both', ...o }));
/* Part toujours de l'état visible à l'écran : un mouvement interrompu repart d'où il est, sans saut */
function glide(el, from, to, o) {
  const run = el.getAnimations().filter(a => a.id === 'glide'), busy = run.some(a => a.playState === 'running') || o.live, cs = getComputedStyle(el), now = {};
  for (const k in to) now[k] = busy ? cs[k] : from[k]; const a = slow(el.animate([now, to], { fill: 'both', ...o })); a.id = 'glide'; run.forEach(r => r.cancel()); return a;
}
const settled = (a, f) => a.finished.then(f, () => {});
/* Petits mouvements calculés image par image (fils du parcours, du contact) */
const ease = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
function tween(ms, step) { if (still) { step(1); return () => {}; } let t = 0, last, id; const f = n => { t += last ? (n - last) * (window.FIL_RATE || 1) : 0; last = n; step(Math.min(1, t / ms)); if (t < ms) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }
const seen = (el, f, at = .25) => { if (still) return f(); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); f(); } }, { threshold: at }); o.observe(el); };

let hidePeek = () => {};
const phone = () => innerWidth < 820, side = () => phone() ? 'translateY(100%)' : 'translateX(100%)';
const FADE = { duration: 160, easing: 'ease' };
$('#open-menu').onclick = () => {
  menu.showModal(); lock(true); if (still) return glide(menu, { opacity: 0 }, { opacity: 1 }, FADE);
  glide(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, { duration: 480, easing: PANEL });
  $$('li a', menu).forEach((a, i) => play(a, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 480, delay: 90 + i * 35, easing: OUT }));
  play($('.menu-foot', menu), [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 320, easing: 'ease' });
};
const shutMenu = () => { menu.close(); lock(false); };
const closeMenu = () => settled(still ? glide(menu, { opacity: 1 }, { opacity: 0 }, FADE) : glide(menu, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)' }, { duration: 280, easing: PANEL }), shutMenu);
$('[data-close]', menu).onclick = closeMenu; menu.addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });

function openSheet(p) {
  const row = (en, fr, v) => v ? `<div><dt>${L(en, fr)}</dt><dd>${T(v)}</dd></div>` : '';
  const acts = [p.page && `<a class="btn" href="${p.page}${FR ? '?fr' : ''}">${L('View full case study', 'Lire l’étude de cas')}</a>`, p.live && `<a class="tlink" ${ext} href="${p.live}"><span>${p.liveName ? T(p.liveName) : L('Visit live project', 'Voir le site')}</span></a>`, p.code && `<a class="tlink" ${ext} href="${p.code}"><span>${L('Source on GitHub', 'Code sur GitHub')}</span></a>`].filter(Boolean).join('');
  $('#sheet-body').innerHTML = `<span class="grab" aria-hidden="true"></span>${shot(p)}<div class="sheet-in"><h2 id="sheet-title">${p.name}</h2><p class="cat">${T(p.cat)}</p><p class="intro">${T(p.lead)}</p>
    <dl class="facts"${p.check ? ` data-check="${p.check}"` : ''}>${row('Business problem', 'Problème', p.problem)}${row('Solution', 'Solution', p.solution)}${row('My role', 'Mon rôle', p.role)}${row('Technologies', 'Technologies', p.stack)}</dl>
    ${p.page ? '' : '<p class="only-notes" style="margin-top:24px">Le bouton « View full case study » apparaîtra quand l’étude de cas sera écrite avec toi.</p>'}${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
  sheet.showModal(); sheet.scrollTop = 0; lock(true); hidePeek();
  if (still) glide(sheet, { opacity: 0 }, { opacity: 1 }, FADE); else glide(sheet, { transform: side() }, { transform: 'translate(0px, 0px)' }, { duration: 440, easing: PANEL });
  glide(veil, { opacity: 0 }, { opacity: 1 }, { duration: 240, easing: 'ease' });
}
const closeSheet = (o = {}) => {
  settled(still ? glide(sheet, { opacity: 1 }, { opacity: 0 }, FADE) : glide(sheet, { transform: 'translate(0px, 0px)' }, { transform: side() }, { duration: 260, easing: PANEL, ...o }), () => { sheet.close(); lock(false); });
  glide(veil, { opacity: 1 }, { opacity: 0 }, { duration: 200, easing: 'ease', live: o.live });
};
$('[data-close]', sheet).onclick = () => closeSheet(); sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click', e => { if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientX < r.left || e.clientY < r.top) closeSheet(); } });
/* Mobile : la feuille se tire vers le bas depuis son image, au doigt. Un geste vif suffit, sinon elle revient */
let drag = null;
sheet.addEventListener('pointerdown', e => {
  if (!phone() || drag || !e.target.closest('.shot, .grab') || sheet.scrollTop > 0) return;
  drag = { id: e.pointerId, y: e.clientY, t: performance.now(), d: 0, v: 0, py: e.clientY }; try { sheet.setPointerCapture(e.pointerId); } catch { /* geste rejoué par la planche */ } sheet.getAnimations().filter(a => a.id === 'glide').forEach(a => a.finish());
});
sheet.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const n = performance.now(), dy = e.clientY - drag.y;
  drag.v = .7 * drag.v + .3 * (e.clientY - drag.py) / Math.max(1, n - drag.t); drag.t = n; drag.py = e.clientY; drag.d = dy < 0 ? dy / 8 : dy;
  sheet.getAnimations().forEach(a => a.id === 'glide' && a.cancel()); veil.getAnimations().forEach(a => a.cancel());
  sheet.style.transform = `translate(0px, ${drag.d}px)`; veil.style.opacity = Math.max(0, 1 - drag.d / sheet.offsetHeight);
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag.d, v = performance.now() - drag.t > 90 ? 0 : drag.v; drag = null; if (!d) return;
  const out = d > sheet.offsetHeight * .3 || v > .4;
  if (out) closeSheet({ live: true, duration: Math.max(140, Math.min(260, (sheet.offsetHeight - d) / Math.max(v, 1.6))) });
  else { glide(sheet, {}, { transform: 'translate(0px, 0px)' }, { live: true, duration: 320, easing: OUT }); glide(veil, {}, { opacity: 1 }, { live: true, duration: 200, easing: 'ease' }); }
  sheet.style.transform = ''; veil.style.opacity = '';
};
sheet.addEventListener('pointerup', drop); sheet.addEventListener('pointercancel', drop);

/* Passages entre pages : le navigateur fait le lien, sans bibliothèque. Sans prise en charge, la page change simplement */
const vtn = (el, n) => el && (el.style.viewTransitionName = n);
addEventListener('pageswap', e => {
  if (!e.viewTransition) return; for (const k of ['ready', 'finished']) e.viewTransition[k].catch(() => {});
  if (menu.open) { vtn(menu, 'rideau'); sessionStorage.fil = 'rideau'; }
  else if (sheet.open) { vtn($('.cover'), 'none'); vtn($('.cover h1'), 'none'); vtn(sheet, 'couverture'); vtn($('#sheet-title'), 'nom'); sessionStorage.fil = 'etude'; }
  else sessionStorage.fil = PAGE === 'case' ? 'retour' : 'page';
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-proj]'); if (b && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openSheet(PROJECTS.find(p => p.id === b.dataset.proj)); }
  const a = e.target.closest('a[href="#cv"], a[href="#top"]'); if (a) { e.preventDefault(); if (a.hash === '#top') scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); }
});

/* Points à confirmer : visibles à la demande, jamais dans le site */
const lab = $('#lab'), count = () => lab.textContent = `Points à confirmer (${$$('[data-check], .only-notes').length})`;
lab.onclick = () => { lab.setAttribute('aria-pressed', document.documentElement.classList.toggle('notes')); dispatchEvent(new Event('resize')); }; count(); addEventListener('load', count);
