/* Scène d'accueil : extraite du prototype v3 validé en phase 1. */
(() => {
/* ============================================================
   Le fil : un seul ruban de fils traverse toute la page.
   Deux canvas partagent la même géométrie : #back dessine ce qui
   passe derrière les lettres, #front ce qui passe devant.
   S.F (0 → 1) défait le ruban et range les fils sur cinq lignes.
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('still') || !!window.FIL_CALM;
const small = matchMedia('(max-width: 819px)').matches;
const LINES = small ? 55 : 80, SEG = small ? 170 : 280, DOTS = small ? 60 : 130;
const S = { I: reduce ? 1 : 0, F: 0, Z: 1, rot: .2, tw: 0, oy: small ? .27 : 0, front: 1, all: 1, mx: 9, my: 9 };
const rows = new Float32Array(5);
/* Garde-fou, compté en temps réel : deux secondes de suite au-dessus de 24 ms par image, et le ruban perd un fil sur deux ; si cela ne suffit pas, il se fige. Un à-coup isolé ne compte pas */
const guard = { half: false, frozen: false, from: 0, t0: 0, n: 0, bad: 0, fps: 0 };

const COMMON = `#version 300 es
precision highp float;
uniform float T,F,Z,I,asp,rot,tw,oy; uniform vec2 M; uniform float R[5];
void thread(float u, float v, out vec3 p, out float k){
  float wide = max(asp, 1.05);
  float s = u * 6.2831;
  float cy = .30*sin(s*.86 + .5 + T*.16) + .12*sin(s*1.9 - T*.21 + 1.2);
  float th = s*.92 + 1.05*sin(s*.62 + T*.13) + T*.11 + tw + .5;
  float w = .40 + .17*sin(s*1.25 + T*.10 + 2.1);
  vec3 r;
  r.x = mix(-1.45, 1.45, u)*wide + v*w*.42*sin(th*.7 + 1.);
  r.y = cy + v*w*cos(th);
  r.z = v*w*sin(th) + .20*sin(s*.7 + T*.12 + .8);
  float c = cos(rot), q = sin(rot);
  r.xy = mat2(c, q, -q, c) * r.xy;
  r.xy *= Z / (1. - r.z*.42); r.y += oy;
  vec2 d = r.xy - M; float g = exp(-dot(d,d)*7.);
  r.xy += d*g*.55; r.z += g*.12;
  // état rangé : cinq faisceaux
  float li = (v*.5 + .5) * 4.9999;
  int b = int(floor(li));
  vec3 f = vec3(mix(-1.02, 1.02, u)*asp, R[b] + (floor(fract(li)*5.)/4. - .5)*.030, -.2);
  k = clamp(F*1.8 - u*.8, 0., 1.); k = k*k*(3. - 2.*k);
  p = mix(r, f, k);
}`;
const LINE_VS = COMMON + `
in vec2 a; out float vz, va, ve, vk;
void main(){
  vec3 p; float k; thread(a.x, a.y, p, k);
  gl_Position = vec4(p.x/asp, p.y, 0., 1.);
  vz = p.z; vk = k;
  ve = smoothstep(.94, 1., abs(a.y));
  float ends = mix(smoothstep(0.,.05,a.x)*smoothstep(1.,.95,a.x), 1., k);
  va = ends * (1. - smoothstep(I*1.2 - .16, I*1.2, a.x));
}`;
const LINE_FS = `#version 300 es
precision highp float;
in float vz, va, ve, vk; uniform float side, gain, surf; out vec4 o;
void main(){
  float fr = smoothstep(-.05, .05, vz);
  float w = side > 0. ? fr : 1. - fr;
  if (surf > .5) { float s = va*w*(1.-vk)*surf*min(gain*2., 1.); o = vec4(vec3(.050,.115,.090)*s, s); return; }
  float depth = smoothstep(-.55, .5, vz);
  vec3 col = mix(vec3(.12,.42,.32), vec3(.42,.84,.68), depth);
  col = mix(col, vec3(.80,.95,.87), ve*.6);
  col = mix(col, vec3(.42,.76,.63), vk);
  float al = mix(mix(.24,.62,depth) + ve*.35, .20, vk) * va * w * gain;
  o = vec4(col*al, al);
}`;
const DOT_VS = COMMON + `
in vec3 a; uniform float dpr; out float vz, va, vh;
float h(float n){ return fract(sin(n*91.7)*4375.85); }
void main(){
  float u = fract(a.x + T*(.012 + .02*a.z));
  vec3 p; float k; thread(u, a.y, p, k);
  float sd = a.x*57. + a.z*13.;
  vec2 off = (vec2(h(sd), h(sd+3.)) - .5) * vec2(.35,.5) * h(sd+7.);
  p.xy += off*(1.-k)*Z;
  gl_Position = vec4(p.x/asp, p.y, 0., 1.);
  gl_PointSize = dpr * mix(1.5 + 3.5*h(sd+1.)*(1.+p.z), 5.5, k);
  vz = p.z; vh = step(.86, h(sd+5.));
  va = smoothstep(0.,.04,u)*smoothstep(1.,.96,u) * (1. - smoothstep(I*1.2-.16, I*1.2, u)) * mix(1., step(.55, h(sd+9.)), k);
}`;
const DOT_FS = `#version 300 es
precision highp float;
in float vz, va, vh; uniform float side, gain; out vec4 o;
void main(){
  float fr = smoothstep(-.05,.05,vz); float w = side>0. ? fr : 1.-fr;
  float d = length(gl_PointCoord - .5);
  float al = smoothstep(.5,.28,d) * va * w * .85 * gain;
  vec3 c = mix(vec3(.50,.86,.72), vec3(.84,1.,.345), vh);
  o = vec4(c*al, al);
}`;

function layer(id, side) {
  const cv = document.getElementById(id);
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(id, gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(id, gl.getProgramInfoLog(p));
    const u = {}; ['T','F','Z','I','asp','rot','tw','oy','M','R','side','gain','surf','dpr'].forEach(n => u[n] = gl.getUniformLocation(p, n));
    return { p, u };
  };
  const line = prog(LINE_VS, LINE_FS), dot = prog(DOT_VS, DOT_FS);

  const verts = new Float32Array(LINES * SEG * 2);
  const idx = new Uint16Array(LINES * (SEG - 1) * 2);
  const STEP = 4, sIdx = [];
  let m = 0; for (const odd of [0, 1]) for (let i = odd; i < LINES; i += 2) for (let j = 0; j < SEG - 1; j++) { idx[m++] = i * SEG + j; idx[m++] = i * SEG + j + 1; }
  const HALF = Math.ceil(LINES / 2) * (SEG - 1) * 2;
  for (let i = 0, n = 0; i < LINES; i++) for (let j = 0; j < SEG; j++) {
    verts[n++] = j / (SEG - 1); verts[n++] = i / (LINES - 1) * 2 - 1;
    if (i % STEP === 0 && j < SEG - 1) {
      const a = i * SEG + j, b = Math.min(i + STEP, LINES - 1) * SEG + j;
      sIdx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const dots = new Float32Array(DOTS * 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < DOTS; i++) { dots[i*3] = rnd(); dots[i*3+1] = rnd() * 2 - 1; dots[i*3+2] = rnd(); }

  const vao = (p, data, size, index) => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
    return v;
  };
  const vLine = vao(line.p, verts, 2, idx), vSurf = vao(line.p, verts, 2, new Uint16Array(sIdx)), vDot = vao(dot.p, dots, 3);
  gl.enable(gl.BLEND);

  let dpr = 1;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
  };
  const set = (o, t, gain) => {
    const u = o.u; gl.useProgram(o.p);
    gl.uniform1f(u.T, t); gl.uniform1f(u.F, S.F); gl.uniform1f(u.Z, S.Z); gl.uniform1f(u.I, S.I);
    gl.uniform1f(u.asp, cv.width / cv.height); gl.uniform1f(u.rot, S.rot); gl.uniform1f(u.tw, S.tw); gl.uniform1f(u.oy, S.oy);
    gl.uniform2f(u.M, S.mx, S.my); gl.uniform1fv(u.R, rows); gl.uniform1f(u.side, side); gl.uniform1f(u.gain, gain);
  };
  const draw = t => {
    const gain = S.all * (side > 0 ? S.front : 1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (gain < .004) return;
    set(line, t, gain);
    if (side > 0 && S.F < 1) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(line.u.surf, small ? .51 : .62);
      gl.bindVertexArray(vSurf); gl.drawElements(gl.TRIANGLES, sIdx.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(line.u.surf, 0);
    gl.bindVertexArray(vLine); gl.drawElements(gl.LINES, guard.half ? HALF : idx.length, gl.UNSIGNED_SHORT, 0);
    set(dot, t, gain); gl.uniform1f(dot.u.dpr, dpr);
    gl.bindVertexArray(vDot); gl.drawArrays(gl.POINTS, 0, DOTS);
  };
  return { size, draw };
}

const layers = [layer('back', -1), layer('front', 1)].filter(Boolean);
/* Sans WebGL 2 : le même ruban, dessiné une fois en SVG, derrière puis devant les lettres */
if (!layers.length) {
  document.documentElement.classList.add('nogl');
  for (const id of ['back', 'front']) document.getElementById(id).outerHTML = `<svg class="rib flat" id="${id}" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">${ribbon('accueil', 1600, 900, { n: small ? 40 : 66, amp: .2, front: id === 'front' })}</svg>`;
}
const stage = document.querySelector('.stage');
const rowEls = [...document.querySelectorAll('.row')];
function measure() {
  layers.forEach(l => l.size());
  const s = stage.getBoundingClientRect();
  rowEls.forEach((r, i) => { rows[i] = 1 - 2 * ((r.getBoundingClientRect().bottom - s.top) / s.height); });
}

/* Le dernier mot, tissé : contours SVG concentriques derrière un mot plein */
document.fonts.ready.then(() => document.querySelectorAll('.g em').forEach(em => {
  const w = em.cloneNode(true), t = em.textContent; em.classList.add('plain'); w.className = 'weave'; w.textContent = '';
  w.innerHTML = `<i style="display:inline-block;width:0;height:0"></i><span style="visibility:hidden">${t}</span>`;
  em.after(w);
  const was = document.documentElement.dataset.accent; document.documentElement.dataset.accent = 'threads';
  const y = w.firstChild.offsetTop / parseFloat(getComputedStyle(w).fontSize);
  document.documentElement.dataset.accent = was;
  const rings = [[.17, '#2c6b55'], [.158, 0], [.122, '#3f8a70'], [.11, 0], [.076, '#55a98a'], [.064, 0], [.034, '#6CC3A2'], [.022, 0]];
  w.insertAdjacentHTML('beforeend', `<svg aria-hidden="true">${rings.map(([x, c]) => `<text y="${y}em" fill="${c || '#101512'}" stroke="${c || '#101512'}" stroke-width="${x}em">${t}</text>`).join('')}<text y="${y}em" fill="#E9E8E0">${t}</text></svg>`);
}));

const T0 = 14;                       // pose de départ choisie
if (reduce || !window.gsap) {
  document.documentElement.classList.add('still');
  S.I = 1;
  const still = () => { layers.forEach(l => l.size()); layers.forEach(l => l.draw(T0)); };
  document.fonts.ready.then(still); addEventListener('resize', still);
} else {
  gsap.globalTimeline.timeScale(window.FIL_RATE || 1); gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });

  /* Rendu : en pause dès que la scène sort de l'écran */
  let live = true, clock = T0;
  new IntersectionObserver(([e]) => live = e.isIntersecting).observe(stage);
  gsap.ticker.add((_, dt) => {
    if (!live || document.hidden || !layers.length) { guard.from = 0; return; }
    const now = performance.now();
    if (!guard.from) { guard.from = now + 500; guard.n = guard.bad = 0; }
    else if (now > guard.from && !guard.frozen) {
      if (!guard.n++) guard.t0 = now; const d = now - guard.t0;
      if (d > 1000) {
        const ms = d / (guard.n - 1); guard.fps = Math.round(1000 / ms); guard.n = 0; guard.bad = ms > 24 ? guard.bad + 1 : 0;
        if (guard.bad > 1) { guard.half ? guard.frozen = true : guard.half = true; guard.from = now + 500; guard.bad = 0; }
      }
    }
    if (!guard.frozen) clock += Math.min(dt, 50) / 1000 * (window.FIL_RATE || 1);
    const still = guard.frozen && [S.F, S.Z, S.I, S.front].join() === guard.last; guard.last = [S.F, S.Z, S.I, S.front].join();
    if (!still) layers.forEach(l => l.draw(clock));
  });
  window.FIL_GUARD = guard;

  /* Le ruban s'écarte sous la souris */
  if (!small && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const mx = gsap.quickTo(S, 'mx', { duration: .7, ease: 'power3' }), my = gsap.quickTo(S, 'my', { duration: .7, ease: 'power3' });
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect(), a = r.width / r.height;
      const x = ((e.clientX - r.left) / r.width * 2 - 1) * a, y = 1 - (e.clientY - r.top) / r.height * 2;
      if (S.mx > 5) { S.mx = x; S.my = y; }
      mx(x); my(y);
    });
  }

  document.fonts.ready.then(() => {
    measure();

    /* Ouverture : le plan (contour), puis la construction (plein) */
    const clip = { on: 'inset(-20% -6% -30% -4%)', off: 'inset(-20% 102% -30% -4%)' };
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.ln .o', { opacity: 0, duration: .4, stagger: .05, ease: 'power2.out' }, 0)
      .to(S, { I: 1, duration: 2, ease: 'power2.inOut' }, 0)
      .to('.ln .f', { clipPath: clip.on, duration: 1, stagger: .1, ease: 'power3.inOut' }, .25)
      .from('.pocket > *', { opacity: 0, duration: .4, stagger: .06, ease: 'power2.out' }, .3);

    /* Défilement */
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: stage, start: 'top top', end: () => '+=' + innerHeight * (small ? 2.8 : 3.8), pin: true, scrub: small ? .4 : .6, invalidateOnRefresh: false, onRefresh: measure }
    });

    // 1 → 2 : la caméra entre dans le ruban, le titre redevient un plan
    tl.to('.pocket', { autoAlpha: 0, duration: 6 }, 1)
      .to(S, { Z: 2.1, rot: -.06, tw: 1.5, duration: 34, ease: 'sine.inOut' }, 0)
      .to('.l1', { xPercent: -38, duration: 26, ease: 'power1.in' }, 0)
      .to('.l2', { xPercent: 30, duration: 26, ease: 'power1.in' }, 0)
      .to('.l3', { xPercent: -26, duration: 26, ease: 'power1.in' }, 0)
      .to('.l4', { xPercent: 34, duration: 26, ease: 'power1.in' }, 0)
      .fromTo('.ln .g', { clipPath: 'inset(-20% -6% -30% -4%)' }, { clipPath: 'inset(-20% -6% -30% 104%)', duration: 13, stagger: 1.4 }, 4)
      .to('.hero', { scale: 1.22, duration: 26, ease: 'power1.in' }, 0)
      .to('.hero', { autoAlpha: 0, duration: 7 }, 19)
      .to(S, { front: .12, duration: 8 }, 19)

    // 2 : au-delà du code
      .set('.beyond', { visibility: 'visible' }, 25)
      .from('.beyond .w > span', { yPercent: 118, duration: 8, stagger: 2, ease: 'power3.out' }, 25)
      .from('.beyond p', { opacity: 0, y: 24, duration: 6, ease: 'power2.out' }, 33)
      .to('.beyond', { autoAlpha: 0, yPercent: -8, duration: 6, ease: 'power1.in' }, 50)

    // 3 : les fils se rangent sur cinq lignes
      .to(S, { F: 1, duration: 24, ease: 'sine.inOut' }, 48)
      .set('.domains', { visibility: 'visible' }, 56)
      .from('.row h3', { clipPath: 'inset(-10% 100% -20% 0)', duration: 8, stagger: 1.6, ease: 'power2.out' }, 58)
      .from('.row p', { opacity: 0, duration: 5, stagger: 1.6 }, 63)
      .to({}, { duration: 14 }, 78);

    if (!layers.length) { tl.to('.flat', { autoAlpha: 0, duration: 12 }, 12); gsap.from('.flat', { clipPath: 'inset(0 100% 0 0)', duration: 1.4, ease: 'power3.inOut' }); }

    ScrollTrigger.refresh();
  });
}
})();
