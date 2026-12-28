import { describe, expect, test } from 'vitest';
import { curve } from '#app/match/core/curve.ts';

const FLY = [
  [0.1, 0.0308],
  [0.25, 0.2094],
  [0.4, 0.5951],
  [0.55, 0.8316],
  [0.7, 0.9398],
  [0.9, 0.9946],
] as const;

describe('a timing curve', () => {
  test('is what browsers make of the same four numbers', () => {
    // Read from an animation in Chromium with `cubic-bezier(0.45, 0.05, 0.2, 1)`.
    const fly = curve(0.45, 0.05, 0.2, 1);
    for (const [time, way] of FLY) expect(fly(time)).toBeCloseTo(way, 3);
  });

  test('begins at the beginning, ends at the end, and is a straight line when it is told to be', () => {
    const line = curve(0, 0, 1, 1);
    for (const time of [0, 0.25, 0.5, 1]) expect(line(time)).toBeCloseTo(time, 3);
  });
});
