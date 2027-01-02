/** What becomes of cards that go from one zone to another. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { act, auto, cont, later, overDress, play, when, xoverDress } from '#engine/abilities.ts';
import { moveSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { GROWTH_FACTOR } from '#engine/state.ts';
import type { ListZone } from '#engine/types.ts';
import { card } from '../support/card.ts';
import { G0, G1, G2, G3, scenario } from '../support/scenario.ts';

describe('arriving on the field', () => {
  test('units are placed before the ones on their circles leave (6.2.3.3, 6.2.3.4)', () => {
    const seen: string[] = [];
    const watcher = card([
      auto(
        when.event('placed', 'RC', (e, c) => e.uid !== c.self),
        () => void seen.push('field'),
      ),
    ]);
    const ghost = card([auto(when.event('placed', 'drop'), () => void seen.push('drop'))]);
    const caller = card([
      act('RC', {}, function* (c) {
        yield* c.callFrom(c.hand(), { n: 2, to: ['FL', 'FR'] });
      }),
    ]);
    const t = scenario({ me: { FL: watcher, FR: ghost, BC: caller, hand: [G1, G2] } });
    t.act('BC').to('FL');
    while (t.match.decisions[0]?.kind === 'stack') t.answer({ kind: 'stack', pick: 0 });
    // Both arrivals are seen from the field by the one that makes room, and none from the drop zone.
    expect(seen).toEqual(['field', 'field']);
    expect(t.me.zone('drop').sort()).toEqual([watcher, ghost].sort());
  });
  test('units called together see each other arrive', () => {
    const social = card([
      auto(
        when.event('placed', 'RC', (e, c) => e.uid !== c.self && e.side === c.me),
        (c) => void c.draw(1),
      ),
    ]);
    const caller = card([
      act('RC', {}, function* (c) {
        yield* c.call(c.drop());
      }),
    ]);
    const t = scenario({ me: { FL: caller, drop: [social, G1] } });
    t.act('FL').to('FR').to('BL');
    expect(t.me.count('hand')).toBe(1);
  });
  test('a unit that can only be called by its own ability stays where it is when another card chooses it', () => {
    const [TWINPULSIVE, MOMOKKE, VARGA] = ['DZ-BT04/001', 'DZ-BT06/044', 'DZ-BT01/001'];
    const t = scenario({ me: { V: VARGA, hand: [TWINPULSIVE], energy: 3, deck: [MOMOKKE] } });
    t.call(TWINPULSIVE, 'FL').yes().pick(MOMOKKE).until('main');
    expect([t.me.zone('deck').includes(MOMOKKE), t.me.zone('drop')]).toEqual([true, []]);
  });
  test('a unit without a circle that it may stand on does not keep the others from being called', () => {
    const [CRISTIANOS, KOOCY] = ['DZ-TD05/001', 'D-SS01/048'];
    const me = { V: CRISTIANOS, BC: G2, drop: [KOOCY, G1], energy: 4, deck: [G3, G3, G3] };
    const t = scenario({ me });
    t.match.game.lock([t.me.uid('BC')], null);
    t.act('V').pick(KOOCY, G1).to('FL');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([G1, [KOOCY, G3, G3]]);
  });
  test('a card that would be called goes elsewhere if something says so, and nobody makes room for it', () => {
    const shy = card([
      cont('anywhere', (c) =>
        c.reroute(c.self, (to, by) => (to === 'circle' && !by ? { to: 'drop' } : null)),
      ),
    ]);
    const host = card([
      act('RC', {}, function* (c) {
        yield* c.callFrom(c.hand(), { to: ['FL'] });
      }),
    ]);
    const t = scenario({ me: { FL: G2, BL: host, hand: [shy, shy] } });
    t.call(shy, 'FL');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([G2, [shy]]);
    t.act('BL').until('main');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([shy, [shy, G2]]);
  });
  test('an order chosen for a call goes to the drop zone instead (4.4.3)', () => {
    const TWINCAST = 'DZ-BT03/043';
    const caller = card([
      act('RC', {}, function* (c) {
        const called = yield* c.callFrom(c.hand(), { n: 2 });
        if (called.length === 1) c.energyCharge(1);
      }),
    ]);
    const t = scenario({ me: { FL: caller, hand: [TWINCAST, G1, G2] } });
    t.act('FL').pick(TWINCAST, G1).to('FR');
    expect([t.me.at('FR'), t.me.zone('drop'), t.me.energy]).toEqual([G1, [TWINCAST], 1]);
  });
  test('an overDress goes where its unit is, an XoverDress to any rear-guard circle (6.7.2, 6.8.3)', () => {
    const over = card([overDress((c) => c.rears({ at: 'BC' }).map((u) => [u]))]);
    const xover = card([xoverDress((c) => [c.rears({ grade: 1 })])]);
    const me = { BC: G1, BL: G1, FL: G2, hand: [over, xover] };
    const refused = scenario({ me });
    expect(() => refused.dressAt('FR', over, 'BC')).toThrow('cannot be placed there');
    expect(refused.dress(over, 'BC').me.at('BC')).toBe(over);

    // On a free circle, both units leave theirs. On an occupied one, the unit there is retired (6.8.3.4).
    const free = scenario({ me }).dressAt('FR', xover, 'BC', 'BL');
    expect([free.me.at('FR'), free.me.at('BC'), free.me.at('BL'), free.me.at('FL')]).toEqual([
      xover,
      null,
      null,
      G2,
    ]);
    const taken = scenario({ me }).dressAt('FL', xover, 'BC', 'BL');
    expect([taken.me.at('FL'), taken.me.zone('drop')]).toEqual([xover, [G2]]);
  });
  test('overDress stacks a unit, which then counts as dressed', () => {
    const coat = card([
      overDress((c) => c.rears({ grade: 1 }).map((u) => [u])),
      cont('RC', (c) => c.is(c.self, { dressed: true }) && c.give(c.self, { power: 10_000 })),
    ]);
    const t = scenario({ me: { FL: G1, hand: [coat] } });
    t.dress(coat, 'FL');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.count('drop')]).toEqual([coat, 20_000, 0]);
  });
  test('units that change places with the vanguard arrive standing (4.9.2.3.1)', () => {
    const understudy = card([act('RC', { limit: 'turn' }, (c) => c.swap(c.self, c.vg))]);
    const t = scenario({ me: { FL: understudy, V: 'BLANK/3', rested: ['FL', 'V'] } });
    t.act('FL');
    expect([t.me.at('V'), t.me.at('FL')]).toEqual([understudy, 'BLANK/3']);
    expect([t.me.rested('V'), t.me.rested('FL')]).toEqual([false, false]);
  });
  test('units that arrive at the end of a turn no longer have what lasted until then (9.11.9, 9.11.10)', () => {
    let power = 0;
    const late = card([
      auto(when.turnEnds('RC'), (c) => {
        power = c.power(c.vg);
      }),
    ]);
    const caller = card([
      act('RC', { limit: 'turn' }, (c) => c.give(c.vg, { power: 5000 }, 'turn')),
      auto(when.turnEnds('RC'), (c) => c.call(c.hand(), { to: ['FR'] })),
    ]);
    scenario({ me: { FL: caller, hand: [late] } })
      .act('FL')
      .endTurn();
    expect(power).toBe(13_000);
  });
});

describe('leaving the field', () => {
  test('whatever goes from the field to the drop zone is retired, and from hand discarded (7.18.2, 7.9.2)', () => {
    const leaver = card([act('RC', { cost: [moveSelf('drop')] }, (c) => c.toDrop(c.hand()))]);
    const held = card([auto(when.discarded(), (c) => void c.draw(1))]);
    const witness = card([auto(when.event('retired', 'RC'), (c) => void c.energyCharge(1))]);
    const t = scenario({ me: { FL: leaver, FR: witness, hand: [held] } });
    t.act('FL');
    while (t.match.decisions[0]?.kind === 'stack') t.answer({ kind: 'stack', pick: 0 });
    expect([t.me.energy, t.me.zone('drop').sort()]).toEqual([1, [held, leaver].sort()]);
    expect(t.me.count('hand')).toBe(1);
  });
  test('a unit that intercepts keeps its originalDress (6.7.5)', () => {
    const worn = card([cont('GC', (c) => c.under(c.self).length && c.give(c.self, { shield: 5000 }))], {
      grade: 2,
    });
    const t = scenario({ me: { FL: G2, FR: G3 }, opp: { FR: worn, under: { FR: [G1] }, hand: 1 } });
    t.battle().attack('FR', 'V').guard('FR').noGuard();
    expect(t.opp.zone('drop').toSorted()).toEqual([G1, worn].toSorted());
    expect(t.opp.count('gc')).toBe(0);
  });
  test('originalDress from the main deck does not follow a card into the ride deck (6.7.5.2)', () => {
    const coat = card([overDress((c) => c.rears({ grade: 1 }).map((u) => [u]))]);
    const sink = card([act('RC', {}, (c) => c.toBottom(c.rears({ dressed: true })))]);
    const t = scenario({ me: { FL: G1, FR: sink, hand: [coat] } });
    t.match.game.card(t.expect('main').dress[0]!.uid).home = 'ride';
    t.dress(coat, 'FL').act('FR');
    expect([t.me.zone('ride'), t.me.zone('deck').slice(-1), t.me.count('deck')]).toEqual([[coat], [G1], 21]);
  });
  test('abilities see a unit that leaves as it was on the field (11.9.6.1.2)', () => {
    const lifter = card([
      cont('RC', (c) => c.give(c.rears({ other: true }), { grade: 1 })),
      auto(
        when.event('retired', 'RC', (e, c) => c.is(e.uid, { grade: 3 })),
        (c) => void c.draw(1),
      ),
    ]);
    const t = scenario({ me: { FL: lifter, FR: G2, hand: [G1] } });
    expect(t.call(G1, 'FR').me.count('hand')).toBe(1);
  });
  test('but what counts cards in the drop zone finds it there as it is now', () => {
    const lifter = card([
      cont('RC', (c) => c.give(c.rears({ other: true }), { grade: 1 })),
      // Any ability that looks at the match while the unit leaves.
      auto(
        when.event('retired', 'RC', (_, c) => c.power(c.self) < 0),
        () => {},
      ),
    ]);
    const scholar = card([cont('RC', (c) => c.give(c.self, { power: 1000 * c.drop({ grade: 3 }).length }))]);
    const t = scenario({ me: { FL: lifter, BL: scholar, FR: G2, hand: [G1] } });
    expect(t.call(G1, 'FR').me.power('BL')).toBe(10_000);
  });
  test('the next vanguard sees the names its predecessor had on the circle', () => {
    const masked = card([cont('VC', (c) => c.alsoNamed(c.self, 'Old Hero'))], { grade: 3 });
    const heir = card(
      [
        auto(
          when.placed('VC', (e, c) => c.is(e.previous!, { name: 'Old Hero' })),
          (c) => void c.draw(1),
        ),
      ],
      {
        grade: 3,
      },
    );
    const t = scenario({ phase: 'ride', me: { V: masked, hand: [heir] } });
    expect(t.ride(heir).me.count('hand')).toBe(1);
  });
  test('an ability given to a unit still sees it being retired (11.9.6.1.2)', () => {
    const giver = card({
      abilities: [act('RC', {}, (c) => c.grant(c.rears({ other: true }), 'back', 'turn'))],
      grants: { back: auto(when.retired(), (c) => c.toHand(c.self)) },
    });
    const t = scenario({ me: { FL: giver, FR: G1, hand: [G2] } });
    t.act('FL').call(G2, 'FR');
    expect(t.me.zone('hand')).toEqual([G1]);
  });
  test('a unit whose abilities do nothing does not react to leaving either (11.9.6.1.2)', () => {
    const farewell = (grade: number) =>
      card([auto(when.rodeUpon(), (c) => void c.draw(1)), auto(when.retired(), (c) => void c.draw(1))], {
        grade,
      });
    const silencer = card([act('RC', {}, (c) => c.flag(c.units(), 'noAuto', 'turn'))]);
    const [leader, unit] = [farewell(3), farewell(1)];
    const recruiter = card([act('RC', {}, (c) => c.ride(c.hand({ grade: 3 })[0]!))]);
    const board = { me: { V: leader, FL: silencer, FR: unit, BL: recruiter, hand: [G3, G1] } };
    const talking = scenario(board).act('BL').call(G1, 'FR');
    expect(talking.me.count('hand')).toBe(2);
    const silent = scenario(board).act('FL').act('BL').call(G1, 'FR');
    expect(silent.me.count('hand')).toBe(0);
  });
  test('an ability given to a vanguard sees it being ridden over', () => {
    const giver = card({
      abilities: [
        act('RC', { limit: 'turn' }, (c) => c.grant(c.vg, 'bye', 'turn')),
        act('RC', {}, (c) => c.ride(c.hand()[0]!)),
      ],
      grants: { bye: auto(when.rodeUpon(), (c) => void c.draw(1)) },
    });
    const t = scenario({ me: { FL: giver, hand: [G3] } });
    t.act('FL', '1').act('FL', '2');
    expect(t.me.count('hand')).toBe(1);
  });
  test('units that leave together see each other go', () => {
    const mourner = card([
      auto(
        when.event('moved', 'RC', (e, c) => e.uid !== c.self && e.side === c.me && e.to === 'hand'),
        (c) => void c.draw(1),
      ),
    ]);
    const recall = card([act('RC', {}, (c) => c.toHand(c.rears({ other: true })))]);
    const t = scenario({ me: { FL: recall, FR: mourner, BR: G1 } });
    t.act('FL');
    // Both units, and the card drawn for the other one's return.
    expect(t.me.count('hand')).toBe(3);
  });
  test('units that make room for a joint call leave together (6.2.3.3)', () => {
    const sizes: number[] = [];
    const counting = card([
      auto(when.event('retired', 'RC'), (c) => {
        sizes.push(c.on('retired').together.length);
      }),
      act('RC', {}, function* (c) {
        yield* c.call(c.drop());
      }),
    ]);
    const t = scenario({ me: { FL: counting, FR: G1, BR: G1, drop: [G2, G2] } });
    t.act('FL').to('FR').to('BR');
    expect(sizes).toEqual([2, 2]);
  });
  test('an imprisoned card does nothing for its captor (17.5.2.1)', () => {
    const spy = card([auto(when.movedTo('order'), (c) => void c.draw(1))]);
    const jailer = card([act('RC', {}, (c) => c.g.move(c.oppRears(), 'order', { side: c.me }))]);
    const t = scenario({ me: { FL: jailer }, opp: { FL: spy } });
    t.act('FL');
    expect([t.me.count('hand'), t.opp.count('hand')]).toEqual([0, 0]);
  });
  test('an effect does not follow its card once that has become something else (4.1.8, 6.3.5.1)', () => {
    // The example of the rules: it is put from the soul into the drop zone before it can be called.
    const eager = card([
      auto(when.rodeUpon(), { cost: [soulBlast(1)] }, (c) => c.energyCharge(1)),
      auto(when.rodeUpon(), (c) => c.call(c.self, { to: ['FL'] })),
    ]);
    const ride = () => scenario({ phase: 'ride', me: { V: eager, hand: [G3] } }).ride(G3);
    const blasted = ride().answer({ kind: 'stack', pick: 0 }).yes();
    expect([blasted.me.at('FL'), blasted.me.zone('drop')]).toEqual([null, [eager]]);
    expect(ride().answer({ kind: 'stack', pick: 1 }).me.at('FL')).toBe(eager);
  });
  test('nor the card that its event was about, which could be any card once a deck is shuffled', () => {
    const buried = card([
      auto(when.retired(), (c) => {
        c.toBottom(c.drop());
        c.shuffle();
      }),
    ]);
    const friend = card([auto(when.event('retired', 'RC'), (c) => c.toHand(c.on('retired').uid))]);
    const t = scenario({ me: { FL: buried, FR: friend, hand: [G2] } });
    t.call(G2, 'FL').first(buried);
    expect([t.me.count('hand'), t.me.count('drop')]).toEqual([0, 0]);
    const other = scenario({ me: { FL: buried, FR: friend, hand: [G2] } });
    expect(other.call(G2, 'FL').first(friend).me.zone('hand')).toEqual([buried]);
  });
  test('an effect for later does not find its card again if that has moved in the meantime', () => {
    const boomerang = card({
      abilities: [act('RC', { limit: 'turn' }, (c) => c.later('turnEnd', 'stronger'))],
      grants: { stronger: later((c) => c.toHand(c.self)) },
    });
    const recall = card([
      act('RC', {}, function* (c) {
        const [unit] = c.rears({ other: true });
        c.toHand(unit!);
        yield* c.call(unit!, { to: ['FL'] });
      }),
    ]);
    const t = scenario({ me: { FL: boomerang, FR: recall } });
    t.act('FL').act('FR').endTurn();
    expect(t.me.at('FL')).toBe(boomerang);
  });
  test('what happened to a card earlier in the turn is still known after it has been shuffled into the deck', () => {
    const codex = card([play({}, (c) => c.toBottom(c.self))], { kind: 'order', order: 'normal', grade: 1 });
    const scholar = card([
      cont('RC', (c) => {
        const read = c.past('orderPlayed', (_, then) => then.is({ order: 'normal' })).length;
        c.give(c.self, { power: 5000 * read });
      }),
      act('RC', {}, (c) => c.shuffle()),
    ]);
    const t = scenario({ me: { FL: scholar, hand: [codex], deck: Array(30).fill(G1) } });
    t.play(codex);
    const strong = t.me.power('FL');
    // Wherever the order lies now, its number stands for a plain unit.
    for (let i = 0; i < 4; i++) expect(t.act('FL').me.power('FL')).toBe(strong);
  });
  test('but a card that is chosen anew counts, even if the effect once belonged to it', () => {
    const phoenix = card({
      abilities: [act('RC', { limit: 'turn' }, (c) => c.later('turnEnd', 'rise'))],
      grants: {
        rise: later(function* (c) {
          c.toHand(yield* c.choose(c.drop(), { intent: 'gain' }));
        }),
      },
    });
    const pyre = card([act('RC', {}, (c) => void c.retire(c.rears({ other: true })))]);
    const t = scenario({ me: { FL: phoenix, FR: pyre } });
    t.act('FL').act('FR').endTurn();
    expect(t.me.zone('hand')).toEqual([phoenix]);
  });
  test('cards that were in the ride deck go back there, face up for everyone to see (4.18.4, 4.18.5)', () => {
    const guide = card([
      act('RC', {}, (c) => c.ride(c.hand({ grade: 3 })[0]!)),
      act('RC', {}, (c) => c.toBottom(c.soul())),
    ]);
    const t = scenario({ phase: 'ride', me: { V: G1, FL: guide, ride: [G2], hand: [G0, G3] } });
    t.ride(G2, G0).act('FL', '1').act('FL', '2');
    expect([t.me.zone('ride'), t.me.zone('deck').slice(-1), t.me.count('soul')]).toEqual([[G2], [G1], 0]);
    const { cards, sides } = t.match.view(1);
    expect(sides[0].ride.map((u) => cards[u]!.def)).toEqual([G2]);
  });
  test('a token that is locked is gone at once (15.4.3.3)', () => {
    const t = scenario({ me: { FL: 'TOKEN/shadow-army', FR: G1 } });
    t.match.game.lock([t.me.uid('FL'), t.me.uid('FR')], null);
    expect([t.me.at('FL'), t.match.game.isLocked(0, 'FR')]).toEqual([null, true]);
  });
  test('a unit that has already moved cannot be put into soul as a payment', () => {
    const swift = card([auto(when.attackEnds('RC'), { cost: [moveSelf('soul')] }, (c) => void c.draw(1))]);
    const bouncer = card([auto(when.event('battleEnded', 'RC'), (c) => c.toHand(c.rears({ other: true })))]);
    const t = scenario({ me: { FL: swift, FR: bouncer }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V').first(bouncer);
    expect(t.me.zone('hand')).toEqual([swift]);
    expect(t.asking.kind).toBe('battle');
  });
});

describe('a growth factor', () => {
  /** A card that grows from any unit of grade 0, and may leave it behind again. */
  const grown = card([
    cont('hand/drop', (c) => c.growsFrom(c.self, { grade: 0 })),
    act('RC', {}, (c) => c.leaveGrowthFactor({ rest: true })),
  ]);
  /** Does something with the first rear-guard of the front row. */
  const acting = (run: (c: Ctx, unit: number) => void): string =>
    card([act('RC', {}, (c) => run(c, c.rears({ row: 'front' })[0]!))]);

  test('is the unit that such a card is called onto, by whatever it is called (17.15.6.2)', () => {
    const t = scenario({ me: { FL: G0, FR: G1, hand: [grown, grown] } })
      .call(grown, 'FL')
      .call(grown, 'FR');
    expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[G0], [G1]]);
    const caller = card([act('RC', {}, (c) => c.call(c.drop(), { to: ['FL'] }))]);
    const other = scenario({ me: { FL: G0, BC: caller, drop: [grown] } }).act('BC');
    expect([other.me.zone('gauge'), other.me.zone('drop')]).toEqual([[G0], []]);
  });
  test('stays the same unit, and is what it was before when it is left behind (17.15.6.2.1, 17.15.6.7)', () => {
    const seed = card([act('RC', { limit: 'turn' }, (c) => c.give(c.self, { power: 5000 }, 'turn'))], {
      grade: 0,
    });
    const t = scenario({ me: { FL: seed, hand: [grown] } })
      .act('FL')
      .call(grown, 'FL');
    expect([t.me.power('FL'), t.canAct(seed)]).toEqual([10_000, false]);
    t.act('FL');
    expect([t.me.at('FL'), t.me.rested('FL'), t.me.power('FL')]).toEqual([seed, true, 15_000]);
    expect([t.canAct('FL'), t.me.zone('hand'), t.me.zone('gauge')]).toEqual([false, [grown], []]);
  });
  test('goes wherever its unit goes (17.15.6.4)', () => {
    for (const [zone, run] of [
      ['hand', (c, unit) => c.toHand(unit)],
      ['soul', (c, unit) => c.toSoul(unit)],
      ['bind', (c, unit) => c.toBind(unit)],
      ['drop', (c, unit) => void c.retire(unit)],
    ] as [ListZone, (c: Ctx, unit: number) => void][]) {
      const t = scenario({ me: { FL: G0, BC: acting(run), hand: [grown] } })
        .call(grown, 'FL')
        .act('BC');
      expect([t.me.zone(zone).toSorted(), t.me.count('gauge')]).toEqual([[G0, grown].toSorted(), 0]);
    }
  });
  test('stays beneath a unit that changes its circle, is locked, or guards (7.30.7)', () => {
    const locker = acting((c, unit) => void c.unlock(c.lock(unit)));
    const t = scenario({ me: { BL: G0, BC: locker, hand: [grown] } }).call(grown, 'BL');
    t.answer({ kind: 'main', do: 'move', from: 'BL', to: 'FL' }).act('BC');
    expect(t.match.game.growthFactorOf(t.me.uid('FL'))).toBeDefined();
    const other = scenario({
      active: 'opp',
      phase: 'battle',
      me: { FL: grown, gauges: { [GROWTH_FACTOR]: [G0] }, gaugesOn: 'FL', hand: 1 },
    });
    other.attack('V', 'V').guard('FL');
    expect(other.me.zone('gauge')).toEqual([G0]);
    expect(other.noGuard().me.zone('drop').toSorted()).toEqual([G0, grown].toSorted());
  });
});

test('a bound card that lies face down has no name, grade or abilities (4.12.4)', () => {
  const helper = card([act('bind', {}, (c) => void c.draw(1))]);
  const binder = card([
    act('RC', { limit: 'turn' }, (c) => {
      c.toBind(c.drop(), { faceDown: true });
      c.give(
        c.self,
        { power: 1000 * c.bind({ grade: 2 }).length + 100 * c.bind({ up: false }).length },
        'turn',
      );
    }),
  ]);
  const t = scenario({ me: { FL: binder, drop: [helper] } });
  t.act('FL');
  expect(t.me.power('FL')).toBe(10_100);
  expect(t.expect('main').act).toEqual([]);
});
