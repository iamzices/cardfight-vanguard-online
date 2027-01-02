/** What happens depending on a number or on cards, and where a card goes depending on what it is. */
import { cont } from '#engine/abilities.ts';
import { counterBlast, energyBlast, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';
import type { RearCircle, Until } from '#engine/types.ts';
import { chooseAmong, sameName, topOrSoul } from '../scripts/phrases.ts';
import { timesPaid } from './cards.ts';
import { giving } from './gifts.ts';
import { define, say } from './phrases.ts';
import { type Bullet, type Case, forEvery, type Scene, type Slots, type Step, type Test } from './slots.ts';
import {
  all,
  asOne,
  done,
  fate,
  idleFor,
  inOrder,
  perform,
  performing,
  rule,
  SHUFFLING,
  simply,
  spoken,
  staysNothing,
  timesOver,
} from './steps.ts';
import { withoutMarks } from './wording.ts';

// ── According to a number, or to cards ───────────────────────────────────────────────────────────

define('case', [
  say('<grade |>{n} or <less|greater>< - |-|: >{sentence}<.|>', ({ n, sentence }, _, said) => ({
    fits: (value) => (/^(?:grade )?\w+ or less/i.test(said) ? value <= n : value >= n),
    body: sentence,
  })),
  say('<grade |>{n}< - |-|: >{sentence}<.|>', ({ n, sentence }) => ({
    fits: (value) => value === n,
    body: sentence,
  })),
  say('<grade |>{n}< - |-|: >{sentence}. {sentences}', ({ n, sentence, sentences }) => ({
    fits: (value) => value === n,
    body: asOne(sentence, sentences),
  })),
  say('{n} or more {unit}< - |-|: >{sentence}<.|>', ({ n, unit, sentence }) => ({
    fits: (_, c, s) => c.units(unit.which(c, s)).length >= n,
    body: sentence,
  })),
]);
define('case', [
  say('{n} or more< - |-|: >{sentence}<.|>', ({ n, sentence }) => ({
    fits: (value) => value >= n,
    body: sentence,
  })),
  ...['once', 'twice', 'thrice'].map((times, i) =>
    say(`${times}< - |-|: >{sentence}<.|>` as '{sentence}', ({ sentence }) => ({
      fits: (value: number) => value === i + 1,
      body: sentence,
    })),
  ),
]);
define('cases', [
  say('\n{case}', ({ case: only }) => [only]),
  say('\n{case}{cases}', ({ case: first, cases }) => [first, ...cases]),
]);
define('cardcases', [
  say('\n{card}< - |-|: >{sentence}<.|>', ({ card, sentence: body }) => [{ card, body }]),
  say('\n{card}< - |-|: >{sentence}<.|>{cardcases}', ({ card, sentence: body, cardcases }) => [
    { card, body },
    ...cardcases,
  ]),
]);
/** The lines that fit, one after the other. Of "one of the following" only one ever does. */
export const whatFits = (cases: Case[], value: (c: Ctx, s: Scene) => number): Step => ({
  steps: cases.flatMap(({ body }) => body.steps),
  *run(c, s): Flow {
    const now = value(c, s);
    for (const { fits, body } of cases) if (fits(now, c, s)) yield* perform(c, s, body);
  },
});
define('step', [
  say(
    'perform one of the following according to the grade of the card <[soul-charge]|discarded|revealed|bound><| by this effect>.{cases}',
    ({ cases }) => whatFits(cases, (c, s) => (s.it.length ? c.grade(s.it[0]!) : -1)),
  ),
  say(
    'perform one of the following according to the grade of your vanguard{tail}.{cases}',
    ({ tail, cases }) => whatFits(cases, (c, s) => (c.is(c.vg, tail(c, s)) ? c.vgGrade : -1)),
  ),
  say('perform one of the following according to {number}.{cases}', ({ number, cases }) =>
    whatFits(cases, number),
  ),
  say(
    "perform one of the following according to the number of times you paid this ability's cost this turn.{cases}",
    ({ cases }) => ({
      ...whatFits(cases, timesPaid),
      // Nothing is left for whoever pays more often than there are lines.
      idle: (c, s) => !cases.some(({ fits }) => fits(timesPaid(c, s), c, s)),
    }),
  ),
  say('perform all of the following according to the number of your units.{cases}', ({ cases }) =>
    whatFits(cases, () => 0),
  ),
  say("perform all of the following according to this unit's [power].{cases}", ({ cases }) => ({
    ...whatFits(cases, (c) => c.power(c.self)),
    idle: (c, s) => !cases.some(({ fits }) => fits(c.power(c.self), c, s)),
  })),
  say(
    'perform all of the following according to the cards in {place}.{cardcases}',
    ({ place, cardcases }) => ({
      steps: cardcases.flatMap(({ body }) => body.steps),
      *run(c, s): Flow {
        for (const { card, body } of cardcases)
          if (place.cards(c, s, card(c, s)).length) yield* perform(c, s, body);
      },
    }),
  ),
  say('[soul-charge {digits}] for <each|every> {count}', ({ digits, count }) =>
    timesOver(count, (c, times, s) => {
      s.it = c.soulCharge(digits * times);
    }),
  ),
  say('[soul-charge {digits}] for every {n} {count}', ({ digits, n, count }) =>
    timesOver(forEvery(n, count), (c, times, s) => {
      s.it = c.soulCharge(digits * times);
    }),
  ),
]);

/** Plays an order. From then on "it" is what has been played. */
const playing = (free: boolean): Step => ({
  fate: fate('gain', 'harm', 'Play'),
  suits: (c, uid) => c.canPlay(uid, free),
  idle: (c, s) => !s.it.some((uid) => c.canPlay(uid, free)),
  *run(c, s): Flow {
    const played: number[] = [];
    for (const uid of s.it) if (yield* c.play(uid, free)) played.push(uid);
    s.it = played;
  },
});
/** Units of the opponent go to such circles of theirs, as long as one of these is open. */
const movingTo = (circles: RearCircle[]): Step => {
  const openTo = (c: Ctx): RearCircle[] => c.oppOpen().filter((circle) => circles.includes(circle));
  return {
    fate: fate('arrange', 'harm', 'Move'),
    idle: (c, s) => !s.it.length || !openTo(c).length,
    *run(c, s): Flow {
      for (const uid of s.it) {
        const open = openTo(c);
        if (!open.length) return;
        const circle = yield* c.chooseCircle('opp', `Where does ${c.name(uid)} go?`, open);
        if (circle) c.shift(uid, circle);
      }
    },
  };
};
/** "Perform one of the following. If …, perform all of the following instead of one." */
const oneOrMore = (tests: Test, n: number, bullets: Bullet[]): Step => ({
  steps: bullets.flatMap(({ body }) => body.steps),
  *run(c, s): Flow {
    if (!tests(c, s)) yield* performing(1, bullets)!.run(c, s, []) as Flow;
    else if (n < bullets.length) yield* performing(n, bullets)!.run(c, s, []) as Flow;
    else for (const { body } of bullets) yield* perform(c, s, body);
  },
});
define('step', [
  say(
    'perform one of the following. if {tests}, perform all of <the following|them> instead<| of one>.{bullets}',
    ({ tests, bullets }) => (bullets.length < 2 ? undefined : oneOrMore(tests, bullets.length, bullets)),
  ),
  say(
    'perform one of the following, and shuffle the deck. if {tests}, perform all of the following instead<| of one>.{bullets}',
    ({ tests, bullets }) =>
      bullets.length < 2 ? undefined : all([oneOrMore(tests, bullets.length, bullets), SHUFFLING]),
  ),
  say(
    'perform one of the following, and if you searched the deck, shuffle the deck. if {tests}, perform {n}<| of the following> instead of one.{bullets}',
    ({ tests, n, bullets }) =>
      bullets.length < 2
        ? undefined
        : all([
            oneOrMore(tests, n, bullets),
            { ...SHUFFLING, run: (c, s) => void (s.searched && c.shuffle()) },
          ]),
  ),
  say('put any number of {card} from among them into soul', ({ card }) => ({
    *run(c, s): Flow {
      const fitting = s.left.filter((uid) => c.is(uid, card(c, s)));
      s.it = yield* c.choose(fitting, { any: true, intent: 'arrange', verb: 'To soul' });
      c.toSoul(s.it);
      s.take(s.it);
    },
  })),
  say(
    'perform one of the following. you cannot play {name} during your main phase until end of this fight.{bullets}',
    ({ name, bullets }) => {
      const step = performing(1, bullets);
      return step && all([step, rule('me', { notPlayedInMain: [name] }, 'fight')]);
    },
  ),
  say('put all {card} from among them into <order zone|soul|hand>', ({ card }, _, said) => ({
    run: (c, s) => {
      const cards = s.left.filter((uid) => c.is(uid, card(c, s)));
      if (/order zone$/i.test(said)) c.toOrderZone(cards);
      else if (/soul$/i.test(said)) c.toSoul(cards);
      else c.toHand(cards);
      s.it = cards;
      s.take(cards);
    },
  })),
  say('play it', () => playing(false)),
  say('play it without paying its cost', () => playing(true)),
  say('call the remaining revealed card to (rc)', () => ({
    *run(c, s): Flow {
      yield* c.call(s.revealed(c));
    },
  })),
  say('put one into hand, return the rest into the deck and shuffle it', () => ({
    ...idleFor(spoken()),
    *run(c, s): Flow {
      const cards = s.it;
      const taken = yield* c.choose(cards, { n: 1, intent: 'gain', verb: 'Take' });
      c.toHand(taken);
      c.toBottom(cards.filter((uid) => !taken.includes(uid)));
      c.shuffle();
    },
  })),
  say('you and your opponent draw one card', () =>
    simply((c) => {
      c.draw(1);
      c.asOpponent().draw(1);
    }),
  ),
  say('you and your opponent [counter-charge {digits}]', ({ digits }) =>
    simply((c) => {
      c.counterCharge(digits);
      c.asOpponent().counterCharge(digits);
    }),
  ),
  say("move it to <one of |>your opponent's open front row (rc)", () => movingTo(['FL', 'FR'])),
  say("move it to your opponent's open back row center (rc)", () => movingTo(['BC'])),
  say('put <one|one of them|one card from among them> into hand, call the rest to (rc)', () => ({
    ...idleFor(spoken()),
    *run(c, s): Flow {
      const cards = s.it;
      const taken = yield* c.choose(cards, { n: 1, intent: 'gain', verb: 'Take' });
      c.toHand(taken);
      yield* c.call(cards.filter((uid) => !taken.includes(uid)));
    },
  })),
  say('put one of them into hand, put one of them into drop', () => ({
    ...idleFor(spoken()),
    *run(c, s): Flow {
      const cards = s.it;
      const taken = yield* c.choose(cards, { n: 1, intent: 'gain', verb: 'Take' });
      c.toHand(taken);
      c.toDrop(cards.filter((uid) => !taken.includes(uid)));
    },
  })),
  say('choose a grade from {n} to {n2}, declare it', ({ n, n2 }) => ({
    *run(c, s): Flow {
      const grades = Array.from({ length: n2 - n + 1 }, (_, i) => n + i);
      const [pick] = yield* c.option(
        'Which grade do you declare?',
        grades.map((grade) => `Grade ${grade}`),
      );
      s.declared = grades[pick ?? 0]!;
    },
  })),
  say('put all of the cards with the declared grade into hand from among them', () =>
    simply((c, s) => {
      const cards = s.left.filter((uid) => c.grade(uid) === s.declared);
      c.toHand(cards);
      s.take(cards);
    }),
  ),
  say('your opponent puts {them} on the bottom of their deck<| in any order>', ({ them }) =>
    done(them, fate('harm', 'harm'), (c, uids) => c.asOpponent().toBottom(uids)),
  ),
  say('put the rest of the revealed cards into order zone', () =>
    simply((c, s) => c.toOrderZone(s.revealed(c))),
  ),
  say('put the rest on the bottom of the deck or into soul', () => ({
    *run(c, s): Flow {
      const left = s.seen.filter((uid) => c.card(uid).zone === 'deck');
      if (!left.length) return;
      const [pick] = yield* c.option('Where does the rest go?', [
        'On the bottom of the deck',
        'Into your soul',
      ]);
      if (pick === 0) c.toBottom(left);
      else c.toSoul(left);
    },
  })),
  say('put each of the rest on the bottom of the deck or into soul', () => ({
    *run(c, s): Flow {
      const { left } = s;
      const prompt =
        left.length > 1
          ? 'Choose the cards to put into your soul. The others go to the bottom of your deck'
          : 'Choose the card to put it into your soul, or leave it for the bottom of your deck';
      const n = left.length;
      const charged = yield* c.choose(left, { n, upTo: true, intent: 'arrange', verb: 'To soul', prompt });
      c.toSoul(charged);
      c.toBottom(left.filter((uid) => !charged.includes(uid)));
    },
  })),
  // What the choice is about is what follows, if anything does.
  say('turn it face up', () => ({
    them: spoken(),
    idle: (c, s) => s.it.every((uid) => c.card(uid).up),
    run: (c, s) => c.turnUp(s.it),
  })),
  // "Retire this unit or put it into soul"
  say('{step}< or |, or >{step2}', ({ step, step2 }, _, said) => {
    const [, one, two] =
      /^(.*?),? or ((?:put|call|arm|bind|discard|return|retire|draw|\[).*)$/i.exec(said) ?? [];
    if (!one || !two) return undefined;
    const words = [one, two].map(withoutMarks);
    return {
      ...(step.fate && { fate: step.fate }),
      idle: (c, s, after) => !!step.idle?.(c, s, after) && !!step2.idle?.(c, s, after),
      *run(c, s, after): Flow {
        const cards = step.them?.of(c, s) ?? s.it;
        s.it = cards;
        // An order cannot be called, for example, so that only the other thing is left.
        const open = [step, step2].flatMap(({ possible }, i) => (possible?.(c, s) === false ? [] : [i]));
        const [pick] =
          open.length < 2 ? open : yield* c.option(cards.length === 1 ? c.name(cards[0]!) : null, words);
        const flow = (pick === 1 ? step2 : step).run(c, s, after);
        if (flow) yield* flow;
      },
    };
  }),
  say('bind the top card of the deck<| face up>', () =>
    simply((c, s) => {
      s.it = c.top(1);
      c.toBind(s.it);
    }),
  ),
  say('your opponent puts {them} into soul', ({ them }) =>
    done(them, fate('harm', 'harm'), (c, uids) => c.asOpponent().toSoul(uids)),
  ),
  say('binds {them}', ({ them }) => done(them, fate('lose', 'harm', 'Bind'), (c, uids) => c.toBind(uids))),
  say('returns {them} into hand', ({ them }) =>
    done(them, fate('arrange', 'harm', 'Return'), (c, uids) => c.toHand(uids)),
  ),
  say('puts {them} on the bottom of <the|their> deck', ({ them }) =>
    done(them, fate('lose', 'harm', 'To the bottom'), (c, uids) => c.toBottom(uids)),
  ),
  say('discard all of the remaining revealed cards', () => simply((c, s) => c.toDrop(s.revealed(c)))),
  say('discard up to one card from the top of the deck', () =>
    simply(function* (c) {
      if (yield* c.confirm('Discard the top card of your deck?')) c.mill(1);
    }),
  ),
  say('call <a|an> {card} from among them to {spot}', ({ card, spot }) =>
    simply(function* (c, s) {
      const found = s.left.filter((uid) => c.is(uid, card(c, s))).slice(0, 1);
      s.take(found);
      yield* c.call(found, spot(c, s));
    }),
  ),
  // "You may [Counter-Blast 1]. If you did not, …", in one breath
  say(
    'perform "you may [{resource}-blast {digits}]. if you did not [{resource2}-blast {digits2}], {steps}"',
    ({ resource, digits, steps }) => {
      const blast = { counter: counterBlast, soul: soulBlast, energy: energyBlast }[resource];
      return {
        *run(c, s, after): Flow {
          if (!(yield* c.mayPay([blast(digits)]))) yield* inOrder(c, s, steps, after);
        },
      };
    },
  ),
  say('draw cards equal to {number}', ({ number }) => timesOver(number, (c, times) => void c.draw(times))),
  say(
    'put <one|one of them|a card from among them|one card from among them> on the bottom of the deck<| from among them>, and <put the rest into soul|put the rest into hand|put the rest into memory|call the rest to (rc)>',
    (_, __, said) => ({
      ...idleFor(spoken()),
      fate: fate('gain', 'harm', 'Choose'),
      *run(c, s): Flow {
        const cards = s.it;
        // Which copy of a card it is makes no difference.
        const alike = new Set(cards.map((uid) => c.def(uid).id)).size === 1;
        const bottom = alike
          ? cards.slice(0, 1)
          : yield* c.choose(cards, { n: 1, intent: 'arrange', verb: 'To the bottom' });
        c.toBottom(bottom);
        const others = cards.filter((uid) => !bottom.includes(uid));
        if (/hand$/i.test(said)) c.toHand(others);
        else if (/soul$/i.test(said)) c.toSoul(others);
        else if (/memory$/i.test(said)) c.toMemory(others);
        else yield* c.call(others);
      },
    }),
  ),
  say('put the top card of the deck into damage zone face down', () =>
    simply((c) => c.g.move(c.top(1), 'damage', { by: c.cause, up: false })),
  ),
  say('bind {them} face up', ({ them }) =>
    done(them, fate('arrange', 'harm', 'Bind'), (c, uids) => c.toBind(uids)),
  ),
]);

// ── If it is one thing or another ────────────────────────────────────────────────────────────────

define('kind', [
  say(
    'it is <a |an |>{card}',
    ({ card }) =>
      (c, uid, s) =>
        c.is(uid, card(c, s)),
  ),
  say(
    'that {card} is <a |an |>{card2}',
    ({ card, card2 }) =>
      (c, uid, s) =>
        c.is(uid, card(c, s)) && c.is(uid, card2(c, s)),
  ),
  say('it has the same card name as your vanguard', () => (c, uid) => sameName(c, uid, c.vg)),
  say(
    '{place} has a card with the same card name',
    ({ place }) =>
      (c, uid, s) =>
        place.cards(c, s, {}).some((other) => other !== uid && sameName(c, uid, other)),
  ),
]);
const sending = (send: (c: Ctx, uids: number[]) => void): Slots['way'] => ({
  fate: fate('gain', 'harm'),
  *go(c, uids): Flow {
    send(c, uids);
  },
});
define('way', [
  say('call it to {spot}', ({ spot }) => ({
    fate: fate('call', 'harm', 'Call'),
    *go(c, uids, s): Flow {
      yield* c.call(uids, spot(c, s));
    },
  })),
  say('put it into hand', () => sending((c, uids) => c.toHand(uids))),
  say('put it into soul', () => sending((c, uids) => c.toSoul(uids))),
  say('<put it into drop|discard it>', () => sending((c, uids) => c.toDrop(uids))),
  say('put it into order zone', () => sending((c, uids) => void c.toOrderZone(uids))),
  say('put it on the top of the deck', () => sending((c, uids) => c.toTop(uids))),
  say('put it on the bottom of the deck', () => sending((c, uids) => c.toBottom(uids))),
  say('put it on the top of the deck or into soul', () => ({
    fate: fate('arrange', 'arrange'),
    *go(c, uids): Flow {
      yield* topOrSoul(c, uids);
    },
  })),
  say('turn it face down', () => sending((c, uids) => c.g.turnFace(uids, false))),
]);
/** What has gone one way does not go the other as well, whatever it has become by then. */
const unsorted = (s: Scene): number[] => s.it.filter((uid) => !s.sorted.includes(uid));
const ifNot = ({ fate, go }: Slots['way']): Step => ({ fate, run: (c, s) => go(c, unsorted(s), s) });
define('step', [
  say('{way} if {kind}', ({ way, kind }) => ({
    fate: way.fate,
    *run(c, s): Flow {
      const uids = unsorted(s).filter((uid) => kind(c, uid, s));
      s.sorted = [...s.sorted, ...uids];
      yield* way.go(c, uids, s);
    },
  })),
  say("{way} if <it is not|it isn't|not|it is not a unit card>", ({ way }) => ifNot(way)),
  // What is done with the card comes last, but what it is decides about all of this.
  say(
    'reveal the top card of the deck, {steps} if the revealed card is <a |an |>{card}, and discard the revealed card if it is not',
    ({ steps, card }) => ({
      *run(c, s, after): Flow {
        const cards = c.reveal(c.top(1));
        if (cards.some((uid) => c.is(uid, card(c, s)))) yield* inOrder(c, s, steps, after);
        else c.toDrop(cards);
      },
    }),
  ),
  say('{way} if {place} does not', ({ way }) => ifNot(way)),
  say('call each of them to (gc) or discard them', () => ({
    ...idleFor(spoken()),
    fate: fate('call', 'harm', 'Guard'),
    *run(c, s): Flow {
      for (const uid of s.it) {
        const [pick] = c.is(uid, { unit: true })
          ? yield* c.option(c.name(uid), ['Guard', 'Discard it'])
          : [1];
        if (pick === 0) yield* c.toGuard(uid);
        else c.toDrop(uid);
      }
    },
  })),
  say('call each of them to (rc) or discard them', () => ({
    ...idleFor(spoken()),
    fate: fate('call', 'harm', 'Call'),
    *run(c, s): Flow {
      const cards = s.it;
      const called = yield* chooseAmong(
        c,
        cards,
        { where: (uid) => c.canCall(uid) },
        {
          n: cards.length,
          intent: 'call',
          verb: 'Call',
          prompt: 'Choose the cards to call. The others are discarded',
        },
      );
      c.toDrop(cards.filter((uid) => !called.includes(uid)));
      s.it = yield* c.call(called);
    },
  })),
  say('reveal {quantity} {card} from {place}', ({ quantity, card, place }) => ({
    idle: (c, s) => !place.cards(c, s, card(c, s)).length,
    *run(c, s): Flow {
      const cards = yield* c.choose(place.cards(c, s, card(c, s)), {
        n: quantity.n ?? 1,
        upTo: !!quantity.upTo,
        intent: 'gain',
        verb: 'Reveal',
      });
      c.reveal(cards);
      s.it = cards;
    },
  })),
  // The one that takes the others of its name with it
  say(
    'your opponent puts all of their cards from (rc) and drop with the same card name as {them} on the bottom of <the|their> deck<| in any order>',
    ({ them }) =>
      done(them, fate('harm', 'harm'), (c, uids) => {
        const likeIt = (uid: number): boolean => uids.some((other) => sameName(c, uid, other));
        c.asOpponent().toBottom([...c.oppRears(), ...c.oppDrop()].filter(likeIt));
      }),
  ),
]);

// ── For the battles of this unit ─────────────────────────────────────────────────────────────────

define('step', [
  say('{until}, you may {lastings}', ({ until, lastings }, _, said) => ({
    *run(c, s, after): Flow {
      if (!(yield* c.confirm(`${withoutMarks(said.replace(/^.*?, you may /i, ''))}?`))) return;
      s.accepted = true;
      for (const lasting of lastings) yield* inOrder(c, s, [lasting(until)], after);
    },
  })),
]);
define('lasting', [
  say(
    'the drive of {them} becomes {digits}',
    ({ them, digits }) =>
      (until) =>
        done(them, fate('help', 'harm'), (c, uids) => c.set(uids, { drive: digits }, until)),
  ),
  say(
    'the number of cards in damage zone for you to lose becomes {n}',
    ({ n }) =>
      (until) =>
        rule('me', { loseAt: n }, until),
  ),
  say(
    // The card that says "activate" has a cost for its only [AUTO] ability, so that it comes to the same.
    'you cannot <activate|pay the cost of the> [auto] abilities of <a card|cards> with the same card name as this card',
    () => (until) => simply((c) => c.rule('me', { noAutoCost: [c.name(c.self)] }, until)),
  ),
  say(
    "{them} gets this unit's [power]",
    ({ them }) =>
      (until) =>
        done(them, fate('help', 'harm'), (c, uids) => c.give(uids, { power: c.power(c.self) }, until)),
  ),
  say(
    "{them} cannot be hit by a grade {n} or <lower|less> unit's attack",
    ({ them, n }) =>
      (until) =>
        done(them, fate('help', 'harm'), (c, uids) => {
          if (c.battle && c.grade(c.battle.attacker) <= n) c.flag(uids, 'cannotBeHit', until);
        }),
  ),
  say(
    'cannot play orders other than persona shield tickets',
    () => (until) => rule('me', { ordersOnly: { name: 'Persona Shield' } }, until),
  ),
  say(
    'you cannot play orders other than {names}',
    ({ names }) =>
      (until) =>
        rule('me', { ordersOnly: { name: names } }, until),
  ),
  say(
    'cannot play orders other than {tag} orders',
    ({ tag }) =>
      (until) =>
        rule('me', { ordersOnly: { tag } }, until),
  ),
  say(
    'the cost of {whose} original <[auto]|[act]> <ability|abilities> is reduced by [{resource}-blast {digits}]',
    ({ whose, resource, digits }, _, said) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) =>
          c.discount(uids, { [resource]: digits, kind: /\[act\]/i.test(said) ? 'act' : 'auto' }, until),
        ),
  ),
  say(
    '{them} <gets|get> all of the following according to {number}.{giftlevels}',
    ({ them, number, giftlevels }) => {
      const least = Math.min(...giftlevels.map(({ from }) => from));
      return (until) => ({
        idle: (c, s) => staysNothing(forEvery(least, number), c, s),
        fate: fate('help', 'harm'),
        run: (c, s) => {
          const n = number(c, s);
          for (const { from, gifts } of giftlevels) if (n >= from) giving(them, gifts, until).run(c, s, []);
        },
      });
    },
  ),
]);
define('step', [
  // Another card's ability
  say('choose one of its original [act] abilities, and activate it without paying the cost', () => ({
    ...idleFor(spoken()),
    *run(c, s): Flow {
      for (const uid of s.it) yield* c.activate(uid);
    },
  })),
]);
define('lasting', [
  say(
    "your vanguard's drive does not decrease by that unit's effects",
    () => (until) => simply((c) => c.flag(c.vg, 'driveCannotDrop', until)),
  ),
  say(
    "when this unit would attack, choose <one of your opponent's front row|two of your opponent's> (rc), and <it battles your opponent's vanguard and all of the units on the chosen (rc)|this unit battles all of the units on the chosen (rc) and your opponent's vanguard>",
    (_, __, said) => (until) =>
      simply((c) =>
        c.flag(c.self, /two of/i.test(said) ? 'attacksVanguardAndTwo' : 'attacksVanguardAndFront', until),
      ),
  ),
  say('increase {whose} [power] by {number}', ({ whose, number }) => (until) => {
    const step = done(whose, fate('help', 'harm'), () => {});
    return {
      ...step,
      run: (c, s) => c.give(whose.of(c, s), { power: number(c, s) }, until),
    };
  }),
  say(
    'you cannot ride cards without {names} in their card name',
    ({ names }) =>
      (until) =>
        rule('me', { rideOnly: [{ has: names }] }, until),
  ),
  say(
    'your opponent cannot call sentinels <to (gc) from hand|from hand to (gc)> for the <battle|battles> this unit attacked',
    (_, text) => {
      const name = text.grant(
        cont('VC/RC', (c) => c.battle?.attacker === c.self && c.rule('opp', { noSentinels: true })),
      );
      // In an order, "this unit" is the one that it has chosen.
      return (until) => simply((c, s) => c.grant(c.onField(c.self) ? c.self : s.it, name, until));
    },
  ),
  say(
    'you cannot [stand] rear-guards with the ability of cards with the same card name as this unit',
    () => (until) => simply((c) => c.rule('me', { noStandBy: [c.name(c.self)] }, until)),
  ),
  say(
    'the original [power] of {them} <becomes|become> {digits}',
    ({ them, digits }) =>
      (until) =>
        done(them, fate('help', 'harm'), (c, uids) => c.original(uids, { power: digits }, until)),
  ),
]);
define('until', [say('for the battle this unit attacked', (): Until => 'battle')]);
define('lasting', [
  say('your opponent cannot intercept for the battle this unit attacked', (_, text) => {
    const name = text.grant(
      cont('VC/RC', (c) => c.battle?.attacker === c.self && c.rule('opp', { noIntercept: true })),
    );
    return (until) => simply((c) => c.grant(c.self, name, until));
  }),
  say(
    'your opponent cannot play blitz orders<| from hand>',
    () => (until) => rule('opp', { noBlitz: true }, until),
  ),
  say(
    '<when they|when your opponent> would call cards to (gc) from hand, they must call {n} or more<| cards> at the same time',
    ({ n }) =>
      (until) =>
        rule('opp', { guardAtLeast: n }, until),
  ),
]);
