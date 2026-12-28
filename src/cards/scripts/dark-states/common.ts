/** Wordings that several Dark States lines share. */
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';

/** "Look at the top card of your deck, and call it to (RC), or put it into soul". */
export const callOrSwallowTop = (c: Ctx): Flow<number[]> =>
  c.dig({
    look: 1,
    filter: { unit: true },
    into: 'call',
    others: 'soul',
    prompt: 'Call this card, or choose nothing to put it into your soul',
  });
