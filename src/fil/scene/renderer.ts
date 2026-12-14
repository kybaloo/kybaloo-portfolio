import {DOT_FRAGMENT, DOT_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX} from './shaders';

/** Ce que le récit, la souris et l'horloge font du ruban. */
export interface RibbonPose {
  /** Horloge du ruban, en secondes. */
  time: number;
  /** 0 : pas encore né ; 1 : tiré d'un bord à l'autre. */
  birth: number;
  /** 0 : le ruban ; 1 : cinq faisceaux tendus. */
  order: number;
  zoom: number;
  tilt: number;
  twist: number;
  /** Décalage vertical, en demi-écrans. */
  lift: number;
  /** Opacité de ce qui passe devant les lettres. */
  front: number;
  mouseX: number;
  mouseY: number;
  /** Hauteur des cinq lignes, de 1 (haut de la scène) à -1. */
  rows: Float32Array;
  /** Place des deux phrases, en demi-écrans : centre et demi-taille de chacune. */
  phrases: Float32Array;
  /** À quel point le ruban s'efface derrière elles, de 0 à 1. */
  calm: {pocket: number; beyond: number};
}

export interface RibbonSize {
  threads: number;
  /** Points par fil. */
  points: number;
  dots: number;
  /** Densité de pixels au plus. */
  density: number;
  /** Voile que le ruban de devant pose sur les lettres. */
  veil: number;
}

export interface Ribbon {
  resize(): void;
  draw(pose: RibbonPose, half: boolean): void;
  /** Lève une erreur si ce qui vient d'être dessiné n'a pas abouti. Lent : une seule fois. */
  verify(): void;
  destroy(): void;
}

const UNIFORMS = [
  'T',
  'F',
  'Z',
  'I',
  'asp',
  'rot',
  'tw',
  'oy',
  'M',
  'R',
  'Q',
  'C',
  'side',
  'gain',
  'surf',
  'dpr',
] as const;

/** Un fil sur quatre suffit à tendre la surface. */
const VEIL_STEP = 4;

/** Les fils, leur surface et les points : les mêmes pour les deux canvas. */
function geometry({threads, points, dots}: RibbonSize) {
  const vertices = new Float32Array(threads * points * 2);
  const lines = new Uint16Array(threads * (points - 1) * 2);
  const surface: number[] = [];
  for (let i = 0, n = 0; i < threads; i++) {
    for (let j = 0; j < points; j++) {
      vertices[n++] = j / (points - 1);
      vertices[n++] = (i / (threads - 1)) * 2 - 1;
      if (i % VEIL_STEP === 0 && j < points - 1) {
        const a = i * points + j;
        const b = Math.min(i + VEIL_STEP, threads - 1) * points + j;
        surface.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  // Les fils pairs d'abord : n'en dessiner que la moitié, c'est s'arrêter plus tôt.
  let n = 0;
  for (const odd of [0, 1]) {
    for (let i = odd; i < threads; i += 2) {
      for (let j = 0; j < points - 1; j++) {
        lines[n++] = i * points + j;
        lines[n++] = i * points + j + 1;
      }
    }
  }
  // Une suite fixe : les points sont toujours aux mêmes places.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const places = Float32Array.from({length: dots * 3}, (_, i) =>
    i % 3 === 1 ? random() * 2 - 1 : random(),
  );
  return {
    vertices,
    lines,
    half: Math.ceil(threads / 2) * (points - 1) * 2,
    surface: new Uint16Array(surface),
    places,
  };
}

/** Rend la main à la page : elle affiche et répond avant la suite. */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 8));

/** Lance un programme. Lire son résultat tout de suite bloquerait la page : voir `finish`. */
function launch(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const linked = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(linked, shader);
  }
  gl.linkProgram(linked);
  return linked;
}

function finish(gl: WebGL2RenderingContext, linked: WebGLProgram) {
  if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) {
    throw new Error(`Ruban : ${gl.getProgramInfoLog(linked)}`);
  }
  const uniforms = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(linked, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  return {linked, uniforms};
}

type Program = ReturnType<typeof finish>;

function attributes(
  gl: WebGL2RenderingContext,
  {linked}: Program,
  data: Float32Array,
  size: number,
  order?: Uint16Array,
) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const location = gl.getAttribLocation(linked, 'a');
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  if (order) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  }
  return array;
}

interface Layer extends Ribbon {
  /** Ses programmes sont prêts. Toujours vrai quand le navigateur ne sait pas le dire. */
  ready(): boolean;
  /** Pose le canvas dans la scène. Attend ses programmes s'ils ne sont pas prêts. */
  show(): void;
}

/** Un canvas pour la scène. Son style est dans `hero.module.css`. */
function createLayer(
  stage: HTMLElement,
  layer: 'back' | 'front',
  size: RibbonSize,
  shapes: ReturnType<typeof geometry>,
  onFailure: (reason: unknown) => void,
): Layer {
  const canvas = document.createElement('canvas');
  canvas.dataset.layer = layer;
  canvas.ariaHidden = 'true';
  const context = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('Ruban : WebGL 2 absent');
  const gl = context;
  // Prise maintenant : un contexte perdu ne la donne plus.
  const loser = gl.getExtension('WEBGL_lose_context');
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const side = layer === 'front' ? 1 : -1;

  const launchAll = () =>
    [launch(gl, THREAD_VERTEX, THREAD_FRAGMENT), launch(gl, DOT_VERTEX, DOT_FRAGMENT)] as const;
  const programs = launchAll();

  const build = (launched: typeof programs) => {
    const thread = finish(gl, launched[0]);
    const dot = finish(gl, launched[1]);
    gl.enable(gl.BLEND);
    return {
      thread,
      dot,
      lines: attributes(gl, thread, shapes.vertices, 2, shapes.lines),
      surface: attributes(gl, thread, shapes.vertices, 2, shapes.surface),
      dots: attributes(gl, dot, shapes.places, 3),
    };
  };

  let density = 1;
  const resize = () => {
    density = Math.min(devicePixelRatio || 1, size.density);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const prepare = ({linked, uniforms}: Program, pose: RibbonPose, gain: number) => {
    gl.useProgram(linked);
    gl.uniform1f(uniforms.T, pose.time);
    gl.uniform1f(uniforms.F, pose.order);
    gl.uniform1f(uniforms.Z, pose.zoom);
    gl.uniform1f(uniforms.I, pose.birth);
    gl.uniform1f(uniforms.asp, canvas.width / canvas.height);
    gl.uniform1f(uniforms.rot, pose.tilt);
    gl.uniform1f(uniforms.tw, pose.twist);
    gl.uniform1f(uniforms.oy, pose.lift);
    gl.uniform2f(uniforms.M, pose.mouseX, pose.mouseY);
    gl.uniform1fv(uniforms.R, pose.rows);
    gl.uniform4fv(uniforms.Q, pose.phrases);
    gl.uniform2f(uniforms.C, pose.calm.pocket, pose.calm.beyond);
    gl.uniform1f(uniforms.side, side);
    gl.uniform1f(uniforms.gain, gain);
  };

  let built: ReturnType<typeof build>;

  // Un téléphone reprend la carte graphique d'un onglet oublié, puis la rend.
  const onLost = (event: Event) => event.preventDefault();
  const onRestored = () => {
    try {
      built = build(launchAll());
      resize();
    } catch (error) {
      // Reperdu entre-temps, il sera rendu une autre fois.
      if (!gl.isContextLost()) onFailure(error);
    }
  };

  const destroy = () => {
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    // Sans cela, le navigateur garde la scène en mémoire et coupe le WebGL après une quinzaine.
    const release = () => loser?.loseContext();
    // Déjà perdu, il ne se libère pas : ce sera fait si le navigateur le rend.
    if (gl.isContextLost()) canvas.addEventListener('webglcontextrestored', release, {once: true});
    else release();
    canvas.remove();
  };

  return {
    ready: () =>
      !parallel ||
      programs.every((linked) => gl.getProgramParameter(linked, parallel.COMPLETION_STATUS_KHR)),
    show() {
      built = build(programs);
      stage.append(canvas);
      canvas.addEventListener('webglcontextlost', onLost);
      canvas.addEventListener('webglcontextrestored', onRestored);
    },
    resize,
    draw(pose, half) {
      if (gl.isContextLost()) return;
      const gain = layer === 'front' ? pose.front : 1;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const {thread, dot} = built;
      prepare(thread, pose, gain);
      if (layer === 'front' && pose.order < 1) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(thread.uniforms.surf, size.veil);
        gl.bindVertexArray(built.surface);
        gl.drawElements(gl.TRIANGLES, shapes.surface.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(thread.uniforms.surf, 0);
      gl.bindVertexArray(built.lines);
      gl.drawElements(gl.LINES, half ? shapes.half : shapes.lines.length, gl.UNSIGNED_SHORT, 0);

      prepare(dot, pose, gain);
      gl.uniform1f(dot.uniforms.dpr, density);
      gl.bindVertexArray(built.dots);
      gl.drawArrays(gl.POINTS, 0, size.dots);
    },
    verify() {
      const code = gl.getError();
      if (code !== gl.NO_ERROR || gl.isContextLost()) throw new Error(`Ruban : erreur ${code}`);
    },
    destroy,
  };
}

/**
 * Le ruban : deux canvas de même géométrie, de part et d'autre du titre. Il arrive quand la
 * carte graphique est prête, sans bloquer la page d'ici là, ou avant la prochaine image avec
 * `atOnce`. Lève une erreur, sans rien laisser
 * derrière lui, si l'appareil ne sait pas le dessiner. Appelle `onFailure` s'il ne sait plus le
 * refaire, après la perte puis le retour d'un contexte WebGL.
 */
export async function createRibbon(
  stage: HTMLElement,
  size: RibbonSize,
  onFailure: (reason: unknown) => void,
  atOnce: boolean,
): Promise<Ribbon> {
  const shapes = geometry(size);
  const layers: Layer[] = [];
  const destroy = () => layers.forEach((layer) => layer.destroy());
  try {
    for (const name of ['back', 'front'] as const) {
      layers.push(createLayer(stage, name, size, shapes, onFailure));
      if (!atOnce) await pause();
    }
    while (!atOnce && !layers.every((layer) => layer.ready())) await pause();
    layers.forEach((layer) => layer.show());
  } catch (error) {
    destroy();
    throw error;
  }
  return {
    resize: () => layers.forEach((layer) => layer.resize()),
    draw: (pose, half) => layers.forEach((layer) => layer.draw(pose, half)),
    verify: () => layers.forEach((layer) => layer.verify()),
    destroy,
  };
}
