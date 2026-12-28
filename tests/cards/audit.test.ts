import { expect, test } from 'vitest';
import { CARDS, cardDb } from '#cards';
import { auditCard } from '#cards/audit.ts';

test('every card does what its text says, as far as that can be checked automatically', () => {
  const issues = CARDS.flatMap((card) =>
    auditCard(card, cardDb.script(card.id)).map((issue) => `${card.id} ${card.name}: ${issue}`),
  );
  expect(issues).toEqual([]);
}, 60_000);
