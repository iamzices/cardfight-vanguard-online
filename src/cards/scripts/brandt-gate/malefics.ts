import { auto, defineCards, when } from '#engine/abilities.ts';
import { soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { TriggerKind } from '#engine/types.ts';
import { moveFrom } from '../phrases.ts';

const MALEFICS: Filter = { has: 'Malefics' };
/** The set orders that the units of the ride line have become, each with a trigger as its gauge. */
const omens = (c: Query): number[] => c.orderZone({ ...MALEFICS, order: 'set' });
const iconsOf = (c: Query, uids: number[]): TriggerKind[] => [
  ...new Set(uids.flatMap((uid) => c.gaugesOf(uid)).flatMap((uid) => c.def(uid).trigger ?? [])),
];

/** "Put a "Malefics, …" from soul or drop into order zone". */
const omen = (name: string) =>
  moveFrom(
    `Put ${name.replace('Malefics, ', '')} into the order zone`,
    (c) => [...c.soul({ name }), ...c.drop({ name })],
    'order',
  );
/**
 * "That card is regarded as a set order until end of this fight. Search your deck, hand, or drop for up to one trigger
 * card, and put it face up as the gauge of the card put for this cost."
 */
function* fill(c: Ctx, drawsFrom: ('deck' | 'hand')[]): Flow {
  const [card] = c.paid.other;
  if (card === undefined) return;
  c.flag(card, 'countsAsSetOrder', 'fight');
  const [icon] = yield* c.choose(
    [...c.deck({ trigger: true }), ...c.hand({ trigger: true }), ...c.drop({ trigger: true })],
    { upTo: true, intent: 'gain', verb: 'Choose', prompt: `Choose a trigger for ${c.name(card)}` },
  );
  const from = icon === undefined ? null : c.card(icon).zone;
  if (icon !== undefined) c.toGauge(icon, 'Malefics', { of: card });
  c.shuffle();
  if (from && (drawsFrom as string[]).includes(from)) c.draw();
}

/** Malefics: bad omens gather in the order zone, and make triggers stronger. */
export default defineCards({
  // Malefics, Ominacrowg
  'DZ-BT17/097': [
    auto(when.placed('VC'), { cost: [omen('Malefics, Ominakitty')] }, function* (c) {
      yield* fill(c, ['hand']);
      c.rule('me', { rideOnly: [{ has: 'Ominagruzio', from: 3 }] }, 'fight');
    }),
    auto(when.phaseStarts('battle', 'VC/order'), { if: (c) => omens(c).length > 0 }, function* (c) {
      const chosen = yield* c.choose(omens(c), {
        n: Math.min(c.oppVgGrade, omens(c).length),
        intent: 'help',
      });
      const strong = Object.fromEntries(iconsOf(c, chosen).map((icon) => [icon, 15_000]));
      c.rule('me', { triggersGive: strong }, 'opponentTurn');
    }),
  ],
  // Malefics, Ominaowls
  'DZ-BT17/092': [
    auto(when.placed('VC'), { cost: [omen('Malefics, Ominacrowg')] }, (c) => fill(c, ['deck', 'hand'])),
    auto(
      when.rodeUpon((e, c) => c.is(e.by, { name: 'Malefics, Ominagruzio "Fantôme"' })),
      { cost: [omen('Malefics, Ominaowls')] },
      (c) => fill(c, ['deck', 'hand']),
    ),
  ],
  // Malefics, Funest Chimaera
  'DZ-BT17/030': {
    partly: true,
    abilities: [
      auto(
        when.guards(),
        { text: 2, if: (c) => iconsOf(c, omens(c)).length > 0, cost: [soulBlast(1)] },
        (c) => c.give(c.self, { shield: iconsOf(c, omens(c)).length >= 3 ? 10_000 : 5000 }, 'battle'),
      ),
    ],
  },
});
