/** Cards of this title that are regarded as older ones, and do what those do. */
import { describe, expect, test } from 'vitest';
import { FACES } from '#cards/pool.ts';
import { plainWords } from '#cards/reader/wording.ts';
import { namesOf } from '#engine/deck.ts';
import type { ListZone } from '#engine/types.ts';
import { G1, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const BLACK = 'DZ-SS05/010';
const BABY = 'DZ-SS05/017';
/** Orders of grade 2: a blitz order, a set order, and a normal order. */
const [BLITZ, SET, NORMAL] = ['D-BT01/068', 'DZ-BT06/050', 'D-BT02/067'];

const REGARDED = FACES.filter(
  ({ id, text }) =>
    /^DZ-SS05\b/.test(id) && text.some((entry) => /^\[CONT\]:This card is regarded as/.test(entry)),
);
const battle = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ me, opp: { V: G3, hand: 0, ...opp } }).battle();

describe('a card that is regarded as another', () => {
  test.each(REGARDED.map((card) => [namesOf(card)[1]!, card] as const))('says what %s says', (name, card) => {
    const words = (entries: readonly string[]): string[] =>
      entries.map((entry) =>
        plainWords(entry)
          .toLowerCase()
          .replace('choose and reveal up to one card', 'choose up to one card')
          .replace("vanguard's from among them,", "vanguard's from among them and reveal it,")
          .replace('units with [power] 100000000 or more', '[power] 100000000 or greater units'),
      );
    const original = FACES.find((other) => other.name === name)!;
    expect(words(card.text.filter((entry) => !/regarded as|gets all of the following/.test(entry)))).toEqual(
      words(original.text),
    );
    const { kind, grade, power, shield, trigger, order, sentinel, tags } = original;
    expect(card).toMatchObject({ kind, grade, power, shield });
    expect([card.trigger, card.order, card.sentinel, card.tags]).toEqual([trigger, order, sentinel, tags]);
  });

  test('has both names wherever it is', () => {
    for (const card of REGARDED)
      for (const zone of ['hand', 'deck', 'drop', 'soul', 'bind'] satisfies ListZone[]) {
        const { game } = scenario({ me: { [zone]: [card.id] } }).match;
        expect(game.names(game.s.players[0][zone][0]!), `${card.id} in ${zone}`).toEqual(namesOf(card));
      }
  });
});

describe('a search for a blitz order', () => {
  /** What can be found at the end of the battle, with these cards in the drop. */
  const found = (V: string, id: string, drop: string[]): string[] => {
    const me = { V, FL: id, drop, damage: 1, soul: 1, deck: [BLITZ, SET, NORMAL, 'D-SS05/004'] };
    const t = battle(me).attack('FL', 'V');
    while (t.asking.kind === 'option') t.yes();
    return t.ids(t.expect('cards').from);
  };

  test.each(['D-BT11/FFR09', 'DZ-SS05/012', 'DZ-SS05/CR18'])(
    'finds a set order as well if the drop has a blitz order (%s)',
    (id) => {
      expect([found(BLACK, id, []), found(BLACK, id, [BLITZ])]).toEqual([[BLITZ], [BLITZ, SET]]);
    },
  );
  test.each(['D-BT11/FFR15', 'DZ-SS05/018', 'DZ-SS05/CR23'])(
    'finds a normal order as well if the drop has a blitz order (%s)',
    (id) => {
      expect([found(BABY, id, []), found(BABY, id, [BLITZ])]).toEqual([[BLITZ], [BLITZ, NORMAL]]);
    },
  );
  test('is only for a vanguard of the nation', () => {
    const attack = (V: string): string =>
      battle({ V, FL: 'DZ-SS05/012', drop: [BLITZ], damage: 1, soul: 1 }).attack('FL', 'V').asking.kind;
    expect([attack(BLACK), attack(BABY)]).toEqual(['option', 'battle']);
  });
});

test('"each card put into soul by [Soul-Charge]" strengthens Pascal-sensei as it does Brainwash Swirler', () => {
  for (const id of ['D-BT04/006', 'DZ-SS05/CR04']) {
    const t = scenario({ me: { V: G3, hand: [id] } }).call(id, 'BL');
    expect([t.me.power('BL'), t.me.count('soul')]).toEqual([13_000, 1]);
  }
});

describe('orders', () => {
  test.each(['D-SS05/003', 'DZ-SS05/CR27'])(
    '%s calls grade 3 cards and puts grade 4 cards into hand',
    (id) => {
      const G4 = 'D-BT04/001';
      const me = { V: G3, hand: [id], drop: [G4, G1], deck: [BLACK, G1] };
      const t = scenario({ me }).play(id).choose('deck');
      expect(t.ids(t.expect('cards').from)).toEqual([G4, BLACK]);
      t.pick(G4, BLACK).to('FL');
      expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([BLACK, [G4]]);
    },
  );

  test.each(['D-SS05/004', 'DZ-SS05/CR29'])('%s takes [Critical] from units with enormous [Power]', (id) => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: G3, hand: [id], soul: 1 },
      opp: { V: G3, FL: G1, deck: ['DZ-SS05/CR25'] },
    });
    t.attack('V', 'V').blitz(id);
    expect([t.me.power('V'), t.opp.critical('V')]).toEqual([38_000, 1]);
    t.until('trigger').trigger('V').pick(G1);
    expect([t.opp.critical('V'), t.opp.critical('FL')]).toEqual([0, 2]);
  });

  test.each(['D-SS08/023', 'DZ-SS05/CR30'])('%s costs nothing against "Triple Drive"', (id) => {
    const guard = (V: string): Scenario =>
      scenario({ active: 'opp', phase: 'battle', me: { V: G3, hand: [id, G1, G1] }, opp: { V } })
        .attack('V', 'V')
        .blitz(id);
    const paid = guard(G3).pick(G1);
    expect([paid.me.zone('removed'), paid.me.zone('drop'), paid.me.count('hand')]).toEqual([[id], [G1], 1]);
    const free = guard('DZ-SS02/017');
    expect([free.me.zone('removed'), free.me.zone('drop'), free.me.count('hand')]).toEqual([[id], [], 2]);
  });
});
