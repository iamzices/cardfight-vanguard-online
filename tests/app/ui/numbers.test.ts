import { describe, expect, test } from 'vitest';
import { amount, brief, signed } from '#app/ui/numbers.ts';
import { INFINITE } from '#engine/types.ts';

describe('numbers', () => {
  test('are written as on the cards, and shortened where nobody counts digits', () => {
    expect([amount(0), amount(13_000), amount(100_013_000)]).toEqual(['0', '13,000', '100M']);
    expect([brief(15_000), brief(12_500), brief(100_013_000)]).toEqual(['15', '12.5', '100M']);
    expect([signed(5000), signed(-5000)]).toEqual(['+5,000', '−5,000']);
  });
  test('are replaced by their sign where they are ∞', () => {
    expect([amount(INFINITE), brief(INFINITE), signed(INFINITE + 5000)]).toEqual(['∞', '∞', '+∞']);
  });
  test('can fall below zero, always with a real minus sign', () => {
    expect([amount(-2000), brief(-2000), signed(-2000)]).toEqual(['−2,000', '−2', '−2,000']);
    expect([amount(-12_000_000), signed(-12_000_000)]).toEqual(['−12M', '−12M']);
  });
});
