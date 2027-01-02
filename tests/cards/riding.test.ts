/** Which vanguard may be ridden on which, for every card that says so. */
import { describe, expect, test } from 'vitest';
import { CARDS } from '#cards';
import type { CardDef } from '#engine';
import { extraCards, G1, G2, G3, scenario } from '../support/scenario.ts';

/** Vanguards that are also regarded as another card: riding one on the other is a persona ride (6.3.3.4). */
describe('second names', () => {
  const isPersonaRide = (V: string, next: string): boolean =>
    scenario({ phase: 'ride', me: { V, hand: [next] } })
      .ride(next)
      .match.view(0).sides[0].personaRode;

  test.each([
    ['Cloudwater Flitfoot Stealth Rogue, Shojodoji', 'DZ-BT03/001', 'D-BT08/001'],
    ['Inferno of Dust Storm, Eugene', 'DZ-BT05/020', 'D-BT01/002'],
    ['Greed Dominator, Arvali', 'D-BT11/SECP02', 'D-BT03/003'],
    ['One Who Walks From Zero, Blangdmire Nexus', 'DZ-BT08/004', 'DZ-BT02/004'],
    ['Hexaorb Sorceress, "Aquamarine"', 'D-BT10/011', 'D-BT01/008'],
    ['Sword of the Nation, Bastion Accord', 'D-BT12/010', 'D-SD03/001'],
    ['Fated King of Miracles, Rezael Vita', 'DZ-BT05/010', 'DZ-BT01/010'],
    ['Destined King of Infinity, Levidras Empireo', 'DZ-BT05/014', 'DZ-BT04/013'],
    ['Holy Egg Festival Praxis Committee Chief, Clarissa', 'D-SS05/010', 'D-LBT01/001'],
    ['Gorgon Gift, Siana', 'DZ-LBT02/003', 'D-LBT04/002'],
  ])('%s, in both directions', (_, id, other) => {
    expect([isPersonaRide(other, id), isPersonaRide(id, other)]).toEqual([true, true]);
  });

  // "When this card would be rode upon, it is also regarded as …"
  test.each([
    ['Jewel-embracing Dragon Fang, Drajeweled', 'D-TD02/001', 'D-BT07/005'],
    ['Youthberk "Protofall Arms"', 'D-TD03/001', 'D-BT06/010'],
    ['Bandmaster of Blossoming Bonds, Lianorn', 'D-TD01/001', 'D-BT06/013'],
  ])('%s, only when it is rode upon', (_, id, other) => {
    expect([isPersonaRide(id, other), isPersonaRide(other, id)]).toEqual([true, false]);
  });
});

/** "This card can only be ridden from a grade 3 card with "…" in its card name." */
describe('can only be ridden from', () => {
  const canRide = (id: string, V: string): boolean[] =>
    [{ hand: [id] }, { hand: [G1], ride: [id] }].map((from) => {
      const { asking } = scenario({ phase: 'ride', me: { V, ...from } });
      return asking.kind === 'ride' && [...asking.hand, ...asking.deck].length > 0;
    });
  // A name can have quotation marks of its own.
  const asked = (card: CardDef) =>
    card.text[0]?.match(/can only be ridden from a (.*)with "((?:"[^"]*"|[^"])+?)"/);
  /** Its name, and the one it is also regarded as. */
  const names = (card: CardDef): string =>
    [card.name, ...card.text.filter((text) => text.includes('is also regarded as "'))].join();

  const cards = CARDS.filter((card) => asked(card));
  test('is what 22 cards say', () => expect(cards).toHaveLength(22));

  test.each(cards.map((c): [string, CardDef] => [c.name, c]))('%s', (_, card) => {
    const [, what, name] = asked(card)!;
    const vanguards = CARDS.filter((c) => c.kind === 'unit' && c.grade === 3 && c.nation === card.nation);
    // From hand; from the ride deck as well if it is one grade higher than the vanguard.
    const allowed = vanguards.filter((c) => canRide(card.id, c.id)[0]);
    expect(allowed).toEqual(vanguards.filter((c) => names(c).includes(name!)));
    expect([...canRide(card.id, G3), ...canRide(card.id, G2)]).not.toContain(true);

    // The same name on a smaller unit is not enough where a grade 3 is asked for.
    const small = { ...allowed[0]!, id: 'SMALL', grade: 2 };
    extraCards.set(small.id, { def: small, script: { abilities: [], grants: {} } });
    if (what!.includes('grade 3')) expect(canRide(card.id, small.id)).not.toContain(true);
  });
});
