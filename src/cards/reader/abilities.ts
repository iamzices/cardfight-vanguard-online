/** Whole abilities: [AUTO], [ACT], [CONT] and the effects of orders. */
import {
  type Ability,
  type AbilityOptions,
  type ActiveZone,
  act,
  additionalEffect,
  auto,
  type Cost,
  cont,
  isActiveIn,
  type Limit,
  later,
  named,
  note,
  play,
  type Run,
  type When,
  type Where,
} from '#engine/abilities.ts';
import type { Cont } from '#engine/board.ts';
import { costNow, either, unless } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { payable, pricesOf } from '#engine/paying.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { GameEvent } from '#engine/state.ts';
import type { RearCircle } from '#engine/types.ts';
import { alsoRegardedAs, gladlyGiven, hasWings } from '../scripts/phrases.ts';
import { allOf, unitsOf } from './cards.ts';
import { followsUp, saidYes } from './conditions.ts';
import { statsOf } from './gifts.ts';
import { define, say, spell, type Text } from './phrases.ts';
import {
  type Amendment,
  beginning,
  type Gift,
  type Group,
  type Head,
  Scene,
  type Sentence,
  type Slots,
  type State,
  type Step,
  type Test,
  type Time,
} from './slots.ts';
import {
  amending,
  asSteps,
  atTheEnd,
  comesToNothing,
  happening,
  inOrder,
  inSentences,
  shuffles,
  simply,
  standsAlone,
  unfolded,
} from './steps.ts';
import { on, spokenOf } from './timings.ts';
import { question } from './wording.ts';

// ── Sentences ────────────────────────────────────────────────────────────────────────────────────

define('sentence', [
  say('when you would look at the deck by this ability, {sentence}', ({ sentence }) => sentence),
  // Most vanguards of a series are supported in these words. With one of them in play nobody needs to reveal anything.
  say(
    'choose {one} from ride deck, and you may reveal it. if you revealed a card<, or| or> {tests}, {sentence}',
    ({ one, tests, sentence }) => {
      if (sentence.if || sentence.follows) return undefined;
      const found = (c: Query, s: Scene): number[] => c.rideDeck(one(c, s)).slice(0, 1);
      const revealing: Step = {
        *run(c, s) {
          const [card] = found(c, s);
          if (tests(c, s) || card === undefined) return;
          // Whoever pays for the effect has agreed to that as well.
          if (sentence.cost || (yield* c.confirm(`Reveal ${c.name(card)} from your ride deck?`)))
            c.reveal(card);
          else s.over = true;
        },
      };
      const possible: Test = (c, s) => tests(c, s) || found(c, s).length > 0;
      return { ...sentence, if: possible, steps: [revealing, ...sentence.steps] };
    },
  ),
  say('if {tests}, {sentence}', ({ tests, sentence }) =>
    sentence.if || sentence.follows ? undefined : { ...sentence, if: tests },
  ),
  say('{costs}<, and |, | and >{steps}', ({ costs, steps }) => ({ cost: costs, steps })),
  say('you may {steps} instead of retiring it', ({ steps }, _, said) => ({
    steps: [amending({ deed: { steps, question: question(said) } })],
  })),
  say('you may {steps} instead of putting it into memory', ({ steps }, _, said) => ({
    steps: [amending({ deed: { steps, question: question(said) } })],
  })),
  say('you may {steps} instead of putting it into hand', ({ steps }, _, said) => ({
    steps: [amending({ hand: { steps, question: question(said) } })],
  })),
  say('{steps} instead of <calling|retiring> it', ({ steps }) => ({
    steps: [amending({ deed: { steps } })],
  })),
  say('instead of drawing a card, {steps}', ({ steps }) => ({ steps: [amending({ draw: { steps } })] })),
  say('when it would be put into soul, you may {steps} instead', ({ steps }, _, said) => ({
    steps: [amending({ deed: { steps, question: question(said.slice(said.search(/you may/i))) } })],
  })),
  say('{steps}', ({ steps }) => ({ steps })),
  say('then, {sentence}', ({ sentence }) => ({ ...sentence, follows: true })),
]);
/** Whether a sentence only changes what one of these steps does. */
const changes = ({ steps: changing }: Sentence, steps: readonly Step[]): boolean =>
  changing.every(({ amends = {} }) => {
    const what = Object.keys(amends) as (keyof Amendment)[];
    return (
      what.length > 0 && [...unfolded(steps)].some(([{ open }]) => what.every((each) => open?.includes(each)))
    );
  });
/** "At the end of that battle, …. If you …, …": what goes on about the end waits for it as well. */
function waitingAlong(sentence: Sentence, others: Sentence[], text: Text): Sentence[] {
  const { waits } = sentence.steps.at(-1)!;
  if (!waits) return [sentence, ...others];
  const own = others.findIndex(
    (next) =>
      !(next.if && followsUp.has(next.if)) &&
      !changes(next, waits.steps) &&
      // What else is said after the end of a battle comes after it, unless it only adds to what was done before.
      (waits.at !== 'battleEnd' || [...unfolded(next.steps)].some(([{ adds }]) => adds)),
  );
  const along = own < 0 ? others : others.slice(0, own);
  if (!along.length) return [sentence, ...others];
  const steps = [...sentence.steps.slice(0, -1), atTheEnd(waits.at, waits.steps, text, along)];
  return [{ ...sentence, steps }, ...others.slice(along.length)];
}
define('sentences', [
  say('{sentence}<.|>', ({ sentence }) => {
    const { aside } = sentence.steps.at(-1)!;
    return aside ? [sentence, aside] : [sentence];
  }),
  say('{sentence}<. |.\n|\n>{sentences}', ({ sentence, sentences }, text) =>
    waitingAlong(sentence, sentences, text),
  ),
]);

/** The options and the effect of an ability that is made of these sentences. */
export function compile(
  sentences: Sentence[],
  about: (c: Ctx) => number[],
  kind: 'auto' | 'act' | 'play',
): [AbilityOptions, Run] {
  const [first, ...others] = sentences as [Sentence, ...Sentence[]];
  // An [ACT] ability whose condition is not met cannot be used, whatever else it says.
  const canGoOn = kind !== 'act' && others.some((sentence) => standsAlone(sentence, first));
  /** The scene in which the first sentence happens, with what its condition has counted. */
  const opening = (c: Ctx): Scene | undefined => {
    const s = beginning(c, about(c));
    return !first.if || first.if(c, s) ? s : undefined;
  };
  /** Whether any of these sentences would do something. Nobody is offered the first if it cannot be paid for. */
  const helps = (c: Ctx, s: Scene, those: Sentence[], skipped?: Sentence): boolean => {
    for (const [sentence, following] of happening(c, s, those, skipped)) {
      const canBePaid = sentence === first || !sentence.cost || payable(c, sentence.cost);
      if (canBePaid && !comesToNothing(c, s, sentence.steps, following.flatMap(asSteps))) return true;
    }
    return false;
  };
  /** Whether a later sentence does something although the first one does not happen. */
  const goesOn = (c: Ctx): boolean => canGoOn && helps(c, beginning(c, about(c)), others, first);
  /** Whether whoever pays for it gets nothing, as far as that can be told before. */
  const isIdle = (c: Ctx): boolean => {
    // Whoever looks ahead comes to later conditions as well, so the ability itself gets a scene of its own.
    const s = opening(c);
    if (!s) return !goesOn(c);
    s.prices = pricesOf(c, first.cost);
    // A card can be worth discarding by itself.
    return !(s.takes('fromHand') && c.hand(gladlyGiven(c)).length) && !helps(c, s, sentences);
  };
  /** Whether something is worth its price is for the player to say. What costs nothing has to do something. */
  const begins = (c: Ctx): Scene | undefined =>
    kind === 'auto' && !first.cost && isIdle(c) ? undefined : opening(c);
  // Settled before anything is paid, because the cost may take what the condition asks for.
  const settled = new WeakMap<Ctx, Scene | undefined>();
  const options: AbilityOptions = {};
  // An order can be played even if it does nothing then, and its cost is not part of its effect.
  if (kind !== 'play') {
    options.if = (c) => {
      const scene = begins(c);
      settled.set(c, scene);
      return !!scene || goesOn(c);
    };
    // What stands alone costs nothing if the first sentence does not happen.
    if (first.cost)
      options.cost = canGoOn ? first.cost.map((cost) => unless((c) => !settled.get(c), cost)) : first.cost;
  }
  if (kind !== 'play') options.idle = isIdle;
  if (kind === 'auto' && sentences.every(({ cost, steps }) => !cost && steps.every(({ ahead }) => ahead)))
    options.ahead = true;
  // "You may …. If you do, …" asks no more than whether to use the ability.
  const [only, more] = first.steps;
  const isWhole = !more && !first.cost && others.every((next) => next.if === saidYes);
  const may = isWhole ? only?.may : undefined;
  if (may) options.may = true;

  const run = function* (c: Ctx): Flow {
    const scene = settled.has(c) ? settled.get(c) : begins(c);
    const s = scene?.copy() ?? beginning(c, about(c));
    s.begun = true;
    s.accepted = !!may;
    c.shuffles = shuffles(sentences);
    if (scene && kind === 'play' && first.cost && !(yield* c.mayPay(first.cost))) return;
    if (scene) yield* inOrder(c, s, may ? [may] : first.steps, others.flatMap(asSteps));
    yield* inSentences(c, s, others, scene ? undefined : first);
  };
  return [options, run];
}

// ── Where and how often ──────────────────────────────────────────────────────────────────────────

const ZONES: [string, ActiveZone][] = [
  ['<(vc)|vc>', 'VC'],
  ['<(rc)|rc>', 'RC'],
  ['<(gc)|gc>', 'GC'],
  ['<(hand)|hand>', 'hand'],
  ['<(drop)|drop>', 'drop'],
  ['<(soul)|soul>', 'soul'],
  ['<(bind)|bind>', 'bind'],
  ['<(deck)|deck>', 'deck'],
  ['<(damage zone)|damage zone>', 'damage'],
  ['<(order zone)|order zone>', 'order'],
  ['<(trigger zone)|trigger zone>', 'trigger'],
  ['<(gauge zone)|gauge zone>', 'gauge'],
  ['<(ride deck)|ride deck>', 'ride'],
];
define('zone', [
  ...ZONES.map(([words, where]) => say(words, () => where)),
  ...ZONES.map(([words, where]) => say(`${words}/{zone}`, ({ zone }): Where => `${where}/${zone}`)),
]);
define('limit', [
  say('[1/turn]', (): Limit => 'turn'),
  say('[1/turn with this card name]', (): Limit => 'turnByName'),
  say('[1/fight]', (): Limit => 'fight'),
]);
const inRow =
  (row: 'front' | 'back'): Test =>
  (c) =>
    c.is(c.self, { row });
const onCircle =
  (...at: RearCircle[]): Test =>
  (c) =>
    c.is(c.self, { at });
define('head', [
  say('', (): Head => ({ where: null })),
  say('{limit}', ({ limit }) => ({ where: null, limit })),
  say('{zone}', ({ zone }) => ({ where: zone })),
  say('front row {zone}', ({ zone }) => ({ where: zone, if: inRow('front') })),
  say('back row {zone}', ({ zone }) => ({ where: zone, if: inRow('back') })),
  say('{circle} (rc)', ({ circle }) => ({ where: 'RC' as const, if: onCircle(circle) })),
  say('{circle} (rc){limit}', ({ circle, limit }) => ({ where: 'RC' as const, limit, if: onCircle(circle) })),
  // Only on a circle does it matter which one that is.
  say('{circle} (rc)/{zone}', ({ circle, zone }) => ({
    where: `RC/${zone}` as Where,
    if: (c, s) => c.card(c.self).zone !== 'circle' || onCircle(circle)(c, s),
  })),
  ...(
    [
      ['left column', ['FL', 'BL']],
      ['right column', ['FR', 'BR']],
    ] satisfies [string, RearCircle[]][]
  ).flatMap(([words, circles]) => {
    const there: Head = { where: 'RC', if: onCircle(...circles) };
    return [
      say(`${words} (rc)`, () => there),
      say(`${words} (rc){limit}` as '{limit}', ({ limit }) => ({ ...there, limit })),
    ];
  }),
  say('{zone}{limit}', ({ zone, limit }) => ({ where: zone, limit })),
  say('front row {zone}{limit}', ({ zone, limit }) => ({ where: zone, limit, if: inRow('front') })),
  say('back row {zone}{limit}', ({ zone, limit }) => ({ where: zone, limit, if: inRow('back') })),
  say('(vc)/front row (rc){limit}', ({ limit }) => ({ where: 'VC/RC' as const, limit, if: inRow('front') })),
]);

const limited = ({ limit }: Head): AbilityOptions => (limit ? { limit } : {});

// ── [AUTO] and [ACT] ─────────────────────────────────────────────────────────────────────────────

/** Where units are, if neither the ability nor the timing says so. */
const FIELD: Where = 'VC/RC';

function whenOf(time: Time, head: Head): When {
  const tests = time.tests.slice();
  if (head.if) tests.push((_, c) => head.if!(c, new Scene()));
  const any = time.any?.map((one) => whenOf(one, { where: head.where }));
  if (any) tests.push((e, c) => any.some((when) => hasCome(when, e, c, time.self)));
  return {
    on: time.on,
    self: time.self,
    where: time.where === 'anywhere' ? null : (head.where ?? time.where ?? FIELD),
    ...(tests.length && { test: (e, c) => tests.every((test) => test(e, c)) }),
  };
}
/** Whether one of several things an ability waits for has happened. `own` events are about its card in any case. */
const hasCome = ({ on, self, where, test }: When, e: GameEvent, c: Ctx, own: boolean): boolean =>
  on.includes(e.type) &&
  (own || !self || e.uid === c.self) &&
  (!where || isActiveIn(c.g.asItLeft(c.self), where)) &&
  (!test || test(e, c));

/** "This cost can be paid with [Energy-Blast 3]" if something is true. */
const orPaidWith = (costs: Cost[], test: Test, others: Cost[]): Cost =>
  costNow(costs.map(({ label }) => label).join(', '), (c) =>
    test(c, new Scene()) ? [either(costs, others)] : costs,
  );

export function automatic(
  head: Head,
  event: Time,
  sentences: Sentence[],
  more: AbilityOptions = {},
): Ability {
  const [options, run] = compile(
    sentences,
    (c) => {
      const { self, event: e } = c;
      if (!e) return [self];
      const time = event.any?.find(({ on }) => on.includes(e.type)) ?? event;
      if (time.about) return time.about(e, c);
      return time.self && e.type !== 'boosted' && e.type !== 'rodeUpon' ? [self] : spokenOf(e);
    },
    'auto',
  );
  return auto(whenOf(event, head), { ...limited(head), ...options, ...more }, run);
}

function active(head: Head, sentences: Sentence[]): Ability {
  const [options, run] = compile(sentences, (c) => [c.self], 'act');
  const test = head.if;
  const both = options.if;
  return act(
    head.where ?? FIELD,
    {
      ...limited(head),
      ...options,
      ...(test && { if: (c: Ctx) => test(c, new Scene()) && (!both || both(c)) }),
    },
    run,
  );
}
/** What an ability says, with something else that its cost can be paid with. */
const payableWith = ([first, ...others]: Sentence[], pay: (costs: Cost[]) => Cost): Sentence[] | undefined =>
  first?.cost && [{ ...first, cost: [pay(first.cost)] }, ...others];

/** An ability that a card only has while something is true. */
export function given(ability: Ability, test: Test): Ability | undefined {
  const holds = (c: Query): boolean => test(c, new Scene());
  if (ability.kind === 'auto') {
    const { when } = ability;
    return { ...ability, when: { ...when, test: (e, c) => holds(c) && (!when.test || when.test(e, c)) } };
  }
  if (ability.kind === 'act') {
    const { if: also } = ability.options;
    return { ...ability, options: { ...ability.options, if: (c) => holds(c) && (!also || also(c)) } };
  }
  if (ability.kind === 'cont') return { ...ability, apply: (c) => holds(c) && ability.apply(c) };
  return undefined;
}

define('ability', [
  say(
    '[auto]{head}<:|: >if {tests}, reduce this cost by [energy-blast {digits}]. {event}<, |, and >{sentences}',
    ({ head, tests, digits, event, sentences }) =>
      automatic(head, event, sentences, { less: (c) => ({ energy: tests(c, new Scene()) ? digits : 0 }) }),
  ),
  // "The [Energy-Blast] you pay for this cost is reduced by 1 for each card in damage zone."
  say(
    '[auto]{head}<:|: >the [{resource}-blast] you pay for this cost is reduced by {digits} for each {count}. {event}<, |, and >{sentences}',
    ({ head, resource, digits, count, event, sentences }) =>
      automatic(head, event, sentences, { less: (c) => ({ [resource]: digits * count(c, new Scene()) }) }),
  ),

  say(
    '[auto]{head}<:|: >if {tests}, <this cost|this ability\'s cost> can be paid with "[{costlist}<]|>". {event}<, |, and >{sentences}',
    ({ head, tests, costlist, event, sentences }) => {
      const payable = payableWith(sentences, (costs) => orPaidWith(costs, tests, costlist));
      return payable && automatic(head, event, payable);
    },
  ),
  say(
    "[auto]{head}<:|: >if {tests}, <this cost|this ability's cost> is reduced by [{resource}-blast {digits}]. {event}<, |, and >{sentences}",
    ({ head, tests, resource, digits, event, sentences }) =>
      automatic(head, event, sentences, {
        less: (c) => ({ [resource]: tests(c, new Scene()) ? digits : 0 }),
      }),
  ),
  say(
    '[auto]{head}<:|: >this cost can be paid with "<[|>{costlist}<]|>". {event}<, |, and >{sentences}',
    ({ head, costlist, event, sentences }) => {
      const payable = payableWith(sentences, (costs) => either(costs, costlist));
      return payable && automatic(head, event, payable);
    },
  ),
  say('[auto]{head}<:|: >{event}<, |, and >{sentences}', ({ head, event, sentences }) =>
    automatic(head, event, sentences),
  ),
  say('[auto]{head}<:|: >{event}, and {tests}, {sentences}', ({ head, event, tests, sentences }) => {
    const [first, ...others] = sentences as [Sentence, ...Sentence[]];
    /** What it asks for when the event happens has to be so only then, but later sentences may go on counting. */
    const counted: Test = (c, s) => {
      tests(c, s);
      return !first.if || first.if(c, s);
    };
    return automatic(head, { ...event, tests: [...event.tests, (_, c) => tests(c, new Scene())] }, [
      { ...first, if: counted },
      ...others,
    ]);
  }),
  say(
    '[act]{head}<:|: >if {tests}, <this cost|this ability\'s cost> can be paid with "[{costlist}<]|>". {sentences}',
    ({ head, tests, costlist, sentences }) => {
      const payable = payableWith(sentences, (costs) => orPaidWith(costs, tests, costlist));
      return payable && active(head, payable);
    },
  ),
  say('[act]{head}<:|: >{sentences}', ({ head, sentences }) => active(head, sentences)),
  say('[cont]{head}<:|: >{states}', ({ head, states }) => {
    const test = head.if;
    // "This unit …" may be about the card wherever it is.
    return cont(head.where ?? 'anywhere', (c) => {
      const s = new Scene([c.self]);
      if (!test || test(c, s)) inTurn(states)(c, s);
    });
  }),
]);

// ── [CONT] ───────────────────────────────────────────────────────────────────────────────────────

export function lend(c: Cont, s: Scene, uids: number[], gifts: Gift[]): void {
  for (const gift of gifts) {
    const { flags, ability, state } = gift;
    if (gift.stats) c.give(uids, statsOf(gift, c, s));
    if (flags) c.flag(uids, ...flags);
    if (ability) c.grant(uids, ability);
    if (state) c.state(uids, state);
  }
}
/** States that go on from the sentence before them: "if it has three or more, …". */
const goesOn = new WeakSet<State>();
const when = (test: Test, state: State): State => {
  const held: State = (c, s) => test(c, s) && state(c, s);
  if (followsUp.has(test)) goesOn.add(held);
  return held;
};
/** One after the other, without regard to each other. */
const each =
  (...states: State[]): State =>
  (c, s) => {
    for (const state of states) state(c, s);
  };
/** One sentence after the other. What goes on from a sentence needs what that one asks for as well. */
export const inTurn =
  (states: State[]): State =>
  (c, s) => {
    let held = true;
    for (const state of states) if (held || !goesOn.has(state)) held = state(c, s) !== false;
  };
export const lending =
  (them: Group, gifts: Gift[]): State =>
  (c, s) => {
    const uids = them.of(c, s);
    lend(c, s, uids, gifts);
    s.it = uids;
  };
define('state', [
  say(
    "when this unit would attack, <it battles|this unit battles> all of your opponent's front row units",
    (): State => (c) => c.flag(c.self, 'attacksAllFront'),
  ),
  say(
    "when this unit would attack, you may {cost}. if you do, this unit battles all of your opponent's front row units for that battle",
    ({ cost }): State =>
      (c) =>
        c.mayAttackAllFront(c.self, cost),
  ),
  say(
    "when this unit would attack, <it battles|this unit battles> all of <the units in one of your opponent's columns|your opponent's units in a column>",
    (): State => (c) => c.flag(c.self, 'attacksColumn'),
  ),
  say(
    'when this unit would be retired from (gc), bind it instead of retiring',
    (): State => (c) => c.reroute(c.self, (to) => (to === 'drop' ? { to: 'bind' } : null)),
  ),
  say(
    "when your opponent's {card} would be retired from (gc), it is bound instead of being retired",
    ({ card }): State =>
      (c, s) =>
        c.reroute(c.oppGuardians(card(c, s)), (to) => (to === 'drop' ? { to: 'bind' } : null)),
  ),
  say(
    'the number of cards in damage zone for you to lose becomes {n}',
    ({ n }): State =>
      (c) =>
        c.rule('me', { loseAt: n }),
  ),
  say(
    '{them} <gets|get> all of the following according to {number}.{giftlevels}',
    ({ them, number, giftlevels }): State =>
      (c, s) => {
        const n = number(c, s);
        for (const { from, gifts } of giftlevels) if (n >= from) lend(c, s, them.of(c, s), gifts);
      },
  ),
  say(
    'your opponent cannot call <sentinels|cards with sentinel> from <hand|their hand> to (gc)',
    (): State => (c) => c.rule('opp', { noSentinels: true }),
  ),
  say(
    'your opponent cannot play blitz orders<| from hand>',
    (): State => (c) => c.rule('opp', { noBlitz: true }),
  ),

  say(
    '{whose} drive cannot be reduced by card effects',
    ({ whose }): State =>
      (c, s) =>
        c.flag(whose.of(c, s), 'driveCannotDrop'),
  ),

  say(
    'this card is <also |>regarded as a {tag}<| card>',
    ({ tag }): State =>
      (c) =>
        c.alsoTagged(c.self, tag),
  ),
  say(
    'this card has {race} as an additional race',
    ({ race }): State =>
      (c) =>
        c.alsoOfRace(c.self, race),
  ),
  say(
    '<on each turn, |>you can play <a total of |>{n} orders',
    ({ n }): State =>
      (c) =>
        c.rule('me', { ordersPerTurn: n }),
  ),
  say(
    '<you |>cannot play normal orders other than {race}',
    ({ race }): State =>
      (c) =>
        c.rule('me', {
          ordersOnly: { where: (uid) => !c.is(uid, { order: 'normal' }) || c.is(uid, { race }) },
        }),
  ),
  say(
    'you cannot play an order with the same card name as an order you played this turn',
    (): State => (c) => c.rule('me', { noOrderTwice: {} }),
  ),
  say(
    'the [power] increase of your persona ride becomes +{digits} instead of +{digits2}',
    ({ digits, digits2 }): State =>
      (c) =>
        c.rule('me', { personaPower: digits - digits2 }),
  ),
  say(
    "when this unit would be retired for <the cost of your card's ability|the cost of a card's ability|your card's cost>, <it may be regarded as retiring two units|it may be regarded as retiring two rear-guards|you may retire it as two rear-guards|you may retire it as two units>",
    (): State => (c) => c.flag(c.self, 'doubleRetire'),
  ),
  say(
    'when this unit would be retired for the cost of the ability of your {unit}, <it may be regarded as retiring two units|you may retire it as two rear-guards|you may retire it as two units>',
    ({ unit }): State =>
      (c, s) => {
        if (c.is(c.vg, unit.which(c, s))) c.flag(c.self, 'doubleRetireForVanguard');
      },
  ),
  say(
    "when a grade 3 card would be revealed from hand for the cost of your card's ability, this card may be revealed as <two cards|a grade 3 card>",
    (_, __, said): State =>
      (c) =>
        c.flag(c.self, said.endsWith('two cards') ? 'doubleReveal' : 'revealedAsGrade3'),
  ),
  say(
    'for each {count}, all of your {unit} get {stat} +{digits}',
    ({ count, unit, stat, digits }): State =>
      (c, s) =>
        c.give(allOf(unit)(c, s), { [stat]: digits * count(c, s) }),
  ),
  say(
    'all {unit} on your (gc){tails} get {stat} +{digits}',
    ({ unit, tails, stat, digits }): State =>
      (c, s) =>
        c.give(c.guardians({ ...unit.which(c, s), ...tails(c, s) }), { [stat]: digits }),
  ),
  // Whoever they belong to
  say(
    'all {unit} get {stat} -{digits}',
    ({ unit, stat, digits }): State =>
      (c, s) => {
        for (const whose of ['me', 'opp'] as const)
          c.give(unitsOf(unit.rank, unit.which, whose)(c, s), { [stat]: -digits });
      },
  ),
  say(
    'all of your {card} on your (gc) <get|gets> {gifts}',
    ({ card, gifts }): State =>
      (c, s) =>
        lend(c, s, c.guardians(card(c, s)), gifts),
  ),
  say(
    'this card is only from {race}',
    ({ race }): State =>
      (c) =>
        c.onlyFrom(c.self, race),
  ),
  say(
    'this card is only from {name}',
    ({ name }): State =>
      (c) =>
        c.onlyFrom(c.self, name),
  ),
  say(
    '{whose} original {stat} becomes {digits}',
    ({ whose, stat, digits }): State =>
      (c, s) => {
        s.it = whose.of(c, s);
        c.original(s.it, { [stat]: digits });
      },
  ),
  say(
    'the original {stat} of all of your {unit} <becomes|become> {digits}',
    ({ stat, unit, digits }): State =>
      (c, s) =>
        c.original(allOf(unit)(c, s), { [stat]: digits }),
  ),
  say(
    'the original [shield] of your {card} becomes {digits}',
    ({ card, digits }): State =>
      (c, s) => {
        const which = card(c, s);
        c.original([...c.hand(which), ...c.units(which), ...c.guardians(which)], { shield: digits });
      },
  ),
  say(
    'this unit cannot attack from the front row',
    (): State => (c) => {
      if (c.is(c.self, { row: 'front' })) c.flag(c.self, 'cannotAttack');
    },
  ),
  say(
    "when this unit would attack a rear-guard, <this unit|it> battles all of your opponent's front row rear-guards",
    (): State => (c) => c.flag(c.self, 'attacksFrontRears'),
  ),
  say(
    'this card is regarded as grade {n}',
    ({ n }): State =>
      (c) =>
        c.give(c.self, { grade: n - (c.def(c.self).grade ?? 0) }),
  ),
  say(
    "this card cannot be ridden other than by this card's ability",
    (): State => (c) => {
      if (['hand', 'ride'].includes(c.card(c.self).zone)) c.flag(c.self, 'cannotBeRidden');
    },
  ),
  say(
    'this card cannot be ridden other than by the ability of {one}',
    ({ one }): State =>
      (c, s) =>
        c.riddenOnlyBy(c.self, one(c, s)),
  ),
  say('this card cannot be called to (rc)', (): State => (c) => c.flag(c.self, 'cannotBeCalledToRear')),
  say(
    '<you |but you |>cannot play orders other than {names} or <regalis piece|[regalis piece]>',
    ({ names }): State =>
      (c) =>
        c.rule('me', {
          ordersOnly: { where: (uid) => c.is(uid, { name: names }) || c.is(uid, { tag: 'regalis piece' }) },
        }),
  ),
  say(
    "cannot play set orders, and can only put set orders into order zone with this crest's ability",
    (): State => (c) => c.rule('me', { setOrdersBy: c.name(c.self) }),
  ),
  say(
    'you cannot activate the [act] abilities of {card}',
    ({ card }): State =>
      (c, s) =>
        c.rule('me', { noAct: [card(c, s)] }),
  ),
  say(
    '{them} cannot [stand] by the {keyword} ability',
    ({ them, keyword }): State =>
      (c, s) =>
        c.notStoodBy(them.of(c, s), keyword),
  ),
  say('this unit cannot be boosted', (): State => (c) => c.flag(c.self, 'cannotBeBoosted')),
  say('your vanguard cannot be boosted', (): State => (c) => c.flag(c.vg, 'cannotBeBoosted')),
  say(
    "<the|this> costs of this unit's [auto] abilities are lost",
    (): State => (c) => c.flag(c.self, 'freeAuto'),
  ),
  say(
    "when this unit would attack a rear-guard, this unit battles all of your opponent's rear-guards in the same column as that unit",
    (): State => (c) => c.flag(c.self, 'attacksRearColumn'),
  ),
  say('this card is regarded as a set order', (): State => (c) => c.flag(c.self, 'countsAsSetOrder')),
  say('this card cannot be played', (): State => (c) => c.flag(c.self, 'cannotBePlayed')),
  say(
    'you can only put one {name} into order zone',
    ({ name }): State =>
      (c) =>
        c.is(c.self, { name }) && c.flag(c.self, 'onlyOneInOrderZone'),
  ),
  // Nothing puts it there but what may.
  say('<it |>cannot be put into order zone other than by the ability of {one}', (): State => () => {}),
  say(
    'your world becomes {worlds}',
    ({ worlds }): State =>
      (c) =>
        c.rule('me', { world: worlds[0]! }),
  ),
  say(
    'the following effects are active according to the number of cards in order zone.{worldlevels}',
    ({ worldlevels }): State =>
      (c, s) => {
        const n = c.orderZone().length;
        worldlevels.findLast(({ from }) => n >= from)?.state(c, s);
      },
  ),
  say(
    'this unit gets all of the following according to {number}.{worldlevels}',
    ({ number, worldlevels }): State =>
      (c, s) => {
        const n = number(c, s);
        for (const { from, state } of worldlevels) if (n >= from) state(c, s);
      },
  ),

  say(
    'you cannot ride cards other than {race}',
    ({ race }): State =>
      (c) =>
        c.rule('me', { rideOnly: [{ race }] }),
  ),
  say(
    'you cannot ride grade {n} or greater cards other than {names}',
    ({ n, names }): State =>
      (c) =>
        c.rule('me', { rideOnly: [{ has: names, from: n }] }),
  ),
  say(
    'you cannot ride grade {n} or greater cards without {names} in their card <name|names>',
    ({ n, names }): State =>
      (c) =>
        c.rule('me', { rideOnly: [{ has: names, from: n }] }),
  ),
  say(
    'this card is only from {name}',
    ({ name }): State =>
      (c) =>
        c.onlyFrom(c.self, name),
  ),
  say('{them} <also |>{gifts}', ({ them, gifts }) =>
    gifts.some((gift) => gift.adds) ? undefined : lending(them, gifts),
  ),
  say('your {unit} {gifts}', ({ unit, gifts }) =>
    gifts.some((gift) => gift.adds) ? undefined : lending({ whose: 'me', of: allOf(unit) }, gifts),
  ),
  say(
    'this card is <also |>regarded as {name}',
    ({ name }): State =>
      (c) =>
        c.alsoNamed(c.self, name),
  ),
  say(
    'this unit is <also |>regarded as {name}',
    ({ name }): State =>
      (c) =>
        c.alsoNamed(c.self, name),
  ),
  say(
    '<your opponent cannot|your opponent can not> intercept',
    (): State => (c) => c.rule('opp', { noIntercept: true }),
  ),
  say(
    'when your opponent would call cards from <hand|their hand> to (gc), they must call {n} or more<| cards> at the same time',
    ({ n }): State =>
      (c) =>
        c.rule('opp', { guardAtLeast: n }),
  ),
]);
define('giftlevels', [
  say('<\n• |\n•|\n>{n} or more<| cards>< - |-|: | >{gifts}<.|>', ({ n, gifts }) => [{ from: n, gifts }]),
  say('<\n• |\n•|\n>{n} or more<| cards>< - |-|: | >{gifts}<.|>{giftlevels}', ({ n, gifts, giftlevels }) => [
    { from: n, gifts },
    ...giftlevels,
  ]),
]);
define('worldlevels', [
  say('<\n• |\n•|\n>{n} <card|or more cards|or more>< - |-| >{clause}<.|>', ({ n, clause }) => [
    { from: n, state: clause },
  ]),
  say(
    '<\n• |\n•|\n>{n} <card|or more cards|or more>< - |-| >{clause}<.|>{worldlevels}',
    ({ n, clause, worldlevels }) => [{ from: n, state: clause }, ...worldlevels],
  ),
]);
// A condition covers everything up to the full stop: "if …, this unit gets …, and your opponent cannot …".
define('clause', [
  say('{state}', ({ state }) => state),
  say('{state}, and {clause}', ({ state, clause }) => each(state, clause)),
  say('{state}, {clause}', ({ state, clause }) => each(state, clause)),
  // "It" is the unit that the condition is about, and not the one that got something in between.
  say(
    'if you have <a|an> {unit}, {state}, and if it is <a|an> {card}, {state2}',
    ({ unit, state, card, state2 }) => {
      const units = allOf(unit);
      const isCard: Test = (c, s) => units(c, s).some((uid) => c.is(uid, card(c, s)));
      return when((c, s) => units(c, s).length > 0, each(state, when(isCard, state2)));
    },
  ),
  say('if {tests}, {clause}', ({ tests, clause }) => when(tests, clause)),
  // Every one of those cards gives its own, so those of two copies can be used once each.
  say(
    'if {place} has {card}, this unit gets all of their [act] abilities and {gifts}, and {clause}',
    ({ place, card, gifts, clause }): State =>
      (c, s) => {
        const cards = place.cards(c, s, card(c, s));
        if (!cards.length) return;
        for (const from of cards) {
          const { id: def } = c.def(from);
          for (const { key, kind } of c.g.db.script(def).abilities)
            if (kind === 'act') c.grant(c.self, { def, key, data: { from } });
        }
        lend(c, s, [c.self], gifts);
        clause(c, s);
      },
  ),
  say('during your turn, {clause}', ({ clause }) => when((c) => c.myTurn, clause)),
  say("during your opponent's turn, {clause}", ({ clause }) => when((c) => !c.myTurn, clause)),
  say('during the turn this unit is placed, {clause}', ({ clause }) =>
    when((c) => c.placedThisTurn(c.self), clause),
  ),
  say('during your {phase} phase, {clause}', ({ phase, clause }) =>
    when((c) => c.myTurn && c.phase === phase, clause),
  ),
  say("during your opponent's {phase} phase, {clause}", ({ phase, clause }) =>
    when((c) => !c.myTurn && c.phase === phase, clause),
  ),
  say(
    'during <the battle|a battle|the battle that|a battle that> this unit attacked, {clause}',
    ({ clause }) => when((c) => c.battle?.attacker === c.self, clause),
  ),
  say(
    'during <the battle|a battle|the battle that|a battle that> this unit attacked a {unit}, {clause}',
    ({ unit, clause }) =>
      when(
        (c, s) =>
          c.battle?.attacker === c.self &&
          unitsOf(unit.rank, unit.which, 'opp')(c, s).some((uid) => c.battle!.targets.includes(uid)),
        clause,
      ),
  ),
  say('during the battle your vanguard attacked, {clause}', ({ clause }) =>
    when((c) => c.battle?.attacker === c.vg, clause),
  ),
  say('during the battle this unit is boosted, {clause}', ({ clause }) =>
    when((c) => c.battle?.attacker === c.self && c.battle.boosters.length > 0, clause),
  ),
  say('during the battle this unit <boosted|boosts> {one}, {clause}', ({ one, clause }) =>
    when((c, s) => !!c.battle?.boosters.includes(c.self) && c.is(c.battle.attacker, one(c, s)), clause),
  ),
  say('during the battle this unit <boosted|boosts> <a|an|your> {unit}, {clause}', ({ unit, clause }) =>
    when(
      (c, s) =>
        !!c.battle?.boosters.includes(c.self) &&
        unitsOf(unit.rank, unit.which, 'me')(c, s).includes(c.battle.attacker),
      clause,
    ),
  ),
  say(
    'for <each|every> {count}, {them} {gifts}',
    ({ count, them, gifts }): State =>
      (c, s) =>
        lend(
          c,
          s,
          them.of(c, s),
          gifts.map((gift) => ({ ...gift, times: count })),
        ),
  ),
  say(
    'during <the battle|a battle|the battle that|a battle that> this unit <boosted|boosts>, {clause}',
    ({ clause }) => when((c) => c.battle?.boosters.includes(c.self) ?? false, clause),
  ),
]);
// "+10000 instead of +5000" is about the sentence before it, so it needs what that one asks for as well (11.2.4).
define('addition', [
  say('if {tests}, {addition}', ({ tests, addition }) => when(tests, addition)),
  say('{them} {gifts}', ({ them, gifts }) =>
    gifts.some((gift) => gift.adds) ? lending(them, gifts) : undefined,
  ),
  // This unit has got it from the sentence before.
  say(
    'all of your {unit} get {stat} +{digits} instead of this unit',
    ({ unit, stat, digits }): State =>
      (c, s) => {
        c.give(c.self, { [stat]: -digits });
        c.give(allOf(unit)(c, s), { [stat]: digits });
      },
  ),
]);
define('additions', [
  say('. then, {clause}', ({ clause }) => clause),
  say('<. |.\n>{addition}', ({ addition }) => addition),
]);
define('statement', [
  say('{clause}', ({ clause }) => clause),
  say(
    '{clause}{additions}',
    ({ clause, additions }): State =>
      (c, s) =>
        clause(c, s) !== false && additions(c, s),
  ),
]);
define('states', [
  say('{statement}<.|>', ({ statement }) => [statement]),
  say('{statement}<. |.\n>{states}', ({ statement, states }) => [statement, ...states]),
]);

// ── Entries of a card's text ─────────────────────────────────────────────────────────────────────

define('heading', [
  say(
    '[cont]{head}<:|: ><during your turn, |>if {tests}, {state}, and if {tests2}, <it|this card|this unit> gets all of the following<.|:|>',
    ({ head, tests, state, tests2 }, _, said) => {
      const inTime: Test = (c) => !/during your turn, /i.test(said) || c.myTurn;
      const holds: Test = (c, s) => inTime(c, s) && (!head.if || head.if(c, s)) && tests(c, s);
      return {
        if: (c, s) => holds(c, s) && tests2(c, s),
        also: [cont(head.where ?? 'anywhere', (c) => when(holds, state)(c, new Scene([c.self])))],
      };
    },
  ),
  say('[cont]<:|: >if {tests}, this <card|unit> <gets|has> all of the following<.|:|>', ({ tests }) => ({
    if: tests,
    also: [],
  })),
  say('[cont]{head}<:|: >if {tests}, all of the following abilities are active<.|:|>', ({ head, tests }) => ({
    if: (c, s) =>
      (!head.where || isActiveIn(c.card(c.self), head.where)) && (!head.if || head.if(c, s)) && tests(c, s),
    also: [],
  })),
  say(
    '[cont]<:|: >if {tests}, this card gets all of the following according to {number}<.|:|>',
    ({ tests, number }) => ({
      if: (c, s) => {
        s.counted = number;
        return tests(c, s);
      },
      also: [],
    }),
  ),
  say(
    '[cont]<:|: >if {tests}, {state}<, and it| and it|, and this card|, and> gets all of the following<.|:|>',
    ({ tests, state }) => ({
      if: tests,
      also: [cont('anywhere', (c) => when(tests, state)(c, new Scene([c.self])))],
    }),
  ),
  say(
    '[cont]<:|: >if {tests}, this card gets all of the following, and {gifts}<.|:|>',
    ({ tests, gifts }) => ({
      if: tests,
      also: [
        cont('anywhere', (c) => when(tests, (q, s) => lend(q, s, [q.self], gifts))(c, new Scene([c.self]))),
      ],
    }),
  ),
  say(
    '[cont]{head}<:|: >if {tests}, this unit gets all of the following, and {gifts}{additions}<.|:|>',
    ({ head, tests, gifts, additions }) => ({
      if: tests,
      also: [
        cont(head.where ?? 'anywhere', (c) =>
          when(tests, (q, s) => {
            lend(q, s, [q.self], gifts);
            additions(q, s);
          })(c, new Scene([c.self])),
        ),
      ],
    }),
  ),
  say(
    '[cont]<:|: >if {tests}, this card gets {gifts} and all of the following<.|:|>',
    ({ tests, gifts }) => ({
      if: tests,
      also: [
        cont('anywhere', (c) => when(tests, (q, s) => lend(q, s, [q.self], gifts))(c, new Scene([c.self]))),
      ],
    }),
  ),
  say(
    '[cont]<:|: >{state}, and if {tests}, <it|this card> gets all of the following<.|:|>',
    ({ state, tests }) => ({
      if: tests,
      also: [cont('anywhere', (c) => void state(c, new Scene([c.self])))],
    }),
  ),
  say(
    '[cont]<:|: >if {tests}, {state}. then, if {tests2}, this card gets all of the following<.|:|>',
    ({ tests, state, tests2 }) => ({
      if: (c, s) => tests(c, s) && tests2(c, s),
      also: [cont('anywhere', (c) => when(tests, state)(c, new Scene([c.self])))],
    }),
  ),
  say('[cont]<:|: >this card gets all of the following according to {number}<.|:|>', ({ number }) => ({
    if(_, s) {
      s.counted = number;
      return true;
    },
    also: [],
  })),
  // "[Glitter]-Michu": what follows needs a [Glitter] vanguard with that in its card name (14.47.3).
  spell(/\[?Glitter\]?-(\w+)\.?$/iy, (m) => ({
    if: (c: Query) => c.vgIs({ tag: 'glitter', has: m[1]! }),
    also: [],
  })),
]);
// "•Two or more - [CONT](RC):…"
define('tier', [say('•{n} or more<| cards> - {entry}', ({ n, entry }) => ({ from: n, entry }))]);
/** Names of skills. What they mean is said by the ability itself. */
const NAMED =
  '<friend|operate|unmoor|overcharge|powerful|sweetlink|cannonball|magia|unisondress|dressboost|[dressboost]|[revoldress]|dominate|[double attack]|[dangerous skill]|[deal]|[oversized!]>';
/** The same on the cards of Buddyfight, whose rules name them all (17.16.14). */
const NAMED_IN_BUDDYFIGHT =
  '<buddy call|my buddy!|jackknife braveheart|great spell, saturday night devil fever|clear serenity|dragon throne|thunder mine|"thunder mine"|hundred demons sorcery, evil pulse|shadow dive|armor reuse|horn of demise, gjallarhorn|chosen being|lunatic|accel end|judgement day|purgatory knight, forever|spectral strike>';
/** What an order asks for before it can be played. */
define('terms', [
  say('play this with {costs}', ({ costs }) => ({ cost: costs })),
  say('play this <only |>if {tests}', ({ tests }) => ({ if: tests })),
  say('play this with {costs}<, | >if {tests}', ({ costs, tests }) => ({ cost: costs, if: tests })),
  say('if {tests}, play this with {costs}', ({ costs, tests }) => ({ cost: costs, if: tests })),
  say(
    'if {tests}, this ability can be played without paying the cost.\n{terms}',
    ({ tests, terms: { cost = [], ...terms } }) => ({
      ...terms,
      cost: cost.map((price) => unless((c) => tests(c, new Scene()), price)),
    }),
  ),
]);
/** The effect of an order. */
export function played(sentences: Sentence[], terms: Slots['terms'] = {}): Ability[] {
  const [options, run] = compile(sentences, () => [], 'play');
  const { if: test, cost } = terms;
  const also = options.if;
  return [
    play(
      {
        ...options,
        ...(cost && { cost }),
        ...(test && { if: (c: Ctx) => test(c, new Scene()) && (!also || also(c)) }),
      },
      run,
    ),
  ];
}
define('entry', [
  say('[cont]<:|: >when this card would be put into drop from order zone, {sentences}', ({ sentences }) => {
    const [, run] = compile(sentences, () => [], 'auto');
    return [cont('order', (c) => c.beforeDrop(run))];
  }),
]);
define('skillname', [spell(/[A-Za-zô'. -]+?(?= -| \()|\[[A-Za-z ]+\]/y, ([name]) => name)]);
define('entry', [
  spell(/\[?(?:Prisoner|Happy Toys)\]?\.?$/iy, () => []),
  say('[cont]<:|: >you may only have <up to |>{n} {name} in a deck.\n{entry}', ({ entry }) => entry),

  ...[`${NAMED}< - | >{entry}`, `${NAMED_IN_BUDDYFIGHT} - {entry}`].map((words) =>
    say(words as '{entry}', ({ entry }, _, said) => {
      const [, name] = /^\[?(.+?)\]?(?: - | (?=\[))/.exec(said)!;
      return entry.map((ability) => named(ability, name!));
    }),
  ),
  say('{skillname} (active <if|when> {tests}) - {ability}', ({ tests, ability }) => {
    const own = given(ability, tests);
    return own && [own];
  }),
  ...(
    [
      ['white wings', 1],
      ['black wings', 0],
    ] as const
  ).map(([name, odd]) =>
    say(`${name} - {ability}`, ({ ability }) => {
      const own = given(ability, (c) => hasWings(c, odd));
      return own && [own];
    }),
  ),
  ...(
    [
      ['[divine skill]', 'divine'],
      ['[unique skill]', 'unique'],
    ] as const
  ).map(([name, limit]) =>
    say(`${name} - {ability}`, ({ ability }) => [
      { ...ability, options: { ...ability.options, limit } } as Ability,
    ]),
  ),
  say('dressup<-| - >{name}', ({ name }) => alsoRegardedAs(name, 0)),
  say('{ability}', ({ ability }): Ability[] => [ability]),
  say('[cont]:sentinel', () => [note()]),
  // Marks that the card's data already has
  spell(/(?:\[?(?:Glitter|Regalis Piece|Ace Unit)\]?)\.?$/iy, () => []),
  say('{terms}<!|.|>', ({ terms }) => played([{ steps: [] }], terms)),
  say('{terms}<!|.><\n| >{sentences}', ({ terms, sentences }) => played(sentences, terms)),
  say('additional effect<: | - |-|:>{sentences}<!|>', ({ sentences }) => [
    additionalEffect(compile(sentences, () => [], 'play')[1]),
  ]),
  say('{sentences}', ({ sentences }) => played(sentences)),
]);

// An ability for the player, which nothing marks as one: "you get "When your vanguard attacks, …""
define('promise', [
  say('"<[cont]:|>{states}"', ({ states }, text) =>
    text.grant(cont('VC/RC', (c) => inTurn(states)(c, new Scene()))),
  ),
  say('"{event}<, |, and >{sentences}"', ({ event, sentences }, text) =>
    text.grant(automatic({ where: 'VC' }, event, sentences)),
  ),
]);
// The player has an ability until then as well if something happens at the end of a later turn.
define('step', [
  say("at the end of your opponent's next turn, {steps}", ({ steps }, text) => {
    // Cards that the text has spoken of before would not be known then.
    if (steps[0]!.them?.spokenOf) return undefined;
    const end = on('turnEnding', false, null, (e, c) => e.side === c.opp);
    const name = text.grant(automatic({ where: 'VC' }, end, [{ steps }]));
    return simply((c) => c.gain(name, 'opponentTurn'));
  }),
]);
// An effect that a card keeps under a name, for abilities that say when it is used
define('entry', [
  say('{entry}\nsinastery - {sentences}', ({ entry, sentences }, text) => {
    const [options, run] = compile(sentences, ({ self }) => [self], 'act');
    text.grants.sinastery = later(function* (c) {
      if (options.if && !options.if(c)) return;
      if (options.cost && !(yield* c.mayPay(options.cost, options.idle?.(c)))) return;
      const flow = run(c);
      if (flow) yield* flow;
    });
    return entry;
  }),
]);
define('step', [
  say("use this unit's sinastery", () => ({
    *run(c): Flow {
      yield* c.borrow(c.def(c.self).id, 'sinastery');
    },
  })),
  // This unit does what the other card says, so "this unit" is the one that uses it.
  say("use that card's sinastery", () => ({
    *run(c, s): Flow {
      for (const uid of s.paidWith(c, ['soul'])) yield* c.borrow(c.def(uid).id, 'sinastery');
    },
  })),
]);
define('entry', [
  // The name ends with an exclamation mark, which plain wording takes for the end of the sentence.
  say('[cont]<:|: >during this fight, this card is <also |>regarded as {name}.', ({ name }) =>
    alsoRegardedAs(name),
  ),
]);
define('entry', [
  say(
    '[cont]<:|: >during this fight, this card is <also |>regarded as {name} and {name2}.',
    ({ name, name2 }) => [...alsoRegardedAs(name), ...alsoRegardedAs(name2)],
  ),
]);
