/** What only a few cards do, and to whom. */
import { auto, cont, when } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';
import type { Resource, RuleChange, Stats } from '#engine/state.ts';
import { columnOf, isFront, REAR_CIRCLES, type RearCircle, type Until } from '#engine/types.ts';
import { allOf, attacking, both, FIELD, stillThere, unitsOf } from './cards.ts';
import { justNow } from './conditions.ts';
import { giving, SILENCED } from './gifts.ts';
import { define, say } from './phrases.ts';
import { forEvery, type Group, type Place, type Quantity, Scene, type Step, type Which } from './slots.ts';
import {
  all,
  askedFor,
  comesToNothing,
  done,
  fate,
  idleFor,
  idleIf,
  inOrder,
  oneOf,
  perform,
  performing,
  performingUpTo,
  rule,
  searchingDeck,
  simply,
  sized,
  spoken,
  staysNothing,
  timesOver,
  took,
} from './steps.ts';
import { printedOn } from './timings.ts';
import { withoutMarks } from './wording.ts';

const statOf = (c: Ctx, uid: number, stat: keyof Stats): number =>
  stat === 'drive'
    ? c.g.values(uid).drive
    : stat === 'critical'
      ? c.critical(uid)
      : stat === 'shield'
        ? c.g.shield(uid)
        : stat === 'grade'
          ? c.grade(uid)
          : c.power(uid);

/** Gives units what they lack of a number, or takes what they have beyond it. */
function bringing(group: Group, stat: keyof Stats, to: (c: Ctx) => number | null, until: Until): Step {
  const change = (c: Ctx, uid: number): number => (to(c) ?? statOf(c, uid, stat)) - statOf(c, uid, stat);
  // Nobody wants a unit of their own to lose by it, or an opposing one to gain.
  const isWelcome = (n: number): boolean => (group.whose === 'me' ? n > 0 : n < 0);
  return idleIf(
    (c, s) => s.it.length > 0 && !s.it.some((uid) => isWelcome(change(c, uid))),
    done(group, fate('help', 'harm'), (c, uids) => {
      for (const uid of uids) c.give(uid, { [stat]: change(c, uid) }, until);
    }),
  );
}

/** In the columns of these units, where they are or were last. */
const besides = (c: Ctx, units: number[]): RearCircle[] => {
  const columns = units.map((uid) => columnOf(c.g.lastCircle(uid) ?? 'V'));
  return REAR_CIRCLES.filter((circle) => columns.includes(columnOf(circle)));
};

/** This unit trades places with another. */
const swapping = (other: Group): Step =>
  done(other, fate('arrange', 'harm', 'Swap'), (c, uids) => {
    for (const uid of uids) c.swap(uid, c.self);
  });

/** A limit on oneself, for which alone nobody would use an ability. */
const forbidding = (change: RuleChange, until: Until): Step => ({
  ...rule('me', change, until),
  idle: () => true,
});

/** This unit can do what is printed on another card as well. */
function getAbilitiesOf(c: Ctx, card: number, until: Until): void {
  const { id } = c.def(card);
  for (const { key, kind } of c.g.db.script(id).abilities)
    if (kind !== 'note') c.grant(c.self, { def: id, key }, until);
}

/** "Choose up to one … and up to one …", from one place or from two. */
function choosingBoth(...wishes: [Quantity, Which, Place][]): Step {
  return {
    *run(c, s, after): Flow {
      const found: number[] = [];
      for (const [quantity, card, place] of wishes) {
        const from = place.cards(c, s, card(c, s)).filter((uid) => !found.includes(uid));
        found.push(...(yield* c.choose(from, { ...sized(quantity, c, s), ...askedFor(c, s, from, after) })));
      }
      took(c, s, found);
    },
  };
}

/** One of two kinds of cards among those that are looked at: units come to a circle, the others into hand. */
const callingOrTaking = (unit: Which, other: Which): Step => ({
  *run(c, s): Flow {
    const fits = s.left.filter((uid) => c.is(uid, unit(c, s)) || c.is(uid, other(c, s)));
    const [card] = yield* c.choose(fits, { upTo: true, intent: 'gain', among: s.left });
    if (card === undefined) return;
    s.take([card]);
    if (c.is(card, unit(c, s))) yield* c.call(card);
    else {
      c.reveal(card);
      c.toHand(card);
    }
  },
});

/** What the [AUTO] abilities of units cost less. */
const reducingCost =
  (them: Group, resource: Resource, by: number) =>
  (until: Until): Step =>
    done(them, fate('help', 'harm'), (c, uids) => c.discount(uids, { [resource]: by, kind: 'auto' }, until));

define('lasting', [
  say(
    'your opponent cannot call {card} <from hand |>to (gc)<| from hand>',
    ({ card }) =>
      (until) =>
        simply((c, s) => c.rule('opp', { noGuard: [card(c, s)] }, until)),
  ),
  say(
    "when you would [soul-charge] by your card's ability, increase that number by {n}",
    ({ n }) =>
      (until) =>
        rule('me', { moreSoulCharge: n }, until),
  ),
  say(
    'your persona ride also increases the [power] of your back row units',
    () => (until) => rule('me', { personaForAll: true }, until),
  ),
  say(
    "when you would move or swap your rear-guard's position during your main phase, you may move them horizontally",
    () => (until) => rule('me', { movesSideways: true }, until),
  ),
  say(
    "reduce the next [{resource}-blast] cost of that unit's original [act] ability by ({digits})",
    ({ resource, digits }) =>
      (until) =>
        done(spoken(), fate('help', 'harm'), (c, uids) =>
          c.discount(uids, { [resource]: digits, once: true, kind: 'act' }, until),
        ),
  ),
  say(
    'reduce the next [{resource}-blast] cost you pay when you would play {card} by ({digits})',
    ({ resource, card, digits }) =>
      (until) =>
        simply((c, s) => c.discount(card(c, s), { [resource]: digits, once: true }, until)),
  ),
  say(
    'reduce the [{resource}-blast] cost you pay when you would play <a|an> {card} by ({digits})',
    ({ resource, card, digits }) =>
      (until) =>
        simply((c, s) => c.discount(card(c, s), { [resource]: digits }, until)),
  ),
  say(
    'you cannot ride from hand',
    () => (until) => rule('me', { rideOnly: [{ zone: 'hand', has: [] }] }, until),
  ),
  say(
    'you <may|can> play up to a total of two orders, and play the next set order without paying its cost',
    () => (until) =>
      simply((c) => {
        c.rule('me', { ordersPerTurn: 2 }, until);
        c.count('freeSet');
      }),
  ),
  say('your trigger effects activate twice', () => (until) => rule('me', { triggersTwice: true }, until)),
  say(
    "your opponent cannot call with your prison's ability",
    () => (until) => rule('opp', { noRelease: true }, until),
  ),
  say(
    "{them} can attack <your opponent's back row units|from the back row>",
    ({ them }, _, said) =>
      (until) =>
        done(them, fate('help', 'help'), (c, uids) =>
          c.flag(uids, /from the back row$/i.test(said) ? 'attacksFromBack' : 'attacksIntoBack', until),
        ),
  ),
  say(
    "{card} in bind cannot move to other zones by your opponent's card effects",
    ({ card }) =>
      (until) =>
        simply((c, s) => c.g.modify({ on: c.bind(card(c, s)), flags: ['safeInBind'] }, until, c.me)),
  ),
  say(
    'when they would call cards from hand to (gc), they must call {n} or more at the same time',
    ({ n }) =>
      (until) =>
        rule('opp', { guardAtLeast: n }, until),
  ),
  say(
    "this unit's attack will hit regardless of [power] if the sum of the grades of your opponent's guardians is not 3 or greater",
    () => (until) => simply((c) => c.flag(c.self, 'hitsBelowGrade3', until)),
  ),
  say(
    'the [power] increase of trigger effects revealed during your drive check <get|gets> +{digits}',
    ({ digits }) =>
      (until) =>
        rule('me', { triggerBonusOf: [{ cards: {}, by: digits, drive: true }] }, until),
  ),
  say(
    '{them} gets all of the original abilities of that card',
    ({ them }) =>
      (until) =>
        simply((c, s) => {
          const [card] = s.chosen;
          if (card !== undefined && them.of(c, s).length) getAbilitiesOf(c, card, until);
        }),
  ),
  say("this unit gets that chosen card's card name and all of its abilities", (_, text) => {
    const name = text.grant(
      cont('VC', (c) => c.alsoNamed(c.self, c.def(c.card(c.self).marks.namesake!).name)),
    );
    return (until) =>
      simply((c, s) => {
        const [card] = s.chosen;
        if (card === undefined) return;
        c.setMark(c.self, 'namesake', card);
        c.grant(c.self, name, until);
        getAbilitiesOf(c, card, until);
      });
  }),
  say(
    "reduce the next [{resource}-blast] cost you pay for that <unit's|card's> <ability|abilities|[auto] abilities|[act] ability> by ({digits})",
    ({ resource, digits }, _, said) =>
      (until) =>
        done(spoken(), fate('help', 'harm'), (c, uids) => {
          const kind = /\[auto\]/i.test(said) ? 'auto' : /\[act\]/i.test(said) ? 'act' : undefined;
          c.discount(uids, { [resource]: digits, once: true, ...(kind && { kind }) }, until);
        }),
  ),
  say(
    'for the battle your vanguard attacked, your vanguard also battles that unit',
    () => (until) =>
      done(spoken('opp'), fate('help', 'harm'), (c, units) =>
        c.rule('me', { alsoBattles: [{ units }] }, until),
      ),
  ),
  say(
    'when your vanguard with {names} in its card name would attack, it also battles that unit as well',
    ({ names }) =>
      (until) =>
        done(spoken('opp'), fate('help', 'harm'), (c, units) =>
          c.rule('me', { alsoBattles: [{ units, has: names }] }, until),
        ),
  ),
  say(
    'all of the cards on the chosen (rc) lose all of their abilities, and cannot get them',
    () => (until) => simply((c, s) => c.flag(s.chosen, SILENCED, until)),
  ),
  say(
    'you perform drive checks for the battles that unit attacks',
    () => (until) => done(spoken(), fate('help', 'harm'), (c, uids) => c.flag(uids, 'drives', until)),
  ),
  say(
    '<you perform|this unit performs> drive checks for the <battle|battles> this unit attacked',
    () => (until) => simply((c) => c.flag(c.self, 'drives', until)),
  ),
  say(
    "your opponent cannot activate <their card's [auto] abilities|their cards' [auto] abilities|the [auto] abilities of their cards>",
    () => (until) => rule('opp', { silent: true }, until),
  ),
  say(
    'you cannot ride grade {n} or greater cards without {names} in their card name',
    ({ n, names }) =>
      (until) =>
        rule('me', { rideOnly: [{ has: names, from: n }] }, until),
  ),
  say(
    'you cannot ride grade {n} or greater cards without {icon}',
    ({ n, icon }) =>
      (until) =>
        rule('me', { rideOnly: [{ tag: icon, from: n }] }, until),
  ),
  say(
    "your cards' white wings and black wings are both active",
    () => (until) => rule('me', { bothWings: true }, until),
  ),
  say(
    'when your {unit} is retired from (rc) or (gc), you may put that card into soul instead of drop',
    ({ unit }, text) => {
      const name = text.grant(
        auto(
          when.event('retired', 'VC', (e, c) => e.side === c.me && c.is(e.uid, unit.which(c, new Scene()))),
          { may: true },
          (c) => c.toSoul(c.event?.uid ?? []),
        ),
      );
      return (until) => simply((c) => c.gain(name, until));
    },
  ),
  say(
    'this unit gets {quoted} twice',
    ({ quoted }) =>
      (until) =>
        simply((c) => {
          c.grant(c.self, quoted, until);
          c.grant(c.self, quoted, until);
        }),
  ),
  say(
    '<the unit you rode is also regarded as the same card name as the card rode upon|this unit is also regarded as having the same card name as the card this unit rode upon>',
    (_, text) => {
      const name = text.grant(
        cont('VC', (c) => {
          const under = c.arrival(c.self)?.previous;
          if (under !== undefined) c.alsoNamed(c.self, c.def(under).name);
        }),
      );
      return (until) => simply((c) => c.grant(c.vg, name, until));
    },
  ),
  say('you can have astral plane gauges', () => () => simply(() => {})),
  say(
    '{them} cannot be moved to other (rc)',
    ({ them }) =>
      (until) =>
        done(them, fate('arrange', 'harm'), (c, uids) => c.flag(uids, 'cannotMove', until)),
  ),
  say(
    'the next time you would alchemagic an order and play it, reduce that cost by [{resource}-blast {digits}]',
    ({ resource, digits }) =>
      (until) =>
        simply((c) => c.discount({}, { [resource]: digits, fused: true, once: true }, until)),
  ),
  say(
    "the next time you would alchemagic an order and play it, you may choose not to pay all of that cost's [soul-blast]",
    () => (until) => simply((c) => c.discount({}, { soul: 99, fused: true }, until)),
  ),
  say(
    "decrease {whose} [power] by that unit's original [power]",
    ({ whose }) =>
      (until) =>
        simply((c, s) => {
          for (const uid of whose.of(c, s)) c.give(uid, { power: -c.originalPower(uid) }, until);
        }),
  ),
  say(
    'you become {name}',
    ({ name }) =>
      (until) =>
        simply((c) => c.enterState(name, until)),
  ),
  say(
    '<you |>cannot call unit cards with {names} in their card name',
    ({ names }) =>
      (until) =>
        rule('me', { neverCalled: [{ unit: true, has: names }] }, until),
  ),
  say('you cannot call cards from drop', () => (until) => forbidding({ noCallFromDrop: [{}] }, until)),
  say(
    'you cannot call {name} from drop to (rc)',
    ({ name }) =>
      (until) =>
        forbidding({ noCallFromDrop: [{ name }] }, until),
  ),
  say(
    "bind cards cannot be chosen by your opponent's card effects",
    () => (until) => rule('me', { bindResists: true }, until),
  ),
  say(
    'when you would perform one for the ability of {name}, perform two instead of one',
    ({ name }) =>
      () =>
        simply((c) => c.count(`own performs one more: ${name}`)),
  ),
  say(
    "when you would choose your opponent's rear-guard by the [auto] ability of your {name}, choose two rear-guards instead of one",
    ({ name }) =>
      () =>
        simply((c) => c.count(`own chooses two: ${name}`)),
  ),
  say(
    'reduce the cost of {whose} <original |>[auto] <ability|abilities> by [{resource}-blast {digits}]',
    ({ whose, resource, digits }) => reducingCost(whose, resource, digits),
  ),
  say(
    'reduce the cost of the original [auto] <ability|abilities> of that unit by [{resource}-blast {digits}]',
    ({ resource, digits }) => reducingCost(spoken(), resource, digits),
  ),
  say(
    'increase or decrease {whose} {stat} to {digits}',
    ({ whose, stat, digits }) =>
      (until) =>
        bringing(whose, stat, () => digits, until),
  ),
  say(
    'increase or decrease {whose} {stat} and {stat2} to {digits}',
    ({ whose, stat, stat2, digits }) =>
      (until) =>
        all([stat, stat2].map((each) => bringing(whose, each, () => digits, until))),
  ),
  say(
    'increase or decrease the {stat} of {them} to match the {stat2} of the attacking unit',
    ({ stat, them, stat2 }) =>
      (until) =>
        bringing(them, stat, (c) => attacking(c).map((uid) => statOf(c, uid, stat2))[0] ?? null, until),
  ),
  // What the other unit has at that time
  say("increase or decrease {whose} [power] to match {that}<'s|>", ({ whose, that }) => (until) => ({
    ...done(whose, fate('help', 'harm'), (c, uids, s) => {
      const [other] = that(c, s);
      if (other !== undefined) c.setPower(uids, c.power(other), until);
    }),
    idle: (c, s, after) => !that(c, s).length || idleFor(whose).idle(c, s, after),
  })),
  say("you cannot heal with your vanguard's ability", () => (until) => ({
    ...rule('me', { noVanguardHeal: true }, until),
    idle: (c) => c.g.rules(c.me).noVanguardHeal,
  })),
  say(
    'increase or decrease {whose} [power] to {digits} greater than {whose2} [power]',
    ({ whose, digits, whose2 }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids, s) => {
          for (const uid of whose2.of(c, s)) c.setPower(uids, c.power(uid) + digits, until);
        }),
  ),
  say(
    'you cannot <activate persona ride with other card effects|persona ride>',
    () => (until) => rule('me', { noPersonaRide: true }, until),
  ),
  say('you cannot ride', () => (until) => rule('me', { rideOnly: [{ has: [] }] }, until)),
  say(
    'you cannot activate the [act] abilities of {name}',
    ({ name }) =>
      (until) =>
        rule('me', { noAct: [{ name }] }, until),
  ),
  say(
    'you also perform drive checks for the battles your rear-guards attack',
    () => (until) => rule('me', { rearsDrive: true }, until),
  ),
]);

define('step', [
  say('discard all {card} from among them', ({ card }) =>
    simply((c, s) => {
      const cards = s.left.filter((uid) => c.is(uid, card(c, s)));
      s.take(cards);
      c.toDrop(cards);
    }),
  ),
  say("swap <that unit's|its> position with this unit", () => swapping(spoken())),
  say("swap this unit's position with {them}", ({ them }) => swapping(them)),
  say('swap the position of {them} with this unit', ({ them }) => swapping(them)),
  say('change the unit being attacked to {them}', ({ them }) =>
    done(them, fate('lose', 'harm', 'Attack'), (c, uids) => c.redirect(uids)),
  ),
  say('that attacking unit also battles {them} for that battle', ({ them }) =>
    done(them, fate('lose', 'harm', 'Attack'), (c, uids) => c.redirect(uids, { besides: true })),
  ),
  say('perform "{sentence}" or "{sentence2}"', ({ sentence, sentence2 }, _, said) => {
    const [, one = '', two = ''] = /^perform "(.*)" or "(.*)"$/i.exec(said) ?? [];
    return performing(1, [
      { label: withoutMarks(one), body: sentence },
      { label: withoutMarks(two), body: sentence2 },
    ]);
  }),
  say("put the top {n} cards of the deck face down as this card's gauge", ({ n }) =>
    simply((c) => c.toGauge(c.top(n), 'set', { of: c.self, faceDown: true })),
  ),
  say('your opponent imprisons the top card of their deck<| in your prison>< face up|>', () =>
    simply((c) => {
      const [top] = c.g.s.players[c.opp].deck;
      if (top !== undefined) c.imprison(top);
    }),
  ),
  say('<both |>you and your opponent choose one of your own rear-guards, and retire it', () => ({
    *run(c): Flow {
      const each = c.myTurn ? [c, c.asOpponent()] : [c.asOpponent(), c];
      const picks: number[][] = [];
      for (const q of each) picks.push(yield* q.choose(q.rears(), { intent: 'lose', verb: 'Retire' }));
      each.forEach((q, i) => void q.retire(picks[i]!));
    },
  })),
  say(
    "you and your opponent reveal the top card of your own deck, and call it to an open (rc). your opponent's cards' [auto] abilities do not activate from this call",
    () => ({
      *run(c): Flow {
        const sides = c.myTurn ? (['me', 'opp'] as const) : (['opp', 'me'] as const);
        // Without an open circle a card stays on the deck.
        const callers = sides.flatMap((by) => {
          const side = by === 'me' ? c.me : c.opp;
          const [top] = c.open(undefined, side).length ? c.g.s.players[side].deck : [];
          return top === undefined ? [] : [{ by, top }];
        });
        c.reveal(callers.map(({ top }) => top));
        for (const { by, top } of callers) yield* c.call(top, { by, open: true, quietFor: 'opp' });
      },
    }),
  ),
  // Whoever has revealed the greater grades draws, and both do if neither has.
  say(
    "you and your opponent reveal the top {n} cards of your own decks, and put them on the bottom of the decks in any order. you draw a card if the sum of the grades of your cards revealed by this effect is greater than the sum of the grades of your opponent's cards revealed by this effect, you and your opponent draw one card if the sums are equal, and your opponent draws a card if it is less",
    ({ n }) =>
      simply((c) => {
        const them = c.asOpponent();
        const [mine, theirs] = [c, them].map((q) => {
          const shown = q.reveal(q.top(n));
          q.toBottom(shown);
          return shown.reduce((sum, uid) => sum + q.grade(uid), 0);
        }) as [number, number];
        if (mine >= theirs) c.draw();
        if (theirs >= mine) them.draw();
      }),
  ),
  say('for each {count}, choose a card from hand, and discard it', ({ count }) => ({
    *run(c, s): Flow {
      yield* c.discard(count(c, s));
    },
  })),
  say('you declare either normal unit or trigger unit, and reveal the top card of the deck', () => ({
    *run(c, s): Flow {
      const [pick] = yield* c.option(null, ['Normal unit', 'Trigger unit']);
      s.declared = pick;
      s.it = c.reveal(c.top(1));
      s.seen = s.it;
    },
  })),
  say('return all of the cards chosen from order zone by this ability to the deck and shuffle it', () =>
    simply((c, s) => {
      c.toBottom(s.taken.filter((uid) => c.card(uid).zone === 'order'));
      c.shuffle();
    }),
  ),
  say(
    'your opponent cannot call {card} from hand to (gc) for the battle that rear-guard attacks this turn',
    ({ card }, text) => {
      const ability = text.grant(
        cont('RC', (c) => {
          if (c.battle?.attacker === c.self) c.rule('opp', { noGuard: [card(c, new Scene())] });
        }),
      );
      return done(spoken(), fate('help', 'harm'), (c, uids) => c.grant(uids, ability, 'turn'));
    },
  ),
  say("call {them} to your opponent's open (rc)", ({ them }) => ({
    ...idleFor(them),
    *run(c, s): Flow {
      const uids = them.of(c, s);
      const open = REAR_CIRCLES.filter((x) => c.g.unitAt(c.opp, x) === null && !c.g.isLocked(c.opp, x));
      const circle = uids.length && open.length ? yield* c.chooseCircle('opp', 'Call it where?', open) : null;
      if (circle) yield* c.asOpponent().call(uids, { to: [circle as RearCircle] });
    },
  })),
  say('for every {n} {count}, {steps}', ({ n, count, steps }) => {
    const times = forEvery(n, count);
    return {
      steps,
      idle: (c, s, after) => staysNothing(times, c, s) || comesToNothing(c, s, steps, after),
      *run(c, s, after): Flow {
        for (let i = times(c, s); i > 0; i--) yield* inOrder(c, s, steps, after);
      },
    };
  }),
  say('reveals {them}', ({ them }) =>
    done(them, fate('arrange', 'arrange', 'Reveal'), (c, uids) => void c.reveal(uids)),
  ),
  say(
    'put all of the trigger units [soul-charge] by this effect on the bottom of the deck in any order',
    () =>
      simply((c, s) => {
        const charged = s.cardsOf(c, 'soulCharge');
        c.toBottom(charged.filter((uid) => c.is(uid, { trigger: true }) && c.card(uid).zone === 'soul'));
      }),
  ),
  say('your opponent may draw a card', () => ({
    *run(c): Flow {
      if (yield* c.confirm('Draw a card?', 'opp')) c.asOpponent().draw();
    },
  })),
  say('search the deck for {quantity} {card} in total', ({ quantity, card }) =>
    searchingDeck(quantity, card),
  ),
  say(
    'choose {quantity} {card} and {quantity2} {card2}<| each> from {place}',
    ({ quantity, card, quantity2, card2, place }) =>
      choosingBoth([quantity, card, place], [quantity2, card2, place]),
  ),
  say(
    'choose {quantity} {card} from {place} and {quantity2} {card2} from {place2}',
    ({ quantity, card, place, quantity2, card2, place2 }) =>
      choosingBoth([quantity, card, place], [quantity2, card2, place2]),
  ),
  say('this unit <also |>battles {them} for that battle', ({ them }) =>
    done(them, fate('lose', 'harm', 'Attack'), (c, uids) => c.redirect(uids, { besides: true })),
  ),
  say(
    'choose up to one of your <unit|units> each with {name} in its card name, {name2} in its card name, and {name3} in its card name',
    ({ name, name2, name3 }) =>
      choosingBoth(
        ...[name, name2, name3].map((has): [Quantity, Which, Place] => [
          { n: 1, upTo: true },
          () => ({ has }),
          FIELD,
        ]),
      ),
  ),
  say("choose one of your opponent's <(rc)|circles>", () => ({
    *run(c, s): Flow {
      const taken = REAR_CIRCLES.filter((circle) => c.g.unitAt(c.opp, circle) !== null);
      const circle = yield* c.chooseCircle('opp', "Choose one of your opponent's circles", taken);
      const unit = circle && c.g.unitAt(c.opp, circle);
      s.chosen = unit ? [unit] : [];
      s.it = s.chosen;
    },
  })),
  say('[energy-charge {digits}] or choose a card from drop, and put it into soul', ({ digits }) => ({
    *run(c): Flow {
      const [pick] = yield* c.option(null, [`Energy-Charge ${digits}`, 'Put a card from drop into soul']);
      if (pick === 0) c.energyCharge(digits);
      else c.toSoul(yield* c.choose(c.drop(), { intent: 'gain', verb: 'To soul' }));
    },
  })),
  say('you cannot bind cards with the same card name as this card until end of turn', () =>
    simply((c) => c.rule('me', { noBind: [c.name(c.self)] }, 'turn')),
  ),
  say('perform all of the following according to the number of your {unit}.{levels}', ({ unit, levels }) =>
    performingUpTo(levels, (c, s) => unitsOf(unit.rank, unit.which, 'me')(c, s).length),
  ),
  say(
    'you may discard all of the remaining cards. if you did not discard them, put them on the bottom of the deck in any order',
    () => ({
      *run(c, s): Flow {
        const left = s.seen.filter((uid) => c.card(uid).zone === 'deck');
        if (!left.length) return;
        if (yield* c.confirm('Discard the remaining cards?')) c.toDrop(left);
        else c.toBottom(left);
      },
    }),
  ),
  say('activate all of their original [auto] abilities', () =>
    done(spoken(), fate('help', 'harm', 'Activate'), (c, uids) => c.activateAutos(uids)),
  ),
  say('<this unit loses|loses|you lose> this ability', () => simply((c) => c.lose())),
  say('draw a card for every {n} {count}', ({ n, count }) =>
    timesOver(forEvery(n, count), (c, times) => void c.draw(times)),
  ),
  say('put the rest on the top of the deck or into soul', () => ({
    *run(c, s): Flow {
      const left = s.seen.filter((uid) => c.card(uid).zone === 'deck');
      if (!left.length) return;
      const [pick] = yield* c.option(null, ['Put it on top of the deck', 'Put it into soul']);
      if (pick === 1) c.toSoul(left);
    },
  })),
  say('reduce the next [{resource}-blast] you pay this turn by ({digits})', ({ resource, digits }) =>
    simply((c) => c.discount({}, { [resource]: digits, once: true }, 'turn')),
  ),
  say('choose a rear-guard each from your front row and back row', () => ({
    *run(c, s, after): Flow {
      const both: number[] = [];
      for (const row of ['front', 'back'] as const)
        both.push(...(yield* c.choose(c.rears({ row }), askedFor(c, s, c.rears({ row }), after))));
      took(c, s, both);
    },
  })),
  say('choose one each of your {unit} with {names} in their card name', ({ unit, names }) => {
    const named = (c: Ctx, s: Scene, name: string): number[] =>
      unitsOf(unit.rank, unit.which, 'me')(c, s).filter((uid) => c.is(uid, { has: name }));
    return {
      idle(c, s, after) {
        s.it = names.flatMap((name) => named(c, s, name));
        return !s.it.length || comesToNothing(c, s.copy(), after);
      },
      *run(c, s, after): Flow {
        const chosen: number[] = [];
        for (const name of names) {
          const from = named(c, s, name).filter((uid) => !chosen.includes(uid));
          chosen.push(...(yield* c.choose(from, askedFor(c, s, from, after))));
        }
        took(c, s, chosen);
      },
    };
  }),
  say('you cannot play orders this turn', () => rule('me', { noOrders: true }, 'turn')),
  say(
    '{them} <gets|get> {stat} +{digits}/{stat2} +{digits2} instead of {stat3} +{digits3}',
    ({ them, stat, digits, stat2, digits2, stat3, digits3 }) =>
      stat === stat3
        ? all([
            giving(them, [{ stats: () => ({}), instead: { stat, from: digits3, to: digits } }], 'battle'),
            simply((c, s) => c.give(them.of(c, s), { [stat2]: digits2 }, s.until)),
          ])
        : undefined,
  ),
  say(
    'choose up to one {card} from among them, call it to (rc), or choose up to one {card2} from among them, reveal it and put it into hand',
    ({ card, card2 }) => callingOrTaking(card, card2),
  ),
  say(
    'choose up to one {card} from among them and call it to (rc), or choose up to one {card2} from among them and reveal it and put it into hand',
    ({ card, card2 }) => callingOrTaking(card, card2),
  ),
  say('put that revealed card into soul or on the top of the deck', () => ({
    *run(c, s): Flow {
      const cards = s.seen.filter((uid) => c.card(uid).zone === 'deck');
      if (!cards.length) return;
      const [pick] = yield* c.option(null, ['Put it into soul', 'Put it on top of the deck']);
      if (pick === 0) c.toSoul(cards);
    },
  })),
  say("put {them} on the bottom of each player's decks", ({ them }) =>
    done(them, fate('lose', 'harm', 'To the bottom'), (c, uids) => c.toBottom(uids)),
  ),
  say("put {them} face down as this card's {gaugename} gauge", ({ them, gaugename }) =>
    done(them, fate('gain', 'harm', 'Choose'), (c, uids) =>
      c.toGauge(uids, gaugename, { of: c.self, faceDown: true }),
    ),
  ),
  say('you may "{sentence}"', ({ sentence }, _, said) => ({
    *run(c, s): Flow {
      const words = said.replace(/^you may "|"$/gi, '').replace(/[[\]]/g, '');
      if (!(yield* c.confirm(`${words}?`))) return;
      s.accepted = true;
      yield* perform(c, s, sentence);
    },
  })),
  say('put it on the <top|bottom> of the deck or discard it', (_, __, said) =>
    oneOf(
      [
        /top/i.test(said) ? 'On top of the deck' : 'On the bottom of the deck',
        (c, s) => (/top/i.test(said) ? c.toTop(s.it) : c.toBottom(s.it)),
      ],
      ['Discard it', (c, s) => c.toDrop(s.it)],
    ),
  ),
  say('your opponent draws {n} <card|cards>', ({ n }) => simply((c) => void c.asOpponent().draw(n))),
  say('put the top card of the deck face down into damage zone', () =>
    simply((c) => c.g.move(c.top(1), 'damage', { by: c.cause, up: false })),
  ),
  say('you can play an additional order this turn', () => rule('me', { moreOrders: 1 }, 'turn')),
  say(
    'your opponent puts all of their {unit} on the bottom of <the|their> deck<| in any order>',
    ({ unit }) =>
      done({ whose: 'opp', of: unitsOf(unit.rank, unit.which, 'opp') }, fate('harm', 'harm'), (c, uids) =>
        c.asOpponent().toBottom(uids),
      ),
  ),
  say('you may discard {n} cards from the top of the deck', ({ n }) =>
    simply(function* (c) {
      if (yield* c.confirm(`Discard the top ${n} cards of your deck?`)) c.mill(n);
    }),
  ),
  say(
    "until end of that battle, this unit's attack will hit regardless of [power] if the sum of your opponent's guardians' [shield] is not 15000 or greater",
    () => simply((c) => c.flag(c.self, 'hitsBelow15000', 'battle')),
  ),
  // A card in the drop zone
  say(
    'it gets "[cont]:this card can be played from drop, and when it <would be played and put into drop|is played and put into drop|would be put into drop after play>, put it on the bottom of the deck instead." until end of turn',
    () =>
      done(spoken(), fate('gain', 'harm'), (c, uids) =>
        c.g.modify({ on: uids, flags: ['playableFromPile', 'bottomAfterPlay'] }, 'turn', c.me),
      ),
  ),
  say(
    'it gets "[cont]:this card can be played from soul, and when it would be played and put into drop, bind it instead." until end of turn',
    () =>
      done(spoken(), fate('gain', 'harm'), (c, uids) =>
        c.g.modify({ on: uids, flags: ['playableFromPile', 'boundAfterPlay'] }, 'turn', c.me),
      ),
  ),
  say('your opponent puts that card into hand', () =>
    done(spoken('opp'), fate('gain', 'harm'), (c, uids) => c.toHand(uids)),
  ),
]);

define('test', [
  say('you revealed the card type you declared', () =>
    justNow((c, s) => s.it.some((uid) => c.is(uid, { unit: true, trigger: s.declared === 1 }))),
  ),
]);

define('some', [
  say("{quantity} of your opponent's {card} imprisoned in your prison", ({ quantity, card }) => ({
    quantity,
    whose: 'opp' as const,
    of: (c, s) => c.prisoners(card(c, s)),
  })),
  say(
    '{quantity} {card} from {place} or a face up {card2} from damage zone',
    ({ quantity, card, place, card2 }) => ({
      quantity,
      whose: 'me' as const,
      of: (c, s) => [...place.cards(c, s, card(c, s)), ...c.damage(both(card2, () => ({ up: true }))(c, s))],
    }),
  ),
  say("a card from this card's gauge", () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (c) => c.gaugesOf(c.self),
  })),
  say('{quantity} of your {unit} or one of your vanguards', ({ quantity, unit }) => ({
    quantity,
    whose: 'me' as const,
    of: (c, s) => [...unitsOf(unit.rank, unit.which, 'me')(c, s), c.vg],
  })),
  say('up to one of your {unit} or up to one {card} from {place}', ({ unit, card, place }) => ({
    quantity: { n: 1, upTo: true },
    whose: 'me' as const,
    of: (c, s) => [...unitsOf(unit.rank, unit.which, 'me')(c, s), ...place.cards(c, s, card(c, s))],
  })),
  say('<up to |>the same number of {card} as {number} from among them', ({ card, number }, _, said) => ({
    quantity: { n: 1, times: number, ...(/^up to/i.test(said) && { upTo: true }) },
    whose: 'me' as const,
    among: (_, s) => s.left,
    of: (c, s) => s.left.filter((uid) => c.is(uid, card(c, s))),
  })),
  say('{quantity} {card} on <your |>(vc)', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    of: (c, s) => c.units(both(card, () => ({ at: 'V' }))(c, s)),
  })),
  say('that unit or this unit', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (c, s) => [...new Set([...s.it, c.self])].filter((uid) => c.onField(uid)),
  })),
  say('an attacking unit', () => ({
    quantity: { n: 1 },
    whose: 'opp' as const,
    of: attacking,
  })),
  say('an attacking rear-guard', () => ({
    quantity: { n: 1 },
    whose: 'opp' as const,
    of: (c) => (c.battle && c.battle.attacker !== c.g.vanguard(c.battle.side) ? [c.battle.attacker] : []),
  })),
  say('<that retired card|one of those retired cards>', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (c, s) => stillThere(c, s.about, 'retire'),
  })),
  say('one of the units [stand]', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (_, s) => s.about,
  })),
  say('{quantity} of your other {unit} in the same column as that [stand] unit', ({ quantity, unit }) => ({
    quantity,
    whose: 'me' as const,
    of: (c, s) => {
      const stood = s.cardsOf(c, 'stand');
      return unitsOf(
        unit.rank,
        unit.which,
        'me',
      )(c, s).filter((uid) => stood.some((other) => other !== uid && c.sharesColumn(uid, other)));
    },
  })),
]);

define('them', [
  say("your opponent's attacking unit", () => ({
    whose: 'opp' as const,
    of: (c) => (c.battle && c.battle.side === c.opp ? [c.battle.attacker] : []),
  })),
  say("the unit called by this unit's [auto] ability", () => ({
    whose: 'me' as const,
    of: (c) =>
      c.rears({
        where: (uid) => {
          const { by = null } = c.arrival(uid) ?? {};
          return by?.uid === c.self && printedOn(c, by, 'auto');
        },
      }),
  })),
  say('that [stand] unit and all of your vanguards', () => ({
    whose: 'me' as const,
    of: (c, s) => [...new Set([...s.about, ...c.vanguards])],
  })),
  say(
    'all of the <cards on the chosen (rc)|unit cards on the chosen (rc)|rear-guards on that circle>',
    () => ({
      whose: 'opp' as const,
      of: (c, s) => s.chosen.filter((uid) => c.onField(uid)),
    }),
  ),
  say('the card discarded while riding from ride deck this turn from drop', () => ({
    whose: 'me' as const,
    of: (c) =>
      c
        .past('discarded', (e) => e.side === c.me && !!e.forRide)
        .map((e) => e.uid)
        .filter((uid) => c.card(uid).zone === 'drop'),
  })),
  say('your {unit}', ({ unit }) =>
    unit.rank === 'vanguard' ? { whose: 'me' as const, of: allOf(unit) } : undefined,
  ),
]);

define('spot', [
  say('<the |a |>(rc) in the same column as {that}', ({ that }) => (c: Ctx, s) => ({
    to: besides(c, that(c, s)),
  })),
  say('<the |a |>(rc) in the same column as your {unit}', ({ unit }) => (c: Ctx, s) => ({
    to: besides(c, allOf(unit)(c, s)),
  })),
  say('an open (rc) in the same column as your {unit}', ({ unit }) => (c: Ctx, s) => ({
    to: besides(c, allOf(unit)(c, s)),
    open: true,
  })),
  say('<the |a |>back row (rc) in the same column as your {unit}', ({ unit }) => (c: Ctx, s) => ({
    to: besides(c, allOf(unit)(c, s)).filter((circle) => !isFront(circle)),
  })),
]);
