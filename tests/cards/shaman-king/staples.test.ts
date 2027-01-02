/** Cards that any shaman may bring. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const FIGHTING = 'D-TTD03/001'; // Fighting Together, Yoh Asakura
const AMIDAMARU = 'D-TTD03/008';
const RYU = 'D-TB03/008';
const FAUST = 'D-TB03/011';
const HAO = 'D-TB03/018';
const FUTURE_KING = 'D-TB03/019';
const MIKIHISA = 'D-TB03/070';
const SHIGARAKI = 'D-TB03/128'; // Great Mountain God, Shigaraki
const IMARI = 'D-TB03/129'; // Great Mountain God, Imari
const FUNBARI = 'D-TB03/081'; // Team Funbari Hot Springs
const HANG_IN = 'D-TB03/164'; // Hang in There!
const NO_MATTER = 'D-TB03/165'; // No Matter What
const RYAKKETSU = 'D-TB03/072'; // Sealed Ultra Senji Ryakketsu
const TRAINING = 'D-TB03/073'; // Results of Hellacious Training
const BLESSING = 'D-TB03/074'; // Blessing of the Great Spirit
const STRIKE = 'D-TTD03/016'; // Over Soul Strike!

describe('Over Soul Strike!', () => {
  test('deals one damage at once when a drive check reveals it', () => {
    const t = scenario({ me: { V: G3, FL: G2, deck: [STRIKE, G1] }, opp: { damage: 2 } });
    t.battle().attack('V', 'V').trigger('FL');
    expect([t.me.power('FL'), t.opp.count('damage')]).toEqual([100_010_000, 4]);
    // One by the trigger, and one by the attack. One card was drawn, and one came from the other check.
    expect([t.me.zone('removed'), t.me.count('hand')]).toEqual([[STRIKE], 2]);
  });
  test('deals nothing when a damage check reveals it', () => {
    const t = scenario({ me: { V: G3, FL: G2 }, opp: { deck: [STRIKE] } })
      .battle()
      .attack('V', 'V');
    expect([t.me.count('damage'), t.opp.count('damage'), t.opp.count('hand')]).toEqual([0, 0, 1]);
  });
  test('retires all rear-guards as an order, after OverSoul', () => {
    const play = (act: boolean) => {
      const me = { V: FIGHTING, FL: AMIDAMARU, hand: [STRIKE] };
      const t = scenario({ me, opp: { FL: G2, BR: G1 } });
      if (act) t.act('V');
      t.play(STRIKE);
      return [t.opp.at('FL'), t.opp.at('BR'), t.me.zone('drop')];
    };
    expect(play(true)).toEqual([null, null, [STRIKE]]);
    expect(play(false)).toEqual([G2, G1, [STRIKE]]);
  });
});

describe('Mikihisa and his mountain gods', () => {
  test('strengthens a shaman, more so after OverSoul of the vanguard', () => {
    const use = (overSoul: boolean) => {
      const soul = overSoul ? 0 : 1;
      const t = scenario({ me: { V: FIGHTING, FL: AMIDAMARU, FR: G2, BR: MIKIHISA, soul } });
      if (overSoul) t.act('V');
      t.act('BR').until('cards');
      const from = t.ids(t.expect('cards').from);
      return [from, t.pick('BR').me.power('BR'), t.canAct('BR')];
    };
    expect(use(false)).toEqual([[FIGHTING, MIKIHISA], 12_000, false]);
    expect(use(true)).toEqual([[FIGHTING, MIKIHISA], 15_000, false]);
  });
  test('Shigaraki comes back when an effect of the opponent retires it', () => {
    const me = { FL: SHIGARAKI, FR: G2, soul: 1 };
    const t = scenario({ active: 'opp', turn: 5, me, opp: { V: HAO, FL: FUTURE_KING, soul: 3 } });
    t.act('FL').pick(SHIGARAKI).yes().to('BC');
    expect([t.me.at('FL'), t.me.at('BC'), t.me.count('soul')]).toEqual([null, SHIGARAKI, 0]);
    const fought = scenario({ active: 'opp', turn: 5, me: { ...me, FR: G1 } });
    fought.battle().attack('V', 'FL');
    expect([fought.asking.kind, fought.me.zone('drop')]).toEqual(['main', [SHIGARAKI]]);
  });
  test('Imari becomes as strong as an Asakura is then, if Shigaraki is there', () => {
    const me = { V: FIGHTING, FL: IMARI, FR: AMIDAMARU, BL: SHIGARAKI, BR: MIKIHISA, damage: 1 };
    const t = scenario({ me }).act('FL');
    expect(t.ids(t.expect('cards').from)).toEqual([FIGHTING, MIKIHISA]);
    t.pick('V');
    expect([t.me.power('FL'), t.me.faceUpDamage]).toEqual([13_000, 0]);
    t.act('V');
    expect([t.me.power('V'), t.me.power('FL'), t.canAct('FL')]).toEqual([18_000, 18_000, false]);
    expect(t.endTurn().until('main').me.power('FL')).toBe(8000);
    expect(scenario({ me: { ...me, BL: G1 } }).canAct('FL')).toBe(false);
  });
});

test('Team Funbari Hot Springs strengthens a unit, and trades a card if all three are there', () => {
  const play = (me: SideSetup) =>
    scenario({ active: 'opp', turn: 5, me: { hand: [FUNBARI, G1], deck: [G2, G3], ...me } })
      .battle()
      .attack('V', 'V');
  const t = play({ V: RYU, FL: FIGHTING, BL: FAUST }).blitz(FUNBARI).pick('V').yes();
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([
    [G2, G3],
    [G1, FUNBARI],
  ]);
  expect(t.defending).toBe(23_000);
  const two = play({ V: FIGHTING, FL: FIGHTING, BL: FAUST }).blitz(FUNBARI).pick('V');
  expect([two.asking.kind, two.defending, two.me.zone('hand')]).toEqual(['guard', 23_000, [G1]]);
  expect(play({ FL: FIGHTING, BL: FAUST, FR: RYU }).expect('guard').blitz).toEqual([]);
});

describe('triggers', () => {
  test('Ryakketsu goes to the soul after boosting to strengthen a unit', () => {
    const t = scenario({ me: { FL: G2, BL: RYAKKETSU, FR: G2 } })
      .battle()
      .attack('FL', 'V', true);
    t.yes().pick('FR');
    expect([t.me.power('FR'), t.me.zone('soul'), t.me.at('BL')]).toEqual([12_000, [RYAKKETSU], null]);
  });
  test('two others guard better against a grade 3', () => {
    const shield = (id: string, V: string) =>
      scenario({ active: 'opp', turn: 5, me: { hand: [id, G1] }, opp: { V } })
        .battle()
        .attack('V', 'V')
        .guard(id).me.shield;
    expect([shield(TRAINING, G3), shield(TRAINING, G2)]).toEqual([10_000, 5000]);
    expect([shield(BLESSING, G3), shield(BLESSING, G2)]).toEqual([20_000, 15_000]);
  });
});

describe('orders', () => {
  test('Hang in There! takes one of two cards, and puts the other into the soul', () => {
    const t = scenario({ me: { hand: [HANG_IN], damage: 1, deck: [G2, G3] } })
      .play(HANG_IN)
      .pick(G3);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[G3], [G2], 0]);
  });
  test('No Matter What turns up two cards at five damage', () => {
    const play = (spent: number) => scenario({ me: { hand: [NO_MATTER], spent } }).play(NO_MATTER).me;
    expect([play(5).faceUpDamage, play(4).faceUpDamage]).toEqual([2, 0]);
  });
});
