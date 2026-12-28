import { act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, move, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import { REAR_CIRCLES, type RearCircle } from '#engine/types.ts';
import { chooseAmong, fromRear } from '../phrases.ts';

const SHOJODOJI: Filter = { has: 'Shojodoji' };
const SHOJODOJI_3: Filter = { has: 'Shojodoji', minGrade: 3 };
const STEALTH: Filter = { has: 'Stealth' };
/** What a card bound face down is called is not known to any effect. */
const BOUND_STEALTH: Filter = { ...STEALTH, up: true };
const BOUND_UNITS: Filter = { ...BOUND_STEALTH, unit: true };

/** Binds everything on some circles, originalDress included. Returns what is in the bind zone now. */
function bindCircles(c: Ctx, side: 'me' | 'opp', circles: RearCircle[]): number[] {
  const units = side === 'me' ? c.rears({ at: circles }) : c.oppRears({ at: circles });
  const cards = units.flatMap((u) => [u, ...c.under(u)]);
  c.toBind(units);
  return cards.filter((u) => c.card(u).zone === 'bind');
}
/**
 * "Choose two of your opponent's (RC), bind all of the cards on the chosen (RC)." Open ones may be chosen as well, to
 * leave a unit alone.
 */
function* bindTwoCircles(c: Ctx): Flow<number[]> {
  const chosen: RearCircle[] = [];
  const left = (): RearCircle[] => REAR_CIRCLES.filter((at) => !chosen.includes(at));
  // Once only open circles are left, it makes no difference which of them is chosen.
  while (chosen.length < 2 && c.oppRears({ at: left() }).length)
    chosen.push((yield* c.chooseCircle('opp', 'Choose a circle whose cards are bound', left()))!);
  return bindCircles(c, 'opp', chosen);
}
/** "At the end of that turn, your opponent puts those cards into their hand." */
const giveBack = () => ({ giveBack: later((c) => c.toHand(c.targets)) });

/**
 * "Look at the top five cards of your deck, choose up to two normal units with "Stealth", reveal them, put one
 * into your soul": returns the other one, for the vanguard to use. The deck still has to be shuffled.
 */
function* scout(c: Ctx): Flow<number[]> {
  const revealed = c.reveal(yield* chooseAmong(c, c.top(5), { ...STEALTH, normal: true }, { n: 2 }));
  const intoSoul = yield* c.choose(revealed, {
    intent: 'arrange',
    verb: 'To soul',
    prompt: 'Put one into your soul',
  });
  c.toSoul(intoSoul);
  return revealed.filter((u) => !intoSoul.includes(u));
}
/**
 * "[ACT](Bind zone):If you have a grade N or greater vanguard with "Stealth", [COST][Soul-Blast 1], call this card."
 */
const callFromBind = (minGrade: number) =>
  act('bind', { if: (c) => c.vgIs({ ...STEALTH, minGrade }), cost: [soulBlast(1)] }, (c) => c.call(c.self));

/** Shojodoji: hide units in the bind zone, call them back mid-battle, and make the opponent's vanish. */
export default defineCards({
  // Peak Personage Stealth Rogue, Shojodoji
  'D-BT08/001': {
    abilities: [
      act('VC', { cost: [move(2, 'soul', 'bind', STEALTH)], limit: 'turn' }, function* (c) {
        c.later('turnEnd', 'giveBack', yield* bindTwoCircles(c));
      }),
      auto(when.attacksVanguard('VC'), { cost: [counterBlast(1), move(2, 'rears', 'soul')] }, (c) =>
        c.callFrom(c.bind(BOUND_STEALTH), c.oppVgGrade >= 3 ? { give: { power: 10_000 } } : {}),
      ),
    ],
    grants: giveBack(),
  },
  // Stealth Dragon, Unpreceden
  'D-BT08/002': [
    auto(
      when.placed('RC', (e) => e.by !== null),
      { if: (c) => c.vgIs({ has: ['Tamayura', 'Shojodoji'] }), cost: [soulBlast(1)] },
      (c) => void c.draw(),
    ),
    cont('RC', (c) => {
      const intoSoul = c.past('moved', (e) => e.side === c.me && fromRear(e) && e.to === 'soul');
      if (intoSoul.length >= 2) c.give(c.self, { power: 10_000 });
    }),
  ],
  // World-shaper Stealth Rogue, Shojodoji
  'D-BT08/055': [
    auto(when.placed('VC'), function* (c) {
      yield* c.call(yield* scout(c));
      c.shuffle();
    }),
    callFromBind(2),
  ],
  // Sakura Romance Stealth Rogue, Shojodoji
  'D-BT08/058': [
    auto(when.placed('VC'), function* (c) {
      c.toBind(yield* scout(c));
      c.shuffle();
    }),
    callFromBind(1),
  ],
  // Return to The Other Shore
  'D-BT08/061': {
    abilities: [
      play({ if: (c) => c.vgIs(SHOJODOJI) }, function* (c) {
        const prompt = 'Choose one of your circles: its cards are bound until the end of the turn';
        const mine = yield* c.chooseCircle('me', prompt);
        const theirs = yield* c.asOpponent().chooseCircle('me', prompt);
        const [myCards, theirCards] = [bindCircles(c, 'me', [mine!]), bindCircles(c, 'opp', [theirs!])];
        c.later('turnEnd', 'giveBack', [...myCards, ...theirCards]);
        if (myCards.length && theirCards.length) c.toSoul(c.self);
      }),
    ],
    grants: giveBack(),
  },
  // Stealth Fiend, Izasaou
  'D-BT11/FR02': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(SHOJODOJI), cost: [counterBlast(1)] }, (c) =>
      c.dig({ look: 5, filter: { ...STEALTH, normal: true }, into: 'hand', others: 'shuffle' }),
    ),
    auto(
      when.movedTo('soul', (e, c) => fromRear(e) && c.myTurn),
      function* (c) {
        c.toBottom(yield* c.choose(c.oppBind({ up: true }), { intent: 'harm' }));
        c.give(c.vg, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Stealth Beast, Adagitsune
  'D-PR/1098': {
    abilities: [
      auto(when.placed('RC'), { if: (c) => c.vgIs(SHOJODOJI) }, function* (c) {
        c.toSoul(yield* c.choose(c.drop({ ...STEALTH, normal: true }), { upTo: true, intent: 'gain' }));
      }),
      auto(
        when.movedTo('soul', (e, c) => fromRear(e) && c.phase === 'battle'),
        { cost: [either([counterBlast(1)], [energyBlast(2)])] },
        (c) => {
          c.gain('strengthenArrivals', 'turn');
          c.rule('me', { noAutoCost: [c.name(c.self)] }, 'turn');
        },
      ),
    ],
    grants: {
      strengthenArrivals: cont('RC/GC', (c) => {
        const guarding = (u: number): boolean =>
          c.past('guarded', (e, at) => e.uid === u && at.life === c.card(u).life && e.from === 'bind')
            .length > 0;
        c.give(
          [
            ...c.allUnits({ ...STEALTH, where: (u) => c.placedThisTurn(u, 'bind') }),
            ...c.guardians({ ...STEALTH, where: guarding }),
          ],
          { power: 5000, shield: 5000 },
        );
      }),
    },
  },
  // Cloudwater Flitfoot Stealth Rogue, Shojodoji
  'DZ-BT03/001': {
    abilities: [
      cont('VC', (c) => c.alsoNamed(c.self, 'Peak Personage Stealth Rogue, Shojodoji')),
      act('VC', { cost: [energyBlast(3), move(3, 'soul', 'bind', STEALTH)], limit: 'turn' }, function* (c) {
        const bound = yield* bindTwoCircles(c);
        const fromHand = yield* c.choose(c.asOpponent().hand(), {
          by: 'opp',
          intent: 'lose',
          verb: 'Bind',
          prompt: 'Bind a card from your hand until the end of the turn',
        });
        c.toBind(fromHand);
        c.later('turnEnd', 'giveBack', [...bound, ...fromHand]);
      }),
      ...[when.attacks('VC'), when.attacked('VC')].map((timing) =>
        auto(
          timing,
          { text: 3, idle: (c) => !c.bind(BOUND_UNITS).length, cost: [move(2, 'rears', 'soul')] },
          function* (c) {
            const cards = c.bind(BOUND_UNITS);
            if (c.myTurn) yield* c.callFrom(cards, { n: 2, upTo: true, differentRows: true });
            else yield* c.toGuard(yield* c.choose(cards, { n: 2, upTo: true, intent: 'gain' }));
          },
        ),
      ),
    ],
    grants: giveBack(),
  },
  // Stealth Dragon, Reizan
  'DZ-BT09/020': [
    auto(
      when.movedTo('soul', (e, c) => (e.from === 'deck' || fromRear(e)) && e.by?.side === c.me),
      { if: (c) => c.unmoved && c.vgIs(SHOJODOJI), may: true },
      (c) => c.toBind(c.self),
    ),
    auto(when.placed('RC'), { text: 2, if: (c) => c.vgIs(SHOJODOJI_3), ahead: true }, (c) =>
      c.give(c.self, { power: 5000, shield: 5000 }, 'turn'),
    ),
    auto(when.guards(), { text: 2, if: (c) => c.vgIs(SHOJODOJI_3), ahead: true }, (c) => {
      const shield = c.on('guarded').from === 'bind' ? 10_000 : 5000;
      c.give(c.self, { power: 5000, shield }, 'turn');
    }),
  ],
});
