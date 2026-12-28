/** What only a few cards do, and to whom. */
import { auto, cont, when } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';
import type { Stats } from '#engine/state.ts';
import { columnOf, isFront, REAR_CIRCLES, type RearCircle, type Until } from '#engine/types.ts';
import { allOf, both, unitsOf } from './cards.ts';
import { justNow } from './conditions.ts';
import { giving } from './gifts.ts';
import { define, say } from './phrases.ts';
import { forEvery, type Place, type Quantity, Scene, type Step, type Which } from './slots.ts';
import {
  all,
  askedFor,
  comesToNothing,
  done,
  fate,
  idleFor,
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

/** Next to a unit of yours. */
const besides = (c: Ctx, units: number[]): RearCircle[] =>
  REAR_CIRCLES.filter((circle) =>
    units.some((uid) => columnOf(c.card(uid).circle ?? 'V') === columnOf(circle)),
  );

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
        rule('me', { triggerBonus: digits }, until),
  ),
  say(
    '{them} gets all of the original abilities of that card',
    ({ them }) =>
      (until) =>
        simply((c, s) => {
          const [card] = s.chosen;
          if (card === undefined) return;
          const { id } = c.def(card);
          for (const { key, kind } of c.g.db.script(id).abilities)
            if (kind !== 'note') c.grant(them.of(c, s).length ? c.self : [], { def: id, key }, until);
        }),
  ),
  say(
    "reduce the next [{resource}-blast] cost you pay for that <unit's|card's> <ability|abilities|[auto] abilities> by ({digits})",
    ({ resource, digits }, _, said) =>
      (until) =>
        done(spoken(), fate('help', 'harm'), (c, uids) => {
          const only = /\[auto\]/i.test(said) && { kind: 'auto' as const };
          c.discount(uids, { [resource]: digits, once: true, ...only }, until);
        }),
  ),
  say(
    'for the battle your vanguard attacked, your vanguard also battles that unit',
    () => (until) =>
      done(spoken('opp'), fate('help', 'harm'), (c, uids) => c.rule('me', { alsoBattles: [...uids] }, until)),
  ),
  say(
    'all of the cards on the chosen (rc) lose all of their abilities, and cannot get them',
    () => (until) => simply((c, s) => c.flag(s.chosen, ['noAct', 'noAuto', 'noCont'], until)),
  ),
  say(
    'you perform drive checks for the battles that unit attacks',
    () => (until) => done(spoken(), fate('help', 'harm'), (c, uids) => c.flag(uids, 'drives', until)),
  ),
  say(
    "your opponent cannot activate their card's [auto] abilities",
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
          for (const uid of whose.of(c, s)) c.give(uid, { power: -(c.def(uid).power ?? 0) }, until);
        }),
  ),
  say('you cannot call cards from drop', () => () => simply((c) => c.count('noCallsFromDrop'))),
  say(
    'when you would perform one for the ability of {name}, perform two instead of one',
    ({ name }) =>
      () =>
        simply((c) => c.count(`own performs one more: ${name}`)),
  ),
  ...[
    "reduce the cost of that unit's original [auto] <ability|abilities> by [{resource}-blast {digits}]",
    'reduce the cost of the original [auto] <ability|abilities> of that unit by [{resource}-blast {digits}]',
  ].map((words) =>
    say(
      words as '{resource}{digits}',
      ({ resource, digits }) =>
        (until: Until) =>
          done(spoken(), fate('help', 'harm'), (c, uids) =>
            c.discount(uids, { [resource]: digits, kind: 'auto' }, until),
          ),
    ),
  ),
  say(
    'increase or decrease {whose} {stat} to {digits}',
    ({ whose, stat, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => {
          for (const uid of uids) c.give(uid, { [stat]: digits - statOf(c, uid, stat) }, until);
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
        rule('me', { noAct: [name] }, until),
  ),
  say(
    'you also perform drive checks for the battles your rear-guards attack',
    () => (until) => rule('me', { rearsDrive: true }, until),
  ),
]);

define('step', [
  say('put all cards from bind into drop', () =>
    simply((c, s) => {
      const cards = c.bind();
      c.toDrop(cards);
      s.it = cards;
    }),
  ),
  say('discard all {card} from among them', ({ card }) =>
    simply((c, s) => {
      const cards = s.left.filter((uid) => c.is(uid, card(c, s)));
      s.take(cards);
      c.toDrop(cards);
    }),
  ),
  say("swap that unit's position with this unit", () =>
    done(spoken(), fate('arrange', 'harm', 'Swap'), (c, uids) => {
      for (const uid of uids) c.swap(uid, c.self);
    }),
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
  say("choose one of your opponent's (rc)", () => ({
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
  say('this unit loses this ability', () => simply((c) => c.lose())),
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
    of: (c) => (c.battle ? [c.battle.attacker] : []),
  })),
  say('that retired card', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (_, s) => s.about,
  })),
  say('one of those retired cards', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (_, s) => s.about,
  })),
  say('one of the units [stand]', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (_, s) => s.about,
  })),
]);

define('them', [
  say("your opponent's attacking unit", () => ({
    whose: 'opp' as const,
    of: (c) => (c.battle && c.battle.side === c.opp ? [c.battle.attacker] : []),
  })),
  say('that [stand] unit and all of your vanguards', () => ({
    whose: 'me' as const,
    of: (c, s) => [...new Set([...s.about, ...c.vanguards])],
  })),
  say('all of the <cards|unit cards> on the chosen (rc)', () => ({
    whose: 'opp' as const,
    of: (c, s) => s.chosen.filter((uid) => c.onField(uid)),
  })),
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
  say('<the |a |>(rc) in the same column as your {unit}', ({ unit }) => (c: Ctx) => ({
    to: besides(c, c.rears(unit.which(c, new Scene()))),
  })),
  say('<the |a |>back row (rc) in the same column as your {unit}', ({ unit }) => (c: Ctx) => ({
    to: besides(c, c.rears(unit.which(c, new Scene()))).filter((circle) => !isFront(circle)),
  })),
]);
