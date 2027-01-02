import { describe, expect, test } from 'vitest';
import { act, auto } from '#engine/abilities.ts';
import { retire } from '#engine/costs.ts';
import type { RearCircle } from '#engine/types.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

/** [Soulguard], and "your unit with "Drum" in its card name and this card in its Buddy Soul gets …". */
const DRUM = 'DZ-TB01/007';
const TSUKIKAGE = 'DZ-TB01/062';
const BYAKUYA = 'DZ-TB01/063';
const ULTIMATE_BUDDY = 'DZ-TB01/078';

/** What lies beneath the unit on a circle as its Buddy Soul. */
const beneath = (t: Scenario, circle: RearCircle, whose: 'me' | 'opp' = 'me'): string[] => {
  const { game } = t.match;
  const side = whose === 'me' ? 0 : 1;
  const unit = game.unitAt(side, circle);
  return t.ids(game.s.players[side].gauge.filter((uid) => game.card(uid).gauge?.of === unit));
};
/** Retires every other rear-guard of its player. */
const RETIRER = card([act('RC', {}, (c) => void c.retire(c.rears({ other: true })))]);

describe('a Buddy Soul', () => {
  test('goes to the drop zone when its unit leaves the field', () => {
    const t = scenario({ me: { FL: RETIRER, FR: G2, BR: G1, buddySoul: { FR: [G1, G3] } } });
    t.act('FL');
    expect(t.me.zone('drop').sort()).toEqual([G1, G1, G2, G3].sort());
    expect(t.me.count('gauge')).toBe(0);
  });

  test('goes along with its unit from circle to circle', () => {
    const mover = card([act('RC', {}, (c) => c.shift(c.rears({ other: true })[0]!, 'BR'))]);
    const t = scenario({ me: { FL: mover, FR: G2, buddySoul: { FR: [G3] } } });
    t.act('FL');
    expect([t.me.at('BR'), beneath(t, 'BR')]).toEqual([G2, [G3]]);
  });

  test('takes in a unit without what lies beneath that one', () => {
    const t = scenario({ me: { FL: TSUKIKAGE, FR: BYAKUYA, buddySoul: { FL: [G3], FR: [G2] } } });
    // It cannot go beneath itself.
    t.act('FL');
    expect([t.me.at('FL'), beneath(t, 'FR'), t.me.zone('drop')]).toEqual([null, [G2, TSUKIKAGE], [G3]]);
  });

  test('gives its unit what its cards say', () => {
    const power = (below: string[], opponent = G3): number =>
      scenario({ me: { FL: DRUM, buddySoul: { FL: below } }, opp: { V: opponent } }).me.power('FL');
    expect([power([]), power([DRUM]), power([DRUM, DRUM]), power([DRUM], G2)]).toEqual([
      10_000, 15_000, 20_000, 10_000,
    ]);
  });
});

describe('[Soulguard]', () => {
  const guarded = (soul: number, more: SideSetup = {}): SideSetup => ({
    FL: DRUM,
    buddySoul: { FL: Array<string>(soul).fill(G1) },
    ...more,
  });
  /** Retires everything of the opponent, draws a card for each that is gone, and says so in the order zone. */
  const sweeper = card([
    act('RC', {}, function* (c) {
      const gone = c.retire(c.oppRears());
      c.draw(gone.length);
      if (yield* c.confirm('Go on?')) c.toDrop(c.top(1));
    }),
  ]);

  test('keeps a unit on its circle for a card of its Buddy Soul, in the middle of an effect', () => {
    const t = scenario({ me: { FL: sweeper }, opp: guarded(2, { FR: G2 }) });
    t.act('FL').expect('option', 'opp');
    t.yes().pick(G1);
    expect([t.opp.at('FL'), beneath(t, 'FL', 'opp'), t.opp.at('FR')]).toEqual([DRUM, [G1], null]);
    expect(t.opp.zone('drop').sort()).toEqual([G1, G2].sort());
    t.expect('option', 'me');
    t.yes();
    expect([t.me.count('hand'), t.me.count('drop')]).toEqual([1, 1]);
  });

  test('is left alone by a player who would rather have the unit gone', () => {
    const t = scenario({ me: { FL: sweeper }, opp: guarded(1) });
    t.act('FL').no();
    expect([t.opp.at('FL'), t.opp.zone('drop').sort()]).toEqual([null, [DRUM, G1].sort()]);
    t.yes();
    expect(t.me.count('hand')).toBe(1);
  });

  test('asks for every unit on its own', () => {
    const t = scenario({
      me: { FL: sweeper },
      opp: { FL: DRUM, FR: DRUM, BL: DRUM, buddySoul: { FL: [G1], FR: [G1] } },
    });
    t.act('FL').no().yes();
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, DRUM, null]);
  });

  test('keeps a unit that an attack has hit', () => {
    const attacked = () =>
      scenario({ opp: guarded(1) })
        .battle()
        .attack('V', 'FL')
        .noGuard()
        .until('option');
    const kept = attacked().yes();
    expect([kept.opp.at('FL'), beneath(kept, 'FL', 'opp')]).toEqual([DRUM, []]);
    expect(attacked().no().opp.at('FL')).toBeNull();
  });

  test('has no say about costs', () => {
    const payer = card([act('RC', { cost: [retire(1)] }, (c) => void c.draw())]);
    const t = scenario({ me: { BL: payer, ...guarded(1) } });
    t.act('BL').pick('FL');
    expect([t.me.at('FL'), t.me.count('hand')]).toEqual([null, 1]);
  });

  test('is no use without a Buddy Soul, nor to a unit that goes to the guardian circle', () => {
    const t = scenario({ me: { FL: sweeper }, opp: guarded(0) });
    t.act('FL').yes();
    expect(t.opp.at('FL')).toBeNull();
    const intercepted = scenario({ opp: guarded(1, { hand: [G1] }) })
      .battle()
      .attack('V', 'V')
      .guard('FL');
    expect(intercepted.opp.zone('gc')).toEqual([DRUM]);
  });

  test('can be given to a unit by a card beneath it', () => {
    const t = scenario({ me: { FL: sweeper }, opp: { FL: G2, buddySoul: { FL: [ULTIMATE_BUDDY] } } });
    t.act('FL').yes();
    expect([t.opp.at('FL'), t.opp.zone('drop')]).toEqual([G2, [ULTIMATE_BUDDY]]);
  });

  test('keeps a unit that has only come in the middle of the same effect', () => {
    const fickle = card([
      act('RC', {}, function* (c) {
        const [unit] = yield* c.call(c.drop(), { to: ['FR'] });
        c.toSoul(c.top(1));
        c.retire(unit!);
      }),
    ]);
    const me = { V: 'DZ-TB01/001', FL: fickle, drop: [DRUM], gauges: { gauge: 1 }, deck: [G1, G2, G3] };
    const t = scenario({ me }).act('FL');
    expect([t.expect('option').prompt, t.me.at('FR')]).toEqual([
      'Keep Drum Bunker Dragon on the field?',
      DRUM,
    ]);
    t.yes();
    expect([t.me.at('FR'), beneath(t, 'FR'), t.me.zone('soul')]).toEqual([DRUM, [], [G2]]);
  });

  test('changes nothing else about the effect that it comes up in', () => {
    // "This unit gets [Power] +5000 …. [COST][…], it gets [Power] +10000 instead of +5000, choose one …, and retire it."
    const SOIL_EDGE = 'DZ-BT05/021';
    const standing = card([act('VC', {}, (c) => void c.stand(c.self))], { grade: 3, name: 'Grhyaundra' });
    const me: SideSetup = { V: standing, FR: SOIL_EDGE, damage: 1, rested: ['V'] };
    const retiring = (opp: SideSetup): Scenario => scenario({ me, opp }).act('V').yes().yes();
    const games = [retiring({ FL: G2 }), retiring(guarded(1)).yes(), retiring(guarded(1)).no()];
    expect(games.map((t) => t.opp.at('FL'))).toEqual([null, DRUM, null]);
    expect(games.map((t) => t.expect('main') && t.me.power('FR'))).toEqual([20_000, 20_000, 20_000]);
  });

  test('shows nothing twice, and leads to the same place in a copy of the match', () => {
    const t = scenario({ me: { FL: sweeper, deck: [G3, G2, G1] }, opp: guarded(1, { FR: G2, BR: G1 }) });
    t.match.watching = [true, true];
    t.act('FL');
    const before = t.match.takeFrames();
    const copy = t.match.fork();
    copy.answer(1, { kind: 'option', picks: [0] });
    t.yes();
    const after = t.match.takeFrames();
    expect(copy.game.s).toEqual(t.match.game.s);
    const moves = [...before, ...after].flatMap(({ beat }) => (beat.t === 'move' ? beat.cards : []));
    const gone = moves.filter(({ from, to }) => from.zone === 'circle' && to.zone === 'drop');
    expect(gone.map(({ uid }) => t.match.game.card(uid).def).sort()).toEqual([G1, G2].sort());
    expect(moves.filter(({ to }) => to.zone === 'hand')).toHaveLength(2);
  });
});

test('abilities that wait for a unit to be retired do not see one that has stayed', () => {
  const mourner = card([auto({ on: ['retired'], self: false, where: 'VC' }, (c) => void c.draw())]);
  const t = scenario({ me: { V: mourner, FL: RETIRER, FR: DRUM, BR: G2, buddySoul: { FR: [G1] } } });
  t.act('FL').yes();
  expect([t.me.at('FR'), t.me.at('BR'), t.me.count('hand')]).toEqual([DRUM, null, 1]);
});
