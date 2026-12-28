/** Texts that a whole series of cards shares: every test here runs for each card of its series, whatever its nation. */
import { describe, expect, test } from 'vitest';
import { CARDS, findCard } from '#cards';
import { G1, G2, G3, type SideSetup, scenario } from '../support/scenario.ts';

/** A text without what its printings differ in: reminders, spaces, bullets, and "placed on" for "put on" (GC). */
const wording = (text: string[]): string =>
  text
    .join('\n')
    .replace(/ ?\([^()]* [^()]*\)/g, '')
    .replace(/\]: /g, ']:')
    .replace(/^• ?/gm, '')
    .replace('placed on (GC)', 'put on (GC)');
/** Name and id of all cards that say this and nothing else. */
const saying = (text: string) =>
  CARDS.filter((card) => wording(card.text) === text).map((card): [string, string] => [card.name, card.id]);

const SERIES = {
  starters: saying('[AUTO]:When this unit is rode upon, if you went second, draw a card.'),
  perfectGuards: saying(
    '[CONT]:Sentinel\n[AUTO]:When this unit is put on (GC), choose one of your units, and it cannot be hit until end of that battle. If your hand has two or more cards, choose a card from your hand, and discard it.',
  ),
  againstGrade3: saying(
    "[CONT](GC):If your opponent's vanguard is grade 3 or greater, this unit gets [Shield] +5000.",
  ),
  whileBehind: saying(
    "[AUTO]:When this unit is put on (GC), if your vanguard's grade is less than your opponent's vanguard's grade, this unit gets [Shield] +10000 until end of that battle.",
  ),
  againstSecondAttacks: saying(
    "[AUTO]:When this unit is put on (GC), if your opponent's attacking unit has attacked two or more times this turn, this unit gets [Shield] +15000 until end of that battle.",
  ),
  againstCriticals: saying(
    "[AUTO]:When this unit is put on (GC), if the attacking unit's [Critical] is 2 or greater, and its [Critical] is increased by a non-trigger effect ability or its original [Critical] is 2 or greater, this unit gets [Shield] +15000 until end of that battle.",
  ),
  forSoulOrEnergy: saying(
    "[AUTO]:When this unit is put on (GC), [COST][Soul-Blast 1] or [Energy-Blast 2], and this unit gets [Shield] +10000 until end of that battle. If your vanguard's grade is less than your opponent's vanguard's grade, or your opponent's vanguard is grade 3 or greater, it gets [Shield] +15000 instead of +10000.",
  ),
  intoSoulFromGuard: saying('[AUTO]:When this unit is retired from (GC), you may put this card into soul.'),
  intoSoulFromBoost: saying(
    '[AUTO](RC):At the end of the battle this unit boosted, [COST][put this unit into your soul], choose one of your units, and it gets [Power] +2000 until end of turn.',
  ),
  ordersFromDrop: saying(
    '[AUTO]:When this unit is placed on (RC) from hand, if you did not play any orders this turn, [COST][discard a card from hand], search your deck for up to one order card without [Regalis Piece], discard it, and it gets "[CONT]:This card can be played from drop, and when it would be put into drop after being played, put it on the bottom of the deck instead." until end of turn. Shuffle the deck.',
  ),
  personaShield: saying(
    '[AUTO]:When this unit is placed on (RC) from deck or hand, if you did not put a Persona Shield ticket into hand this turn, perform one of the following.\n[COST][Reveal a card with persona ride from ride deck], and put a Persona Shield ticket into hand.\nIf you have a vanguard with persona ride, put a Persona Shield ticket into hand.\n[AUTO](RC):When you play a Persona Shield ticket, [COST][Soul-Blast 1], and move this unit to (GC).',
  ),
};

test('there are such cards in every nation', () => {
  for (const [name, series] of Object.entries(SERIES)) expect(series.length, name).toBeGreaterThan(4);
  expect(Object.values(SERIES).flat().length).toBe(241);
});

test.each(SERIES.starters)('%s draws a card for whoever went second', (_, id) => {
  const handAfterRide = (turn: number) =>
    scenario({ phase: 'ride', turn, me: { V: id, hand: 1, ride: [G1] } })
      .ride(G1)
      .me.count('hand');
  // One card is discarded for the ride.
  expect([handAfterRide(2), handAfterRide(1)]).toEqual([1, 0]);
});

test.each(SERIES.perfectGuards)('%s stops any attack for a card', (_, id) => {
  const attacked = (hand: string[]) =>
    scenario({ active: 'opp', phase: 'battle', me: { V: G2, hand }, opp: { V: G3, BC: G1 } });
  const t = attacked([id, G1, G3]).attack('V', 'V', true).guard(id).pick(G1).noGuard().until('main');
  expect(t.me.count('damage')).toBe(0);
  expect(t.me.zone('drop').toSorted()).toEqual([G1, id].toSorted());
  // The discard is only due while two or more cards are left.
  expect(attacked([id, G1]).attack('V', 'V').guard(id).me.zone('drop')).toEqual([]);
});

describe('guardians that are worth more in some battles', () => {
  /** What the card adds to its printed [Shield] when one vanguard attacks the other. */
  const bonus = (id: string, mine: string, theirs: string): number => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: mine, hand: [id, G1], energy: 2, soul: 1 },
      opp: { V: theirs },
    });
    t.attack('V', 'V').guard(id);
    // Soul or energy: energy it is.
    if (t.asking.kind === 'option') expect(t.yes().choose(1).me.energy).toBe(0);
    return t.me.shield - findCard(id)!.shield!;
  };

  test.each(SERIES.againstGrade3)('%s, against a grade 3 vanguard', (_, id) => {
    expect([bonus(id, G3, G3), bonus(id, G3, G2)]).toEqual([5000, 0]);
  });
  test.each(SERIES.whileBehind)('%s, against a higher grade', (_, id) => {
    expect([bonus(id, G2, G3), bonus(id, G3, G3), bonus(id, G3, G2)]).toEqual([10_000, 0, 0]);
  });
  test.each(SERIES.forSoulOrEnergy)('%s, for a price, and best while behind', (_, id) => {
    expect([bonus(id, G2, G2), bonus(id, G1, G2), bonus(id, G3, G3)]).toEqual([10_000, 15_000, 15_000]);
  });

  test.each(SERIES.againstSecondAttacks)('%s, when a unit attacks again', (_, id) => {
    const OVERLORD = 'D-BT02/001'; // stands up when he hits
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { hand: [id, id, G1] },
      opp: { V: OVERLORD, FL: G2, damage: 1, hand: 1 },
    });
    const printed = findCard(id)!.shield!;
    t.attack('V', 'V').noGuard().until('option').yes().until('battle');
    expect(t.attack('FL', 'V').guard(id).me.shield).toBe(printed);
    t.noGuard().until('battle');
    expect(t.attack('V', 'V').guard(id).me.shield).toBe(printed + 15_000);
  });

  test.each(SERIES.againstCriticals)('%s, against critical that no trigger gave', (_, id) => {
    const attackWith = (more: { trigger?: true } | null): number => {
      const t = scenario({ active: 'opp', phase: 'battle', me: { hand: [id, G1] } });
      if (more) t.match.game.modify({ on: [t.opp.uid('V')], give: { critical: 1 }, ...more }, 'turn', 1);
      return t.attack('V', 'V').guard(id).me.shield - findCard(id)!.shield!;
    };
    expect([attackWith({}), attackWith({ trigger: true }), attackWith(null)]).toEqual([15_000, 0, 0]);
  });
});

test.each(SERIES.intoSoulFromGuard)('%s may go to the soul after guarding', (_, id) => {
  const guarded = () =>
    scenario({ active: 'opp', phase: 'battle', me: { hand: [id, G1] } })
      .attack('V', 'V')
      .guard(id)
      .noGuard()
      .until('option');
  expect(guarded().yes().me.zone('soul')).toEqual([id]);
  expect(guarded().no().me.zone('soul')).toEqual([]);
});

test.each(SERIES.intoSoulFromBoost)(
  '%s leaves for the soul and strengthens a unit after boosting',
  (_, id) => {
    const t = scenario({ me: { FL: G2, BL: id, FR: G2 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V', true).yes().pick('FR');
    expect([t.me.at('BL'), t.me.power('FR'), t.me.zone('soul')]).toEqual([null, 12_000, [id]]);
  },
);

test.each(SERIES.ordersFromDrop)('%s lets an order be played from the drop zone once', (_, id) => {
  const ORDER = 'DZ-BT02/076'; // Dragresonance
  const board: SideSetup = { hand: [id, G1], deck: [G1, ORDER], damage: 1 };
  const t = scenario({ me: board }).call(id, 'BC').yes().pick(ORDER);
  expect(t.me.zone('drop')).toEqual([G1, ORDER]);
  t.play(ORDER);
  expect([t.me.zone('drop'), t.me.zone('deck').at(-1)]).toEqual([[G1], ORDER]);
  // It is gone by the next turn.
  const later = scenario({ me: board }).call(id, 'BC').yes().pick(ORDER);
  later.endTurn().until('battle').until('main');
  expect(later.expect('main', 'me').order).toEqual([]);
  // One order played this turn is enough.
  const late = scenario({ me: { ...board, hand: [ORDER, id, G1] } });
  late.play(ORDER).call(id, 'BC').expect('main');
});

describe.each(SERIES.personaShield)('%s', (_, id) => {
  const TICKET = 'TOKEN/persona-shield';
  const PERSONA = 'D-BT02/001'; // any vanguard with persona ride

  test('hands you one Persona Shield ticket per turn', () => {
    const t = scenario({ me: { V: PERSONA, hand: [id, id] } })
      .call(id, 'BL')
      .call(id, 'BR');
    expect(t.me.zone('hand')).toEqual([TICKET]);
  });
  test('has to show a card with persona ride before the vanguard has it', () => {
    const at = (ride: string) => scenario({ me: { V: G2, ride: [ride], hand: [id] } }).call(id, 'BL');
    expect(at(PERSONA).yes().me.zone('hand')).toEqual([TICKET]);
    expect(at(G3).expect('main') && at(G3).me.count('hand')).toBe(0);
  });
  test('guards together with the ticket', () => {
    // The second copy has no soul left to pay with.
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { BL: id, BR: id, hand: [TICKET, G1], soul: 1 },
    });
    t.attack('V', 'V').blitz(TICKET).until('option').yes();
    expect(t.me.zone('gc')).toEqual([id]);
    expect(t.defending).toBe(13_000 + 10_000 + 5000);
  });
  test('guards any of the units being attacked (10.4.1.10), or gets itself out of the way', () => {
    const attacked = (units: SideSetup) =>
      scenario({ active: 'opp', phase: 'battle', me: { hand: [TICKET, G1], soul: 1, ...units } });
    const all = attacked({ FL: G2, BL: id });
    all.match.game.modify({ on: [all.opp.uid('V')], flags: ['attacksAllFront'] }, 'turn', 1);
    all.attack('V', 'V').blitz(TICKET).pick('V').yes().pick('FL');
    const defences = all.expect('guard').targets.map(({ defence }) => defence);
    expect(defences.toSorted((x, y) => x - y)).toEqual([10_000 + 5000, 13_000 + 10_000]);
    const alone = attacked({ FL: id }).attack('V', 'FL').blitz(TICKET).yes().until('main');
    expect([alone.me.at('FL'), alone.me.count('drop')]).toEqual([null, 2]);
  });
});
