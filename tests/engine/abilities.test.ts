/** What abilities do and ask. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { type Ability, act, auto, cont, later, play, type Run, when } from '#engine/abilities.ts';
import { counterBlast, discard, either, energyBlast, moveSelf, retire, retireSelf } from '#engine/costs.ts';
import { card } from '../support/card.ts';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

describe('abilities', () => {
  test('Resist holds against the opponent’s effects, whoever chooses for them (14.15.1)', () => {
    const tough = card([cont('RC', (c) => c.flag(c.self, 'resist'))]);
    const command = card([
      act('RC', {}, function* (c) {
        c.retire(yield* c.choose(c.oppRears(), { by: 'opp', intent: 'lose' }));
      }),
      act('RC', {}, function* (c) {
        c.retire(yield* c.choose(c.rears({ other: true }), { by: 'opp', intent: 'harm' }));
      }),
    ]);
    const t = scenario({ me: { FL: command, FR: tough }, opp: { FL: tough, FR: G1 } });
    t.act('FL', '1').act('FL', '2');
    // The unit with Resist is safe from it, but not the one that belongs to the effect's own player.
    expect([t.opp.at('FL'), t.opp.at('FR'), t.me.at('FR')]).toEqual([tough, null, null]);
  });
  test('an effect stays that of its ability’s player while the opponent carries it out (3.2.2.5)', () => {
    const command = card([
      act('RC', {}, (c) => void c.asOpponent().retire(c.oppRears())),
      act('RC', {}, (c) => c.asOpponent().call(c.oppDrop(), { to: ['BL'] })),
    ]);
    const steady = card([cont('RC', (c) => c.flag(c.self, 'cannotBeRetired'))]);
    const aloof = card([cont('RC', (c) => c.flag(c.self, 'immune'))]);
    const guest = card([
      auto(
        when.placed('RC', (e, c) => e.by?.side === c.me),
        (c) => void c.draw(),
      ),
    ]);
    const t = scenario({
      me: { FL: command },
      opp: { FL: steady, FR: aloof, BC: G1, drop: [guest], hand: 0 },
    });
    t.act('FL', '1');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([steady, aloof, null]);
    // To the unit that is called, this is not "your card's ability".
    t.act('FL', '2');
    expect([t.opp.at('BL'), t.opp.count('hand')]).toEqual([guest, 0]);
  });
  test('effects for the end of the turn are put in order with the abilities of that moment (11.9.7)', () => {
    const order: string[] = [];
    const planner = card({
      abilities: [
        act('RC', { limit: 'turn' }, (c) => c.later('turnEnd', 'afterwards')),
        auto(when.turnEnds('RC'), () => void order.push('printed')),
      ],
      grants: { afterwards: later(() => void order.push('set up')) },
    });
    const t = scenario({ me: { FL: planner } });
    t.act('FL').answer({ kind: 'main', do: 'end' });
    if (t.match.decisions[0]?.kind === 'battle') t.answer({ kind: 'battle', attacker: null });
    const d = t.expect('stack');
    // The effect names the paragraph it came from, the first one.
    t.answer({ kind: 'stack', pick: d.items.findIndex((x) => x.text === 1) });
    expect(order).toEqual(['set up', 'printed']);
  });
  test('states and lasting effects are shown to both players, with the card they come from', () => {
    const herald = card([
      act('RC', { limit: 'turn' }, (c) => {
        c.enterState('Final Rush', 'turn');
        c.enterState('Malwyrm', 'fight', c.vg);
        c.rule('opp', { noSentinels: true }, 'turn');
      }),
    ]);
    const t = scenario({ me: { FL: herald } });
    t.act('FL');
    const shown = t.match.view(1);
    expect(shown.sides.map((s) => s.states)).toEqual([['Final Rush'], []]);
    expect(shown.sides[1].effects).toEqual([{ def: herald, text: 1 }]);
    expect(shown.cards[shown.sides[0].circles.V!]!.states).toEqual(['Malwyrm']);
    t.endTurn();
    expect(t.match.view(0).sides[0].states).toEqual([]);
  });
  test('a [CONT] ability can keep a unit in a named state, which the next vanguard still sees (5.2.2)', () => {
    const singer = card([cont('VC', (c) => c.state(c.self, 'UnisonDress'))], { grade: 3 });
    const heir = card(
      [
        auto(
          when.placedBy(['ride'], 'VC', (e) => !!e.previousStates?.includes('UnisonDress')),
          (c) => void c.draw(1),
        ),
        cont('VC', (c) => c.inState('UnisonDress', c.self) && c.give(c.self, { power: 1000 })),
      ],
      { grade: 3 },
    );
    const t = scenario({ phase: 'ride', me: { V: singer, hand: [heir] } });
    const shown = t.match.view(1);
    expect(shown.cards[shown.sides[0].circles.V!]!.states).toEqual(['UnisonDress']);
    t.ride(heir);
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([1, 10_000]);
  });
  test('what happened this turn can be looked up', () => {
    let drawn = 0;
    const nosy = card([
      act('RC', { if: (c) => c.past('retired', (e) => e.side === c.me).length > 0 }, () => void drawn++),
    ]);
    const t = scenario({ me: { FL: nosy, FR: G1, hand: [G2] } });
    expect(t.canAct('FL')).toBe(false);
    t.call(G2, 'FR');
    expect(t.canAct('FL')).toBe(true);
  });
  test('… even about a card that has been shuffled into the deck since', () => {
    const order = card([play({}, () => {})], { kind: 'order', order: 'normal', grade: 0 });
    const recycler = card([
      act('RC', {}, (c) => {
        c.toBottom(c.drop());
        c.shuffle();
      }),
    ]);
    const nosy = card([
      act(
        'RC',
        { if: (c) => c.past('orderPlayed', (_, { card: it }) => it?.order === 'normal').length > 0 },
        () => {},
      ),
    ]);
    const t = scenario({ me: { FL: recycler, FR: nosy, hand: [order], deck: 30 } });
    const [uid] = t.match.game.s.players[t.me.side].hand;
    expect(t.canAct('FR')).toBe(false);
    t.play(order).act('FL');
    // The number it had belongs to another card now.
    expect(t.match.game.card(uid!).def).not.toBe(order);
    expect(t.canAct('FR')).toBe(true);
  });
  test('an ability of the player outlives the card it came from', () => {
    const blessing = card({
      abilities: [act('RC', { cost: [moveSelf('removed')] }, (c) => c.gain('strong', 'fight'))],
      grants: { strong: cont('RC', (c) => c.myTurn && c.give(c.rears(), { power: 5000 })) },
    });
    const t = scenario({ me: { FL: blessing, FR: G2 } });
    t.act('FL');
    expect(t.me.power('FR')).toBe(15_000);
  });
  test('delayed effects skip cards that have become something else', () => {
    const lender = card({
      abilities: [
        act('RC', {}, function* (c) {
          c.later('turnEnd', 'home', yield* c.call(c.drop()[0]!, { to: ['FR'] }));
        }),
      ],
      grants: { home: later((c) => c.toHand(c.targets)) },
    });
    const kept = scenario({ me: { FL: lender, drop: [G1], hand: [G2] } });
    kept.act('FL').call(G2, 'FR').endTurn().until('ride', 'main');
    expect(kept.me.at('FR')).toBe(G2);
    const back = scenario({ me: { FL: lender, drop: [G1] } });
    back.act('FL').endTurn().until('ride', 'main');
    expect(back.me.zone('hand')).toEqual([G1]);
  });
  test('an ability that a unit has twice also waits twice for the end of a battle', () => {
    const farewell = card({
      abilities: [act('RC', { limit: 'turn2' }, (c) => c.grant(c.self, 'goodbye', 'turn'))],
      grants: { goodbye: auto(when.attackEnds('RC'), (c) => void c.energyCharge(1)) },
    });
    const t = scenario({ me: { FL: farewell }, opp: { hand: 0 } });
    t.act('FL').act('FL').battle().attack('FL', 'V').until('battle', 'main', 'ride');
    expect(t.me.energy).toBe(2);
  });
  test('a card can have two races (2.3.4)', () => {
    const both = card([], { race: 'Talisman/Prayer Dragon' });
    const caller = card([act('RC', {}, (c) => void c.draw(c.rears({ race: 'Prayer Dragon' }).length))]);
    const t = scenario({ me: { FL: caller, FR: both } });
    expect(t.act('FL').me.count('hand')).toBe(1);
  });
});

describe('abilities for once a turn', () => {
  test('a limited ability may be saved even when it is free (12.3.5)', () => {
    const once = card([auto(when.attacks('RC'), { limit: 'turn' }, (c) => void c.draw(1))]);
    const t = scenario({ me: { FL: once }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').no();
    expect(t.me.count('hand')).toBe(0);
  });
  test('a limited ability that a unit has twice can be used twice (12.3.2.1)', () => {
    const giver = (gift: Ability) =>
      card({ abilities: [cont('RC', (c) => c.grant(c.vg, 'gift'))], grants: { gift } });
    const active = giver(act('VC', { limit: 'turn' }, (c) => c.energyCharge(1)));
    const t = scenario({ me: { FL: active, FR: active } });
    t.act('V').act('V');
    expect([t.me.energy, t.canAct('V')]).toEqual([2, false]);
    const automatic = giver(auto(when.attacks('VC'), { limit: 'turn' }, (c) => c.energyCharge(1)));
    const u = scenario({ me: { FL: automatic, FR: automatic }, opp: { hand: 1 } });
    u.battle().attack('V', 'V').yes().yes().expect('guard');
    expect(u.me.energy).toBe(2);
  });
  test('an ability used once this turn stays used when its card moves while waiting (12.2.1.2.1)', () => {
    const once = card([
      auto(
        when.vanguardAttacks('RC'),
        { cost: [moveSelf('soul')], limit: 'turn' },
        (c) => void c.energyCharge(1),
      ),
    ]);
    const t = scenario({ me: { V: G3, FL: once }, opp: { hand: 0 } });
    // Given the same ability twice by someone else, it may answer twice; its own only once.
    t.battle().attack('V', 'V').yes();
    expect([t.me.energy, t.me.zone('soul')]).toEqual([1, [once]]);
  });
  test('a limited ability is known to be used up, by both players, until the turn is over', () => {
    const t = scenario({ me: { V: 'D-BT02/001', FL: 'D-BT02/027', soul: 1 } });
    const used = (side: 0 | 1): number[] | undefined => t.match.view(side).cards[t.me.uid('FL')]?.used;
    expect(used(0)).toBeUndefined();
    t.act('FL');
    expect([used(0), used(1)]).toEqual([[2], [2]]);
    t.endTurn();
    expect(used(0)).toBeUndefined();
  });
});

describe('what they ask', () => {
  test('cards that share one of several names do not have different names (12.6.2.2.1)', () => {
    const twin = card([cont('drop', (c) => c.alsoNamed(c.self, 'Blank Grade 1'))]);
    const collector = card([
      act('RC', {}, function* (c) {
        c.toHand(yield* c.choose(c.drop(), { n: 3, upTo: true, distinct: 'name', intent: 'gain' }));
      }),
    ]);
    const t = scenario({ me: { FL: collector, drop: [twin, G1, G2] } });
    const [a, b] = t.match.view(0).sides[0].drop as [number, number, number];
    expect(t.act('FL').expect('cards')).toMatchObject({ max: 2, apart: [[a, b]] });
    expect(() => t.pick(twin, G1)).toThrow('do not go together');
    expect(t.pick(twin, G2).me.count('hand')).toBe(2);
  });
  test('a question about two cards that have to suit each other says which do not', () => {
    const light = (o: { upTo?: true }): string =>
      card([
        act('RC', {}, function* (c) {
          const together = (a: number, b: number): boolean => c.grade(a) + c.grade(b) <= 3;
          c.toHand(yield* c.choose(c.drop(), { n: 2, together, intent: 'gain', ...o }));
        }),
      ]);
    const ask = (upTo: true | undefined, drop: string[]) =>
      scenario({ me: { FL: light({ upTo }), drop } }).act('FL');
    const some = ask(true, [G1, G2, G3]);
    const [g1, g2, g3] = some.match.view(0).sides[0].drop as [number, number, number];
    expect(some.expect('cards')).toMatchObject({
      from: [g1, g2, g3],
      min: 0,
      max: 2,
      apart: [
        [g1, g3],
        [g2, g3],
      ],
    });
    expect(() => some.pick(G1, G3)).toThrow('do not go together');
    expect(some.pick(G1, G2).me.count('hand')).toBe(2);
    // Without two that suit each other, one of them is the most.
    expect(ask(true, [G2, G3]).expect('cards')).toMatchObject({ max: 1 });
    // "Two cards" is not "up to two": what suits no other is no choice, and the only pair there is needs no question.
    const pair = ask(undefined, [G1, G2, G3]);
    expect([pair.asking.kind, pair.me.count('hand'), pair.me.zone('drop')]).toEqual(['main', 2, [G3]]);
    expect(ask(undefined, [G2, G3]).me.count('hand')).toBe(0);
  });
  test('a question that is created but never asked is a mistake in the script', () => {
    const forgetful = (run: Run): string => card([act('RC', {}, run)]);
    const use = (id: string) => () => scenario({ me: { FL: id, drop: 2 } }).act('FL');
    expect(use(forgetful((c) => void c.choose(c.drop(), { intent: 'gain' })))).toThrow('add yield*');
    expect(use(forgetful((c) => void c.search({ into: 'hand' })))).toThrow('add yield*');
    expect(use(forgetful((c) => c.search({ into: 'hand' })))).not.toThrow();
  });
  test('a question says what paying takes, in words and in numbers, for every way to do it', () => {
    const payer = card([
      act('RC', { cost: [either([counterBlast(1)], [energyBlast(3)]), retire(2)] }, () => {}),
      act('RC', { cost: [discard(1), retireSelf()] }, () => {}),
      act('RC', {}, () => {}),
    ]);
    const board = { FL: payer, FR: G1, BL: G1, hand: 1, damage: 1 };
    const asked = (energy: number) => scenario({ me: { ...board, energy } }).expect('main').act;
    expect(asked(3).map(({ cost, prices }) => [cost, prices])).toEqual([
      [
        'Counter-Blast 1 or Energy-Blast 3, Retire 2 rear-guards',
        [
          { counter: 1, rears: 2 },
          { energy: 3, rears: 2 },
        ],
      ],
      ['Discard a card, Retire this unit', [{ fromHand: 1, itself: 1 }]],
      ['', [{}]],
    ]);
    // Only what can be paid is a way.
    expect(asked(2)[0]!.prices).toEqual([{ counter: 1, rears: 2 }]);
  });
  test('a card that counts as two pays for more, and the question says how much is enough', () => {
    const wild = card([cont('hand', (c) => c.flag(c.self, 'doubleDiscard'))]);
    const payer = card([act('RC', { cost: [discard(3)] }, (c) => c.energyCharge(1))]);
    const ask = (...hand: string[]) => scenario({ me: { FL: payer, hand } }).act('FL');
    const t = ask(wild, G1, G2, G3);
    const [first] = t.match.view(0).sides[0].hand;
    expect(t.expect('cards')).toMatchObject({ min: 2, max: 3, worth: { of: { [first!]: 2 }, need: 3 } });
    expect(() => t.pick(G1, G2)).toThrow('not enough');
    expect(t.pick(wild, G2).me.zone('hand')).toEqual([G1, G3]);
    // Counting it as one is allowed as well.
    expect(ask(wild, G1, G2, G3).pick(wild, G1, G2).me.zone('hand')).toEqual([G3]);
    // Two that count as two are too much for three, and still the least there is.
    expect(ask(wild, wild).me).toMatchObject({ energy: 1 });
  });
  test('an effect that heals lets its player choose the card', () => {
    const nurse = card([act('RC', {}, (c) => c.heal())]);
    const t = scenario({ me: { FL: nurse, damage: [G1, G2] } });
    t.act('FL').pick(G2);
    expect([t.me.zone('drop'), t.me.count('damage')]).toEqual([[G2], 1]);
  });
  test('looking through the deck says what will become of the chosen card', () => {
    const asked = (into: 'hand' | 'drop' | 'soul' | 'ride' | 'call') => {
      const seeker = card([
        act('RC', {}, function* (c) {
          yield* c.dig({ look: 3, n: 2, into, others: 'shuffle' });
        }),
      ]);
      const { prompt, intent } = scenario({ me: { FL: seeker } })
        .act('FL')
        .expect('cards');
      return `${intent}: ${prompt}`;
    };
    expect(asked('hand')).toBe('gain: Choose up to 2 cards to take');
    expect(asked('call')).toBe('call: Choose up to 2 cards to call');
    expect(asked('ride')).toBe('gain: Choose up to 2 cards to ride');
    expect(asked('drop')).toBe('arrange: Discard up to 2 cards');
    expect(asked('soul')).toBe('arrange: Put up to 2 cards into your soul');
  });
});
