import { expect, test } from 'vitest';
import { DRIVE_NAMES } from '#app/match/core/words.ts';
import { findCard } from '#cards/pool.ts';

test('a grade 4 unit that is ridden like any other drives three times, just like a G unit', () => {
  const driveOf = (id: string): string | undefined => DRIVE_NAMES[findCard(id)!.drive!];
  const [OVERLORD, MAHAR_NIRVANA, MESSIAH] = ['D-BT02/001', 'D-BT04/002', 'D-SS04/017'];
  expect([OVERLORD, MAHAR_NIRVANA, MESSIAH].map(driveOf)).toEqual([
    'Twin drive',
    'Triple drive',
    'Triple drive',
  ]);
});
