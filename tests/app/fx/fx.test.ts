import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FxCanvas } from '#app/fx/canvas.ts';
import { type Spec, Sprites, STRIDE } from '#app/fx/sprites.ts';

const SPEC: Spec = { shape: 'glow', x: 100, y: 50, w: 40, color: [1, 0.5, 0], life: 1000 };

describe('sprites', () => {
  test('wait, live and go', () => {
    const sprites = new Sprites(10);
    sprites.add({ ...SPEC, delay: 100 });
    expect([sprites.advance(50), sprites.size]).toEqual([0, 1]);
    expect(sprites.advance(100)).toBe(1);
    expect([...sprites.data.slice(0, 2)]).toEqual([100, 50]);
    expect([sprites.advance(1000), sprites.size]).toEqual([0, 0]);
  });
  test('fly, slow down and fall, or are drawn to a point and get there', () => {
    const sprites = new Sprites(10);
    sprites.add({ ...SPEC, vx: 100, drag: 0.5, pull: 200 });
    sprites.add({ ...SPEC, into: { x: 0, y: 0 } });
    for (let i = 0; i < 99; i++) sprites.advance(10);
    const [x, y] = sprites.data;
    expect(x).toBeGreaterThan(150);
    expect(x).toBeLessThan(200);
    expect(y).toBeGreaterThan(120);
    expect(sprites.data[STRIDE]).toBeLessThan(5);
  });
  test('make room for new ones when there are too many', () => {
    const sprites = new Sprites(3);
    for (let x = 0; x < 5; x++) sprites.add({ ...SPEC, x });
    expect(sprites.advance(1)).toBe(3);
    expect([0, 1, 2].map((n) => sprites.data[n * STRIDE])).toEqual([2, 3, 4]);
  });
});

describe('the canvas', () => {
  let frames: FrameRequestCallback[] = [];
  let draws = 0;
  /** How many sprites the last drawing had. */
  let drawn = 0;
  const next = (now: number): void => {
    for (const run of frames.splice(0)) run(now);
  };
  beforeEach(() => {
    frames = [];
    draws = 0;
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => frames.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  /** A graphics chip that agrees to everything, unless it has been taken away. */
  let taken = false;
  const chip = new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'drawArraysInstanced' ? draw : name === 'isContextLost' ? () => taken : () => ({}),
    },
  );
  const draw = (_mode: number, _first: number, _corners: number, sprites: number): void => {
    draws++;
    drawn = sprites;
  };
  const make = () => {
    const canvas = Object.assign(new EventTarget(), { getContext: () => chip, hidden: false });
    return { canvas, fx: new FxCanvas(canvas as unknown as HTMLCanvasElement, () => 1) };
  };

  test('draws once a frame, even while something trails sparks, and rests when there is nothing left', () => {
    const { fx } = make();
    expect(frames).toHaveLength(0);
    fx.during(200, () => fx.front({ ...SPEC, life: 100 }));
    const start = performance.now();
    for (let i = 1; i <= 30; i++) {
      expect(frames.length, `frame ${i}`).toBeLessThanOrEqual(1);
      next(start + i * 16);
    }
    expect(draws).toBeGreaterThan(12);
    expect(draws).toBeLessThan(25);
    expect(frames).toHaveLength(0);
    // And it starts again when there is something to see.
    fx.front(SPEC);
    expect(frames).toHaveLength(1);
  });

  test('hides while a phone has taken the graphics chip away, because it would be white, and comes back with it', () => {
    const { canvas, fx } = make();
    expect(canvas.hidden).toBe(false);
    fx.front(SPEC, SPEC);
    taken = true;
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    expect(canvas.hidden).toBe(true);
    next(performance.now());
    fx.front(SPEC);
    expect(frames).toHaveLength(0);
    taken = false;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(canvas.hidden).toBe(false);
    // What was shining before is over by now.
    fx.front(SPEC);
    next(performance.now());
    expect(drawn).toBe(1);
  });
});
