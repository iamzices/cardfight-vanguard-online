import { expect, test } from 'vitest';
import { CODE_LETTERS, newCode, readCode } from '#match/friends/code.ts';

test('codes are read however they were typed, and new ones can be', () => {
  for (let i = 0; i < 50; i++) {
    const code = newCode();
    expect(readCode(code)).toBe(code);
  }
  expect(readCode(' k7q-x2m ')).toBe('K7QX2M');
  for (const wrong of ['', 'K7QX2', 'K7QX2MM', 'K7QX20', 'K7QX2O', 'K7QX2I', 'ÄÖÜÄÖÜ', '../..'])
    expect(readCode(wrong)).toBeNull();
  expect(new Set(CODE_LETTERS).size).toBe(30);
});
