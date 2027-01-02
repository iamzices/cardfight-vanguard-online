/**
 * The Buddy Soul of a unit or set order (17.16.7), which are gauges of that card, and units that stay on (RC) for a
 * price, as those with [Soulguard] do for a card of their Buddy Soul (17.16.9).
 */
import type { Cost } from '#engine/abilities.ts';
import { custom, howMany } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { BUDDY_SOUL } from '#engine/state.ts';
import { hasAbility, printedAbilities } from '#engine/text.ts';
import { lending } from './abilities.ts';
import { ANY, type Payment, some } from './costs.ts';
import { choosing, TOKENS } from './effects.ts';
import { define, say } from './phrases.ts';
import { Scene, type Slots, type State, type Which } from './slots.ts';
import { all, done, fate, idleFor, oneOf, simply, sized, spoken } from './steps.ts';
import { on } from './timings.ts';

const none = new Scene();

/** Which card it belongs to. */
define('buddysoul', [
  say("<this unit's|this card's> buddy soul", () => (c) => c.self),
  say("<that unit's|that card's|its> buddy soul", () => (_, s) => s.it[0]),
]);
const soulOf = (c: Query, host: number | undefined): number[] =>
  host === undefined ? [] : c.buddySoul(host);
/** The unit or set order that a card belongs to as its Buddy Soul. */
const soulHost = (c: Query, uid: number): number[] => {
  const { gauge } = c.card(uid);
  return gauge?.name === BUDDY_SOUL && gauge.of !== undefined ? [gauge.of] : [];
};
/** Any player's cards with a Buddy Soul. To choose another one would come to the same as choosing none. */
const ANY_WITH_SOUL: Slots['some'] = {
  quantity: { n: 1, upTo: true },
  whose: 'opp',
  of: (c) => [...new Set(c.g.s.players.flatMap(({ gauge }) => gauge.flatMap((uid) => soulHost(c, uid))))],
};
define('place', [
  say('{buddysoul}', ({ buddysoul }) => ({
    whose: 'me',
    zones: ['gauge'],
    cards: (c, s, filter) => soulOf(c, buddysoul(c, s)).filter((uid) => c.is(uid, filter)),
  })),
]);
define('some', [
  say('{quantity} of {buddysoul}<s|>', ({ quantity, buddysoul }) => ({
    quantity,
    whose: 'me' as const,
    of: (c, s) => soulOf(c, buddysoul(c, s)),
  })),
]);

define('them', [
  say('<your|the> {unit} <with|and> this card in its buddy soul', ({ unit }) => ({
    whose: 'me' as const,
    of: (c, s) => soulHost(c, c.self).filter((uid) => c.is(uid, unit.which(c, s))),
  })),
]);
define('state', [
  say("if this card is in your {unit}'s buddy soul, that unit {gifts}", ({ unit, gifts }) =>
    lending(
      { whose: 'me', of: (c, s) => soulHost(c, c.self).filter((uid) => c.is(uid, unit.which(c, s))) },
      gifts,
    ),
  ),
]);

const withSoul =
  (fits: (c: Query, soul: number[]) => boolean): Which =>
  (c) => ({ where: (uid) => fits(c, c.buddySoul(uid)) });
define('tail', [
  say(' <with|and> {n} or more cards in its buddy soul', ({ n }) => withSoul((_, soul) => soul.length >= n)),
  say(' with {n} or more buddy souls', ({ n }) => withSoul((_, soul) => soul.length >= n)),
  say(' with {digits} cards in its buddy soul', ({ digits }) =>
    withSoul((_, soul) => soul.length === digits),
  ),
]);

const FACE = '< face up| face down|>';
define('step', [
  say(
    `put {them}${FACE} <into|as> {buddysoul}${FACE}` as '{them}{buddysoul}',
    ({ them, buddysoul }, _, said) => {
      const step = done(them, fate('arrange', 'harm', 'To Buddy Soul'), () => {});
      return {
        ...step,
        run(c, s) {
          // "That unit" is the one spoken of before the card that goes there.
          const unit = buddysoul(c, s);
          const uids = them.of(c, s);
          if (unit !== undefined) c.toBuddySoul(uids, unit, { faceDown: /face down/i.test(said) });
          s.it = uids;
        },
      };
    },
  ),
  say('put it into soul<, or | or >into {buddysoul}', ({ buddysoul }) => ({
    ...idleFor(spoken()),
    fate: fate('arrange', 'harm'),
    *run(c, s): Flow {
      const unit = buddysoul(c, s);
      const toSoul = (q: Ctx): void => q.toSoul(s.it);
      if (unit === undefined || s.it.includes(unit)) toSoul(c);
      else
        yield* oneOf(
          ['Into your soul', toSoul],
          ['Into its Buddy Soul', (q) => q.toBuddySoul(s.it, unit)],
        ).run(c, s, []) as Flow;
    },
  })),
  say('put {n} {tokenname} <token|tokens> into {buddysoul}', ({ n, tokenname, buddysoul }) =>
    simply((c, s) => {
      const card = buddysoul(c, s);
      const token = TOKENS.find(({ name }) => name === tokenname)!;
      if (card !== undefined) c.createGauges(token.id, n, BUDDY_SOUL, card);
    }),
  ),
  say("choose one of any player's cards, and put {quantity} of {buddysoul}s into drop", (g) =>
    all([
      choosing(ANY_WITH_SOUL),
      {
        idle: (c, s) => !soulOf(c, g.buddysoul(c, s)).length,
        *run(c, s): Flow {
          const cards = soulOf(c, g.buddysoul(c, s));
          s.it = yield* c.choose(cards, { ...sized(g.quantity, c, s), intent: 'harm', verb: 'To drop' });
          c.toDrop(s.it);
        },
      },
    ]),
  ),
  say('put {them} into the buddy soul of your {unit}', ({ them, unit }) => ({
    ...done(them, fate('arrange', 'harm', 'To Buddy Soul'), () => {}),
    *run(c, s): Flow {
      const uids = them.of(c, s);
      const units = c.rears(unit.which(c, s)).filter((uid) => !uids.includes(uid));
      const prompt = 'Choose the unit whose Buddy Soul it goes into';
      const [of] = uids.length ? yield* c.choose(units, { n: 1, intent: 'help', prompt }) : [];
      if (of !== undefined) c.toBuddySoul(uids, of);
      s.it = uids;
    },
  })),
]);

/** "Put a card from this unit's Buddy Soul into drop", which other cards call discarding it. */
const payFromSoul = (n: number, of: Slots['buddysoul']): Cost => {
  const label = `Put ${howMany('card', n)} from its Buddy Soul into drop`;
  return custom(
    label,
    (c) => soulOf(c, of(c, none)).length >= n,
    function* (c) {
      const picked = yield* c.choose(soulOf(c, of(c, none)), {
        n,
        intent: 'lose',
        verb: 'To drop',
        prompt: label,
      });
      c.paid.discard.push(...picked);
      c.g.drop(picked, c.cause);
    },
    () => ({}),
  );
};
/** What the effect does depends on how many there are, so to give up few of them is no aim. */
const SHUFFLED: Payment = {
  says: (what) => `Return ${what} to the deck`,
  verb: 'Return',
  intent: 'arrange',
  pay(c, uids) {
    c.paid.other.push(...uids);
    c.toTop(uids);
    c.shuffle();
  },
};
const shuffling = (min: number, max: number, of: Slots['buddysoul']): Cost[] =>
  some('card', { min, max }, SHUFFLED, (c) => soulOf(c, of(c, none)));
define('cost', [
  say('put {n} <card|cards> from {buddysoul} into drop', ({ n, buddysoul }) => [payFromSoul(n, buddysoul)]),
  say('discard {n} <card|cards> from {buddysoul}', ({ n, buddysoul }) => [payFromSoul(n, buddysoul)]),
  say('return any number of {buddysoul} into the deck and shuffle it', ({ buddysoul }) =>
    shuffling(1, ANY, buddysoul),
  ),
]);

define('event', [
  say("when the number of cards in this card's buddy soul becomes 0", () => on('emptied', true, null)),
  say('when this unit with buddy soul is put other than on (rc) from the back row center (rc)', () =>
    on('moved', true, 'anywhere', (e) => e.circle === 'BC' && !!e.buddySoul),
  ),
]);
define('step', [
  say('return all cards from that buddy soul into the deck and shuffle it', () =>
    simply((c) => {
      const { buddySoul = [] } = c.on('moved');
      // They have gone to the drop zone with the unit, or lie beneath it on (GC). One that has moved on is another card.
      const isStill = (uid: number): boolean =>
        c.buddySoul(c.self).includes(uid) ||
        !!c
          .past('moved', (e) => e.uid === uid)
          .at(-1)
          ?.together.includes(c.self);
      c.toTop(buddySoul.filter(isStill));
      c.shuffle();
    }),
  ),
]);

const STAYS = '<this unit|that unit|that rear-guard> stays on the (rc)';
define('state', [
  say(
    'this unit gets all of the {keyword} abilities of {buddysoul}',
    ({ keyword, buddysoul }): State =>
      (c, s) => {
        for (const uid of soulOf(c, buddysoul(c, s)).filter((u) => c.card(u).up)) {
          const def = c.def(uid);
          const printed = printedAbilities(def);
          for (const { key, text } of c.g.db.script(def.id).abilities)
            if (text && hasAbility({ text: [printed[text - 1]!] }, keyword))
              c.grant(c.self, { def: def.id, key });
        }
      },
  ),
  say(
    '[soulguard]',
    (): State => (c) => {
      const { zone, circle } = c.card(c.self);
      if ((zone === 'gc' || (zone === 'circle' && circle !== 'V')) && !c.g.has(c.self, 'noSoulguard'))
        c.mayStay(c.self, [payFromSoul(1, (q) => q.self)]);
    },
  ),
  say('this unit cannot get [soulguard]', (): State => (c) => c.flag(c.self, 'noSoulguard')),
  say(
    "this unit's buddy soul cannot move to other zones by your opponent's card effects",
    (): State => (c) => c.flag(c.self, 'keepsBuddySoul'),
  ),
  // Whoever makes room for another unit leaves by the rules, and is not asked.
  say(
    `when this unit would leave <a |>(rc), if there are no other units on that (rc), you may choose {n} cards from {buddysoul}. if you chose {n2} cards, return them to the deck and shuffle it, and ${STAYS}` as '{n}{buddysoul}{n2}',
    ({ n, buddysoul }): State =>
      (c) =>
        c.mayStay(c.self, shuffling(n, n, buddysoul)),
  ),
  say(
    `when this unit would leave <a |>(rc), you may {cost}. if you do, ${STAYS}` as '{cost}',
    ({ cost }): State =>
      (c) =>
        c.mayStay(c.self, cost),
  ),
  say(
    `when your {unit} would leave <a |>(rc)< other than for the cost of a card|>, you may {cost}. if you do, ${STAYS}` as '{unit}{cost}',
    ({ unit, cost }): State =>
      (c, s) =>
        c.mayStay(c.rears(unit.which(c, s)), cost),
  ),
]);
