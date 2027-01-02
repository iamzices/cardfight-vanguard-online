/** Finer points of the battle phase. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { act, auto, cont, later, when } from '#engine/abilities.ts';
import { card } from '../support/card.ts';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

describe('battles', () => {
  test('abilities that wait for a hit come before the loser is retired (10.7.1.6 to 10.7.1.10)', () => {
    let seen = -1;
    const watcher = card([
      auto(when.hits('RC'), (c) => {
        seen = c.oppRears().length;
      }),
    ]);
    scenario({ me: { FL: watcher }, opp: { FR: G2, hand: 0 } })
      .battle()
      .attack('FL', 'FR');
    expect(seen).toBe(1);
  });
  test('a unit that arrives at the end of a battle still gets its own ability for that moment (10.8.1.3)', () => {
    const late = card([auto(when.vanguardAttackEnds('RC'), (c) => c.give(c.self, { power: 1000 }, 'turn'))]);
    const caller = card([
      auto(when.vanguardAttackEnds('RC'), function* (c) {
        yield* c.callFrom(c.hand(), { to: ['FR'] });
      }),
    ]);
    const t = scenario({ me: { FL: caller, hand: [late] }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('battle');
    expect([t.me.at('FR'), t.me.power('FR')]).toEqual([late, 11_000]);
  });
  test('an attacker that comes back at the end of its battle is a new unit and has not attacked', () => {
    const restless = card([
      auto(when.attackEnds('RC'), function* (c) {
        c.toHand(c.self);
        yield* c.call(c.self, { to: ['FL'] });
        c.energyCharge(1);
      }),
    ]);
    const t = scenario({ me: { FL: restless }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V').until('battle', 'main', 'ride');
    expect([t.me.at('FL'), t.me.energy]).toEqual([restless, 1]);
  });
  test('an attack that is stopped does not hit, and neither does one whose attacker has left (10.7.1.7)', () => {
    const trap = card([auto(when.guards(), (c) => void c.retire(c.battle!.attacker))], {
      grade: 1,
      shield: 0,
    });
    const misses = (guardian?: string): number => {
      let count = 0;
      const watcher = card([
        auto(
          when.event('missed', 'RC', (e, c) => e.side === c.me),
          () => void count++,
        ),
      ]);
      const t = scenario({
        me: { FL: G2, FR: G2, BR: watcher },
        opp: { V: G1, hand: guardian ? [guardian] : 0 },
      });
      t.battle().attack('FL', 'V');
      if (guardian) t.guard(guardian);
      return count;
    };
    expect([misses(), misses(G1), misses(trap)]).toEqual([0, 1, 1]);
  });
  test('a booster that leaves stops boosting, even if the card is called again at once (7.47.1.2)', () => {
    const recall = auto(when.vanguardAttacks('VC'), function* (c) {
      const [booster] = c.units({ at: 'BC' });
      c.toHand(booster!);
      yield* c.call(booster!, { to: ['BC'] });
    });
    const attack = (caller: string): number => {
      const t = scenario({ me: { V: caller, BC: G1 }, opp: { hand: [G1] } });
      return t.battle().attack('V', 'V', true).until('guard').match.game.attackPower();
    };
    expect(attack(G3)).toBe(13_000 + 8000);
    expect(attack(card([recall], { grade: 3, power: 13_000 }))).toBe(13_000);
  });
  test('a unit keeps what applies to it when it intercepts (4.1.8)', () => {
    const wall = card([act('RC', {}, (c) => c.give(c.self, { shield: 5000 }, 'opponentTurn'))]);
    const t = scenario({ me: { FL: wall, hand: [G1] }, opp: { hand: 0 } });
    t.act('FL').endTurn().until('battle');
    const uid = t.me.uid('FL');
    t.attack('V', 'V').guard('FL');
    expect([t.match.game.card(uid).zone, t.match.game.shield(uid)]).toEqual(['gc', 10_000]);
  });
  test('“until end of that battle” means nothing outside a battle (11.3.1.2.1)', () => {
    const early = card([act('RC', {}, (c) => c.give(c.self, { power: 5000 }, 'battle'))]);
    const t = scenario({ me: { FL: early } });
    expect(t.act('FL').me.power('FL')).toBe(10_000);
  });
  test('but it means the attack that the same ability orders (7.36.4)', () => {
    const order = (rests: boolean): string =>
      card([
        act('RC', { limit: 'turn' }, (c) => {
          c.dominate(c.self, 'vanguard');
          c.give(c.self, { power: 5000 }, 'battle');
          if (rests) c.rest(c.self);
        }),
      ]);
    const t = scenario({ me: { FL: order(false) }, opp: { hand: 1 } }).act('FL');
    expect(t.attacking).toBe(15_000);
    expect(t.noGuard().me.power('FL')).toBe(10_000);
    // Nothing is left of it either if the unit cannot attack.
    expect(
      scenario({ me: { FL: order(true) } })
        .act('FL')
        .me.power('FL'),
    ).toBe(10_000);
  });
  test('what the last damage sets off comes before the abilities that wait for the hit (10.7.1.5, 10.7.1.6)', () => {
    const order: string[] = [];
    const nurse = card([
      auto(
        when.event('moved', 'RC', (e, c) => e.to === 'damage' && e.side === c.me),
        () => void order.push('damage'),
      ),
    ]);
    const striker = card([auto(when.hitsVanguard('VC'), () => void order.push('hit'))], {
      grade: 3,
      power: 13_000,
    });
    scenario({ me: { V: striker }, opp: { FL: nurse } })
      .battle()
      .attack('V', 'V')
      .noGuard();
    expect(order).toEqual(['damage', 'hit']);
  });
  test('a unit that was hit but has become another one is not retired (10.7.1.10)', () => {
    const shaker = card([
      auto(when.hits('RC'), function* (c) {
        const [unit] = c.oppRears();
        c.toHand(unit!);
        yield* c.asOpponent().call(unit!, { to: ['FL'] });
      }),
    ]);
    const t = scenario({ me: { FL: shaker }, opp: { FL: G2, hand: 0 } });
    expect(t.battle().attack('FL', 'FL').opp.at('FL')).toBe(G2);
  });
  test('guardians leave as soon as nobody is being attacked any more (13.4.1)', () => {
    let guardians = -1;
    const rescuer = card([auto(when.guards(), (c) => c.toHand(c.rears({ at: 'FL' })))], { grade: 1 });
    const seer = card(
      [
        auto(when.driveChecks('VC'), (c) => {
          guardians = c.oppGuardians().length;
        }),
      ],
      { grade: 3, power: 13_000 },
    );
    const t = scenario({ me: { V: seer }, opp: { FL: G2, hand: [rescuer, G1] } });
    t.battle().attack('V', 'FL').guard(rescuer);
    expect([guardians, t.opp.zone('drop')]).toEqual([0, [rescuer]]);
  });
  test('the guard step goes on when the attacker has left, as long as someone is attacked (10.5.1.2.1.1)', () => {
    const trap = card(
      [
        auto(when.guards(), (c) => {
          c.retire(c.battle!.attacker);
        }),
      ],
      { grade: 1 },
    );
    const t = scenario({ me: { FL: G2, BL: G1 }, opp: { hand: [trap, G1] } });
    t.battle().attack('FL', 'V', true).guard(trap);
    // Nothing attacks any more, but more cards may still be called for what they do.
    expect(t.expect('guard').targets[0]).toMatchObject({ attack: 0 });
    t.guard(G1);
    expect(t.opp.count('damage')).toBe(0);
  });
  test('what ends with a battle ends before the next attack is chosen (10.8.1.2, 10.8.1.3)', () => {
    // The sixth damage does not count as long as this battle lasts.
    const mercy = card([auto(when.attacks('RC'), (c) => c.rule('opp', { loseAt: 9 }, 'battle'))], {
      power: 13_000,
    });
    const t = scenario({ me: { FL: mercy, FR: G2 }, opp: { damage: 5, hand: 0 } });
    t.battle().attack('FL', 'V');
    expect([t.opp.count('damage'), t.match.winner]).toEqual([6, 0]);
  });
  test('an attacker that is called back in its own battle has its own power again', () => {
    let power = 0;
    const comet = card([
      auto(when.attacks('RC'), function* (c) {
        c.toHand(c.self);
        yield* c.call(c.self, { to: ['FL'] });
        power = c.power(c.self);
      }),
    ]);
    scenario({ me: { FL: comet, BL: G1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true);
    expect(power).toBe(10_000);
  });
  test('“at the end of that battle” means nothing outside a battle (11.3.1.2.1)', () => {
    const early = card({
      abilities: [act('RC', { limit: 'turn' }, (c) => c.later('battleEnd', 'charge'))],
      grants: { charge: later((c) => c.energyCharge(1)) },
    });
    const t = scenario({ me: { FL: early, FR: G2 }, opp: { hand: 0 } });
    expect(t.act('FL').battle().attack('FR', 'V').me.energy).toBe(0);
  });
  test('an attack on several units hits each of them (10.7.1.6.1)', () => {
    const sweeping = card([
      cont('RC', (c) => c.flag(c.self, 'attacksAllFront')),
      auto(when.hits('RC'), (c) => void c.draw(1)),
      auto(when.hitsVanguard('RC'), (c) => void c.soulCharge(1)),
    ]);
    const t = scenario({ me: { FL: sweeping }, opp: { V: 'BLANK/1', FL: G1, FR: G1, hand: 0 } });
    const soul = t.me.count('soul');
    t.battle().attack('FL', 'V');
    // Four abilities wait at the same time, and their player puts them in order.
    while (t.match.decisions[0]?.kind === 'stack') t.answer({ kind: 'stack', pick: 0 });
    expect(t.me.count('hand')).toBe(3);
    expect(t.me.count('soul')).toBe(soul + 1);
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.count('damage')]).toEqual([null, null, 1]);
  });
  test('a change of what is attacked leaves that unit as the only one (7.38.1.1)', () => {
    const sweeping = card([cont('RC', (c) => c.flag(c.self, 'attacksAllFront'))]);
    const evasive = card([auto(when.attacked('VC'), (c) => c.redirect(c.rears({ at: 'FL' })[0]!))]);
    const t = scenario({ me: { FL: sweeping }, opp: { V: evasive, FL: G1, FR: G1, hand: [G1] } });
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').targets.map(({ uid }) => uid)).toEqual([t.opp.uid('FL')]);
    t.guard(G1);
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.count('damage')]).toEqual([G1, G1, 0]);
    const late = card([auto(when.attacked('VC'), (c) => c.redirect(c.rears({ at: 'BL' })[0]!))]);
    const u = scenario({ me: { FL: G2 }, opp: { V: late, BL: G1, hand: 0 } });
    u.battle().attack('FL', 'V');
    expect([u.opp.at('BL'), u.opp.count('damage')]).toEqual([null, 0]);
  });
  test('an attack that hits none of the units it is made on does not hit (10.7.1.7)', () => {
    const sweeping = card([
      cont('RC', (c) => c.flag(c.self, 'attacksAll')),
      auto(
        when.event('missed', 'RC', (e, c) => e.uid === c.self),
        (c) => void c.draw(1),
      ),
    ]);
    const attack = (BC?: string) =>
      scenario({ me: { FL: sweeping }, opp: { V: G3, FR: G3, ...(BC && { BC }) } })
        .battle()
        .attack('FL', 'V');
    expect(attack().me.count('hand')).toBe(1);
    // The back row is attacked as well, and one hit is enough.
    const hit = attack(G1);
    expect([hit.me.count('hand'), hit.opp.at('BC')]).toEqual([0, null]);
  });
  test('a changed attack is made on the new unit, and counts as an attack on it from the start (7.38, 10.1.5)', () => {
    let onVanguards = -1;
    const turned = (besides: boolean, BC = G1) => {
      const turning = card([
        auto(when.attacks('RC'), (c) => c.redirect(c.oppRears({ row: 'back' }), { besides })),
        auto(when.attackEnds('RC'), (c) => {
          onVanguards = c.past('attacked', (e) => e.targets.includes(c.oppVg)).length;
        }),
      ]);
      const t = scenario({ me: { FL: turning }, opp: { V: 'BLANK/1', BC, hand: 0 } });
      t.battle().attack('FL', 'V');
      return [t.opp.at('BC'), t.opp.count('damage'), onVanguards];
    };
    expect(turned(false)).toEqual([null, 0, 0]);
    expect(turned(true)).toEqual([null, 1, 1]);
    // It stays as it is if the new unit cannot be attacked.
    const untouchable = card([cont('RC', (c) => c.flag(c.self, 'cannotBeAttacked'))]);
    expect(turned(false, untouchable)).toEqual([untouchable, 1, 1]);
  });
  test('whoever is put on (GC) guards a unit its player chooses, if several are attacked (10.4.1.10)', () => {
    const wave = card([cont('RC', (c) => c.flag(c.self, 'attacksAllFront'))], { power: 13_000 });
    const chief = card([
      auto(when.event('guardStep', 'RC'), function* (c) {
        yield* c.toGuard(c.hand({ maxGrade: 2 }));
      }),
    ]);
    const attack = (attacker: string) =>
      scenario({ me: { FL: attacker }, opp: { FL: G2, BL: chief, hand: [G1, G2, G3] } })
        .battle()
        .attack('FL', 'V');
    const several = attack(wave);
    // Each of the two cards is asked about, and both arrive together.
    expect(several.expect('cards', 'opp').from).toHaveLength(2);
    several.pick('FL');
    expect(several.opp.count('gc')).toBe(0);
    several.pick('V');
    const defence = several.expect('guard').targets.map(({ defence: d }) => d);
    expect(defence.toSorted((a, b) => a - b)).toEqual([15_000, 18_000]);
    // With a single unit attacked there is nothing to choose.
    expect(attack(G2).expect('guard').targets[0]!.defence).toBe(23_000);
  });
  test('units moved to (GC) by the attacker’s ability guard for their own player, who chooses', () => {
    const pusher = card([
      cont('RC', (c) => c.flag(c.self, 'attacksAllFront')),
      auto(when.attacks('RC'), function* (c) {
        yield* c.toGuard(c.oppRears({ at: 'BL' }));
      }),
    ]);
    const t = scenario({ me: { FL: pusher }, opp: { FL: G2, BL: G1, hand: 1 } });
    t.battle().attack('FL', 'V').expect('cards', 'opp');
    expect(t.pick('V').opp.count('gc')).toBe(1);
  });
  test('an order chosen for (GC) goes to the drop zone instead (4.4.3)', () => {
    // "Choose a face up card in your damage zone, call it to (GC)"
    const [PRESCRIPTION_ANGEL, ORDER] = ['D-PR/007', 'DZ-BT13/055'];
    const me = { FL: PRESCRIPTION_ANGEL, damage: [G1, G2, ORDER], hand: 1 };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').yes().pick(ORDER);
    expect([t.me.count('gc'), t.me.zone('drop')]).toEqual([0, [PRESCRIPTION_ANGEL, ORDER]]);
  });
  test('intercepting from the back row still needs Intercept (14.4.2)', () => {
    const far = (intercept: boolean) =>
      card(
        [cont('RC', (c) => c.flag(c.self, 'interceptsFromBack'))],
        intercept ? {} : { intercept: undefined as never, grade: 1 },
      );
    const options = (id: string) =>
      scenario({ me: { FL: G2 }, opp: { BR: id, hand: 1 } })
        .battle()
        .attack('FL', 'V')
        .expect('guard').intercept;
    expect(options(far(true))).toHaveLength(1);
    expect(options(far(false))).toHaveLength(0);
  });
  test('a rear-guard checks only when told to, with its own drive (14.3)', () => {
    const checker = card([cont('RC', (c) => c.flag(c.self, 'drives'))], {
      grade: 3,
      drive: 2,
      power: 13_000,
    });
    const t = scenario({ me: { FL: checker, FR: G3 }, opp: { hand: 0 } });
    expect([t.me.drive('FL'), t.me.drive('FR')]).toEqual([2, 0]);
  });
});
