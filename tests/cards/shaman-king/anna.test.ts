/** Anna Kyoyama with her Shikigami, and Tamao with Ponchi and Conchi. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const ANNA = 'D-PR/075'; // Mt. Osore Le Voile, Anna Kyoyama
const ONI = 'D-PR/076'; // Mt. Osore Le Voile, Oh!Oni
const CHOBUKU = 'D-TB03/021'; // "Goma Chobuku", Anna Kyoyama
const ITAKO = 'D-TTD03/007'; // Itako, Anna Kyoyama
const ZENKI = 'D-TB03/130';
const GOKI = 'D-TB03/131';
const INVOCATION = 'D-TB03/155';
const HELL = 'D-TB03/080'; // Knock You Straight Down to Hell!
const TAMAO = 'D-TB03/059';
const PONCHI = 'D-TB03/106';
const CONCHI = 'D-TB03/107';
const DIVINATION = 'D-TB03/159'; // Tamao's Divination
const CRITICAL = 'D-TB03/133';
const OVER = 'D-TTD03/016';

describe('Anna Kyoyama', () => {
  test('may call an earlier self from the soul', () => {
    const ride = (V: string) => scenario({ phase: 'ride', me: { V, ride: [ANNA], hand: [G1] } }).ride(ANNA);
    const t = ride(CHOBUKU).pick(CHOBUKU).to('FL');
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([CHOBUKU, []]);
    const u = ride(CHOBUKU).pick();
    expect([u.asking.kind, u.me.zone('soul')]).toEqual(['main', [CHOBUKU]]);
    expect(ride(G2).asking.kind).toBe('main');
  });
  test('lets Goki take the place of Zenki after his attack, once a turn', () => {
    const me = { V: ANNA, FL: ZENKI, BL: GOKI, FR: ZENKI, BR: GOKI, soul: 2 };
    const t = scenario({ me }).battle().attack('FL', 'V').yes().pick(G1);
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([GOKI, ZENKI]);
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.rested('FL'), t.me.rested('BL')]).toEqual([
      18_000,
      1,
      false,
      true,
    ]);
    expect(t.attack('FR', 'V').asking.kind).toBe('battle');
    expect([t.me.at('FR'), t.me.count('soul')]).toEqual([ZENKI, 1]);
  });
  test('swaps nobody if Goki is in another column', () => {
    const me = { V: ANNA, FL: ZENKI, BR: GOKI, soul: 2 };
    const t = scenario({ me }).battle().attack('FL', 'V').until('battle');
    expect([t.me.at('FL'), t.me.at('BR'), t.me.count('soul')]).toEqual([ZENKI, GOKI, 2]);
  });
  test('finds one of each Shikigami', () => {
    const me = { hand: [CHOBUKU], soul: 1, damage: 1, deck: [G1, GOKI, GOKI, ZENKI] };
    const t = scenario({ me }).call(CHOBUKU, 'FR').yes().pick(ZENKI).pick(GOKI).to('FL').to('BL');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.zone('deck').includes(GOKI)]).toEqual([ZENKI, GOKI, true]);
    expect([t.me.faceUpDamage, t.me.count('soul')]).toEqual([0, 0]);
  });
});

describe('the Shikigami', () => {
  test('are stronger in the same column, on both turns', () => {
    for (const active of ['me', 'opp'] as const) {
      const t = scenario({ active, turn: 5, me: { FL: ZENKI, BL: GOKI, FR: ZENKI, BC: GOKI, BR: ITAKO } });
      expect([t.me.power('FL'), t.me.critical('FL'), t.me.power('BL')]).toEqual([13_000, 1, 18_000]);
      expect([t.me.power('FR'), t.me.critical('FR'), t.me.power('BC')]).toEqual([8000, 0, 8000]);
    }
    const alone = scenario({ me: { FL: ZENKI, BL: GOKI } });
    expect([alone.me.power('FL'), alone.me.critical('FL'), alone.me.power('BL')]).toEqual([8000, 0, 8000]);
  });
  test('leave with Oh!Oni at the end of each turn without an Anna', () => {
    const stay = (active: 'me' | 'opp', me: SideSetup) => {
      const t = scenario({ active, turn: 5, me: { FL: ONI, FR: ZENKI, BL: GOKI, ...me } });
      t.battle().endTurn().until('main');
      return [t.me.at('FL'), t.me.at('FR'), t.me.at('BL')];
    };
    for (const active of ['me', 'opp'] as const) {
      expect(stay(active, {})).toEqual([null, null, null]);
      expect(stay(active, { BR: ITAKO })).toEqual([ONI, ZENKI, GOKI]);
      expect(stay(active, { V: ANNA })).toEqual([ONI, ZENKI, GOKI]);
    }
  });
});

describe('Oh!Oni', () => {
  test('takes an Anna into the soul to strike, and keeps the strength for the turn', () => {
    const me = { FL: ONI, FR: CHOBUKU, BR: ITAKO };
    const t = scenario({ me }).battle().attack('FL', 'V').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([CHOBUKU, ITAKO]);
    t.pick(ITAKO).until('battle');
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.zone('soul')]).toEqual([23_000, 1, [ITAKO]]);
  });
  test('needs a rear-guard for it', () => {
    const t = scenario({ me: { V: ANNA, FL: ONI, FR: TAMAO }, opp: { hand: 1 } });
    expect(t.battle().attack('FL', 'V').asking.kind).toBe('guard');
  });
  test('returns a normal shaman from the drop to the deck', () => {
    const t = scenario({ me: { drop: [ONI, ITAKO, OVER, ZENKI, CRITICAL, ANNA] } }).act(ONI);
    expect(t.ids(t.expect('cards').from)).toEqual([ITAKO, ANNA]);
    t.pick(ANNA);
    expect([t.me.zone('bind'), t.me.zone('drop')]).toEqual([[ONI], [ITAKO, OVER, ZENKI, CRITICAL]]);
    expect(t.me.zone('deck')).toContain(ANNA);
  });
});

describe('the orders of Anna', () => {
  test('Invocation calls a spirit from the deck', () => {
    const me = { V: ANNA, hand: [INVOCATION], damage: 1, deck: [G1, ONI, CHOBUKU, PONCHI, OVER] };
    const t = scenario({ me }).play(INVOCATION);
    expect(t.ids(t.expect('cards').from)).toEqual([ONI, PONCHI]);
    t.pick(ONI).to('FL');
    expect([t.me.at('FL'), t.me.faceUpDamage]).toEqual([ONI, 0]);
    expect(scenario({ me: { ...me, V: G3 } }).expect('main').order).toEqual([]);
  });
  test('Knock You Straight Down to Hell! takes the original power of two units', () => {
    const attack = (V: string) =>
      scenario({ active: 'opp', turn: 5, me: { V, hand: [HELL, G1] }, opp: { V: G3, FL: G2, BL: G1 } })
        .battle()
        .attack('FL', 'V', true);
    const t = attack(ANNA);
    expect(t.attacking).toBe(18_000);
    t.blitz(HELL).pick('FL', 'V');
    expect([t.attacking, t.opp.power('FL'), t.opp.power('V')]).toEqual([8000, 0, 0]);
    expect(attack(G3).expect('guard').blitz).toEqual([]);
  });
});

describe('Tamao Tamamura', () => {
  test('has Ponchi or Conchi look at the top card', () => {
    const me = { FL: TAMAO, FR: PONCHI, BR: CONCHI, BL: G1, deck: [G3] };
    const t = scenario({ me }).act('FL');
    expect(t.ids(t.expect('cards').from)).toEqual([PONCHI, CONCHI]);
    expect(t.ids(t.pick(PONCHI).expect('cards').among)).toEqual([G3]);
    t.pick();
    expect([t.me.rested('FR'), t.me.rested('BR'), t.me.rested('FL'), t.canAct('FL')]).toEqual([
      true,
      false,
      false,
      true,
    ]);
    expect(scenario({ me: { FL: TAMAO, BL: G1 } }).canAct('FL')).toBe(false);
  });
  test('attacks better if the top card is not a trigger card', () => {
    const attack = (top: string) => {
      const t = scenario({ me: { FL: TAMAO, FR: G2, deck: [top] }, opp: { hand: 1 } });
      const during = t.battle().attack('FL', 'V').me.power('FL');
      return [during, t.noGuard().until('battle').me.power('FL'), t.me.zone('deck')[0]];
    };
    expect(attack(G1)).toEqual([14_000, 9000, G1]);
    expect(attack(INVOCATION)).toEqual([14_000, 9000, INVOCATION]);
    expect(attack(CRITICAL)).toEqual([9000, 9000, CRITICAL]);
    expect(attack(OVER)).toEqual([9000, 9000, OVER]);
  });
  test('Ponchi and Conchi come from the drop to each other', () => {
    for (const [one, other] of [
      [PONCHI, CONCHI],
      [CONCHI, PONCHI],
    ] as const) {
      const t = scenario({ me: { hand: [one], drop: [one, other, other] } }).call(one, 'FL');
      t.pick(other).to('BL');
      expect([t.asking.kind, t.me.at('BL'), t.me.zone('drop')]).toEqual(['main', other, [one, other]]);
    }
  });
  test('divines strength from the second card', () => {
    const play = (...deck: string[]) =>
      scenario({ me: { FL: TAMAO, BL: TAMAO, hand: [DIVINATION], soul: 1, deck } }).play(DIVINATION);
    const t = play(CRITICAL, G3).pick('BL');
    expect([t.me.power('BL'), t.me.zone('hand'), t.me.count('soul')]).toEqual([19_000, [CRITICAL], 0]);
    const u = play(G3, CRITICAL);
    expect([u.asking.kind, u.me.zone('hand'), u.me.power('FL')]).toEqual(['main', [G3], 9000]);
    expect(scenario({ me: { hand: [DIVINATION], soul: 1 } }).expect('main').order).toEqual([]);
  });
});
