/** Draws sprites on a canvas that lies over the page, and only works while there is something to see. */
import { FRAGMENT, VERTEX } from './shapes.ts';
import { type Spec, Sprites, STRIDE } from './sprites.ts';

const MOST = 1400;
/** Light is soft: more pixels than this would cost a lot and show nothing. */
const SHARPEST = 1.5;
/** Where frames are late nevertheless, it makes do with fewer and fewer, but not with less than this. */
const COARSEST = 0.5;
/** Milliseconds from frame to frame, on average over a few of them, that count as late. */
const LATE = 26;
const LARGEST = 1920;
/** Milliseconds without a frame that mean the page was in the background. */
const PAUSE = 1500;

/** Something that goes on for a while, such as sparks that trail behind a card. */
interface Stream {
  left: number;
  total: number;
  each: (part: number, ms: number) => void;
}

/** Where light can be put: behind whatever is shown large, or in front of it. */
export interface Stage {
  behind(...specs: Spec[]): void;
  front(...specs: Spec[]): void;
  /** Calls `each` in every frame for this many milliseconds, with how far it has got from 0 to 1. */
  during(ms: number, each: (part: number, ms: number) => void): void;
}

/** One canvas. On its own it is a stage where everything is on the same layer. */
export class FxCanvas implements Stage {
  private readonly canvas: HTMLCanvasElement;
  private readonly speed: () => number;
  private readonly sprites = new Sprites(MOST);
  private streams: Stream[] = [];
  private gl: WebGL2RenderingContext | null = null;
  private view: WebGLUniformLocation | null = null;
  private readonly watcher: ResizeObserver;
  private frame = 0;
  private last = 0;
  private sharpness = SHARPEST;
  /** The average time between frames lately. */
  private pace = 0;

  /** `speed` is how many times faster than normal time passes. */
  constructor(canvas: HTMLCanvasElement, speed: () => number) {
    this.canvas = canvas;
    this.speed = speed;
    this.prepare();
    this.watcher = new ResizeObserver(() => this.fit());
    this.watcher.observe(canvas);
    // Phones take the graphics chip away from pages in the background and give it back later.
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
  }
  private readonly lost = (e: Event): void => {
    e.preventDefault();
    this.gl = null;
    this.sprites.clear();
    this.streams = [];
    // Browsers paint a canvas white that has lost its picture.
    this.canvas.hidden = true;
  };
  private readonly restored = (): void => this.prepare();

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.canvas.removeEventListener('webglcontextrestored', this.restored);
    // The canvas may be used again, so it keeps its connection to the graphics chip and only gives back the memory.
    if (this.gl) this.canvas.width = this.canvas.height = 0;
    this.gl = null;
  }

  front(...specs: Spec[]): void {
    if (!this.gl) return;
    for (const spec of specs) this.sprites.add(spec);
    this.wake();
  }
  behind(...specs: Spec[]): void {
    this.front(...specs);
  }
  during(total: number, each: Stream['each']): void {
    if (!this.gl) return;
    this.streams.push({ left: total, total, each });
    this.wake();
  }

  private wake(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.pace = 0;
    this.frame = requestAnimationFrame(this.draw);
  }
  private readonly draw = (now: number): void => {
    const { gl, sprites } = this;
    if (!gl) {
      this.frame = 0;
      return;
    }
    // Light keeps pace with the cards even if frames are dropped. After a real pause it goes on from where it was.
    const passed = Math.max(0, now - this.last);
    const ms = (passed > PAUSE ? 16 : passed) * this.speed();
    this.last = now;
    this.keepUp(passed);
    this.streams = this.streams.filter((stream) => {
      stream.left -= ms;
      stream.each(Math.min(1, 1 - stream.left / stream.total), ms);
      return stream.left > 0;
    });
    const n = sprites.advance(ms);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprites.data, 0, n * STRIDE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    // Only here, once everything is done: a stream adds sprites while it is drawn, and must not call for another frame.
    this.frame = sprites.size || this.streams.length ? requestAnimationFrame(this.draw) : 0;
  };

  /**
   * Draws more coarsely once frames have been late for a while. It stays that way: the device will be no faster later.
   */
  private keepUp(passed: number): void {
    this.pace += (Math.min(passed, 2 * LATE) - this.pace) / 16;
    if (this.pace < LATE || this.sharpness <= COARSEST) return;
    this.sharpness = Math.max(COARSEST, this.sharpness / 2);
    this.pace = 0;
    this.fit();
  }

  private fit(): void {
    const { canvas, gl, view } = this;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!gl || !w || !h) return;
    const scale = Math.min(window.devicePixelRatio, this.sharpness, LARGEST / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(view, w, h);
  }

  private prepare(): void {
    const gl = this.canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
    });
    const program = gl && !gl.isContextLost() && link(gl);
    this.canvas.hidden = !program;
    if (!gl || !program) return;
    // biome-ignore lint/correctness/useHookAtTopLevel: this is WebGL, not React
    gl.useProgram(program);
    this.view = gl.getUniformLocation(program, 'view');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.sprites.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.gl = gl;
    this.fit();
    // The first drawing takes many times as long as any other, because only then is the program made ready. It had
    // better be one that nobody is waiting for: a sprite without any size.
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  }
}

/** `null` if the graphics chip cannot do it. The match goes on without fireworks then. */
function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (import.meta.env.DEV && !gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.error(gl.getShaderInfoLog(shader));
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}
