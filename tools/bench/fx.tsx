/**
 * Shows the shapes of `src/app/fx` one by one: every row is a shape, every column a later moment of its life.
 * `?fx=shapes`
 */
import { useEffect, useRef } from 'react';
import { FxCanvas } from '#app/fx/canvas.ts';
import { SHAPES, type Shape } from '#app/fx/shapes.ts';
import type { Spec } from '#app/fx/sprites.ts';

const AGES = [0.05, 0.15, 0.3, 0.5, 0.7, 0.88];
const CELL = 176;
const LOOKS: Partial<Record<Shape, Partial<Spec>>> = {
  glow: { tune: [1] },
  spark: { h: 14, turn: -0.4 },
  wave: { tune: [0.1, 0.075, 0.9] },
  rays: { tune: [0.06, 11, 2.4] },
  seal: { tune: [0.45, 1.3, 1.2], rise: 0 },
  slash: { h: 84, tune: [0.8, 0.42, 0.3], turn: -0.5, rise: 0 },
  shield: { tune: [15, 1.5] },
  smoke: { color: [0.3, 0.3, 0.36] },
  shard: { w: 60, tune: [5] },
  pillar: { w: 90, tune: [6, 3] },
  burn: { w: 100, h: 146, rise: 0 },
};

export function FxBench() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shapes = Object.keys(SHAPES) as Shape[];
  useEffect(() => {
    const fx = new FxCanvas(canvas.current!, () => 1);
    const LIFE = 1e7;
    setTimeout(() => {
      for (const [row, shape] of shapes.entries())
        for (const [column, age] of AGES.entries())
          fx.front({
            shape,
            x: (Math.floor(row / 7) * AGES.length + column + 0.5) * CELL,
            y: ((row % 7) + 0.5) * CELL,
            w: CELL * 0.94,
            color: row % 3 === 0 ? [1, 0.35, 0.3] : row % 3 === 1 ? [0.29, 0.58, 1] : [0.96, 0.72, 0.23],
            life: LIFE,
            delay: -age * LIFE,
            ...LOOKS[shape],
          });
    }, 60);
    return () => fx.dispose();
  }, [shapes]);
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(#10151f, #1a0508)' }}>
      {shapes.map((shape, row) => (
        <span
          key={shape}
          style={{
            position: 'absolute',
            left: Math.floor(row / 7) * AGES.length * CELL + 4,
            top: (row % 7) * CELL,
          }}
        >
          {shape}
        </span>
      ))}
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    </div>
  );
}
