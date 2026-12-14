/**
 * Programmes du ruban, portés de `docs/design/pages/fil-scene.js`. Seul ajout : `calm`.
 *
 * `thread(u, v)` place un point : `u` le long d'un fil, `v` d'un bord du ruban (-1) à
 * l'autre (1). Deux états s'y mêlent : le ruban, et cinq faisceaux tendus sous les
 * domaines. Ce qui passe derrière les lettres et ce qui passe devant est trié au pixel,
 * selon la profondeur : `side` vaut -1 sur le canvas de derrière, 1 sur celui de devant.
 *
 * T heure · F rangement, 0 à 1 · Z zoom · I naissance, 0 à 1 · asp largeur / hauteur ·
 * rot inclinaison · tw torsion · oy décalage vertical · M souris · R hauteur des lignes ·
 * Q place des phrases (centre, demi-taille) · C effacement derrière chacune, 0 à 1
 */
const COMMON = `#version 300 es
precision highp float;
uniform float T,F,Z,I,asp,rot,tw,oy; uniform vec2 M,C; uniform float R[5]; uniform vec4 Q[2];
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
  // Le ruban s'écarte sous la souris.
  vec2 d = r.xy - M; float g = exp(-dot(d,d)*7.);
  r.xy += d*g*.55; r.z += g*.12;
  // Rangé : cinq faisceaux de cinq traits.
  float li = (v*.5 + .5) * 4.9999;
  int b = int(floor(li));
  vec3 f = vec3(mix(-1.02, 1.02, u)*asp, R[b] + (floor(fract(li)*5.)/4. - .5)*.030, -.2);
  k = clamp(F*1.8 - u*.8, 0., 1.); k = k*k*(3. - 2.*k);
  p = mix(r, f, k);
}
// Le pli du ruban est presque blanc, et passe où il veut : derrière une phrase, tout
// s'éteint, puis revient en douceur.
float calm(vec2 p){
  float a = 1.;
  for (int i = 0; i < 2; i++) {
    vec2 d = max(abs(p - Q[i].xy) - Q[i].zw, 0.);
    a *= 1. - C[i]*(1. - smoothstep(0., .24, length(d)));
  }
  return a;
}`;

export const THREAD_VERTEX = `${COMMON}
in vec2 a; out float vz, va, ve, vk;
void main(){
  vec3 p; float k; thread(a.x, a.y, p, k);
  gl_Position = vec4(p.x/asp, p.y, 0., 1.);
  vz = p.z; vk = k;
  ve = smoothstep(.94, 1., abs(a.y));
  float ends = mix(smoothstep(0.,.05,a.x)*smoothstep(1.,.95,a.x), 1., k);
  va = ends * (1. - smoothstep(I*1.2 - .16, I*1.2, a.x)) * calm(p.xy);
}`;

/** `surf` > 0 : la surface sombre du ruban de devant, qui voile les lettres. */
export const THREAD_FRAGMENT = `#version 300 es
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

/** Points qui courent le long des fils ; un sur sept est acide. */
export const DOT_VERTEX = `${COMMON}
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
  va = smoothstep(0.,.04,u)*smoothstep(1.,.96,u) * (1. - smoothstep(I*1.2-.16, I*1.2, u)) * mix(1., step(.55, h(sd+9.)), k) * calm(p.xy);
}`;

export const DOT_FRAGMENT = `#version 300 es
precision highp float;
in float vz, va, vh; uniform float side, gain; out vec4 o;
void main(){
  float fr = smoothstep(-.05,.05,vz); float w = side>0. ? fr : 1.-fr;
  float d = length(gl_PointCoord - .5);
  float al = smoothstep(.5,.28,d) * va * w * .85 * gain;
  vec3 c = mix(vec3(.50,.86,.72), vec3(.84,1.,.345), vh);
  o = vec4(c*al, al);
}`;
