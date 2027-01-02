/** The generic questions cards ask. The intent of each says whether being picked is good or bad. */
import {
  type Answer,
  type Decision,
  type DecisionOf,
  isFront,
  type Offer,
  REAR_CIRCLES,
  type Side,
  type TriggerKind,
  type Zone,
} from '#engine';
import type { Game } from '#engine/game.ts';
import { suitedLines } from '#engine/text.ts';
import { type Impression, readingOf } from '../reading.ts';
import { TUNING as T } from '../tuning.ts';
import {
  abilityWorth,
  cheapest,
  handWorth,
  lossOf,
  memoryWorth,
  orderWorth,
  piecesIn,
  priceWorth,
  scoutWorth,
  shieldWorth,
  unitWorth,
} from '../worth.ts';
import { skillWorth } from './battle.ts';
import { Formation } from './formation.ts';

type Legal = (answer: Answer) => boolean;

/** What the ability behind a question does, going by its text. */
const abilityOf = (g: Game, d: Decision): Impression | undefined =>
  d.source?.text ? readingOf(g.db.def(d.source.def)).abilities[d.source.text - 1] : undefined;

/** How much it speaks against using an Attack now that another unit could still use it. */
const SPOKEN_FOR = 0.6;
/** How well an Attack suits the unit that attacks, compared with those that have yet to attack. */
function suits(g: Game, attacker: number, uid: number): number {
  const lines = (unit: number): number => suitedLines(g.def(unit), g.def(uid));
  const waiting = g
    .unitsOf(g.card(attacker).side)
    .filter((u) => !g.card(u).rest && isFront(g.card(u).circle!));
  return lines(attacker) - SPOKEN_FOR * Math.max(0, ...waiting.map(lines));
}
/** How much a unit would gain from being chosen to benefit from an ability. */
function helpFor(g: Game, uid: number, ability: Impression | undefined): number {
  const { battle } = g.s;
  const { side, circle, rest } = g.card(uid);
  const strength = g.power(uid) / 1e6;
  if (battle && g.s.active !== side) return battle.targets.includes(uid) ? (circle === 'V' ? 2 : 1) : 0;
  // A card that is put to use where it is, such as a Product or an Attack: the more it does, the better. To stand up a
  // unit, it takes one that is rested.
  if (circle === null) {
    const isAnyRested = g.unitsOf(side).some((u) => g.card(u).rest);
    const gains = readingOf(g.def(uid)).abilities.map((x) => (x.stands && !isAnyRested ? 0 : x.gain));
    return 0.1 + Math.max(0, ...gains) + (battle ? suits(g, battle.attacker, uid) : 0);
  }
  // Standing up is only worth something to a unit that has attacked, and an attack from the back row only
  // to a unit that is waiting there.
  if (ability?.stands && ability.stands !== 'self') {
    // Some go on to have a card from hand grow from the unit.
    const grows = ability.effects.call && piecesIn(g, side).some((p) => g.growsFrom(p, uid));
    return (rest ? (isFront(circle) ? 2 : 1) : 0) + (grows ? 0.5 : 0) + strength;
  }
  if (ability?.backAttack) return (!rest && !isFront(circle) ? 2 : 0) + strength;
  // Once it has hit or missed, more power does nothing for the attack.
  if (battle?.attacker === uid && battle.step !== 'damage' && battle.step !== 'close') return 1.5;
  return (!rest && isFront(circle) ? 1 : 0) + (circle === 'V' ? 0.3 : 0) + strength;
}

const TRIGGER_WORTH: Record<TriggerKind, number> = {
  over: 0.05,
  critical: 0.04,
  front: 0.03,
  heal: 0.02,
  draw: 0.01,
};

/** How welcome a card is on top of the deck, where the next check or draw will find it. */
const topWorth = (g: Game, uid: number): number => {
  const { trigger } = g.def(uid);
  return trigger ? TRIGGER_WORTH[trigger] : -0.01;
};

/** What picking a card means when nothing happens to it except that it ends up somewhere else. */
function placementWorth(g: Game, d: DecisionOf<'cards'>, uid: number): number {
  const { zone, circle, rest } = g.card(uid);
  // The other cards stay on top, or this one does, depending on the question.
  if (d.verb === 'To the top') return topWorth(g, uid);
  if (zone === 'deck') return -topWorth(g, uid);
  // What the vanguard takes from its ride deck comes in the order in which it would be ridden.
  if (zone === 'ride') return 1 / (1 + g.def(uid).grade);
  // Trading places helps a unit that is still waiting to attack, at the expense of one that has.
  if (zone === 'circle' && circle) return rest === isFront(circle) ? 1 + g.power(uid) / 1e6 : 0.01;
  // Showing a card from hand costs nothing. Elsewhere, what is still asked for had better stay.
  return zone === 'hand' ? 0.01 : 1 - lossOf(g, uid);
}

/** Cards to pick from, best pick first, with how good a pick each of them is. */
export function rank(g: Game, d: DecisionOf<'cards'>): { uid: number; score: number }[] {
  const { side, intent, suggest } = d;
  // An ability that suggests what to gain knows what suits the deck for longer than anybody looks ahead.
  if (intent === 'gain' && suggest.length) return suggest.map((uid) => ({ uid, score: 1 }));
  const formation = intent === 'call' ? new Formation(g, side) : null;
  const ability = abilityOf(g, d);
  const by = d.source && { ...d.source, key: '', side };
  const score = (u: number): number => {
    const card = g.card(u);
    switch (intent) {
      case 'lose':
        // Cards of the ride deck go back there instead of under the deck, and nobody draws them.
        return -lossOf(g, u) - (d.verb === 'To the bottom' && card.home ? T.asked : 0);
      case 'harm':
        return card.side === side ? -lossOf(g, u) : card.zone === 'circle' ? unitWorth(g, u) : 0.1;
      case 'help':
        // Those that guard together do best to guard the same unit.
        return card.side === side ? helpFor(g, u, ability) + (d.suggest.includes(u) ? 0.5 : 0) : -1;
      case 'gain':
        // Damage that has been spent cannot pay for anything else.
        if (d.verb === 'Heal') return (card.up ? 1 : 2) - lossOf(g, u);
        if (d.verb === 'Play') return orderWorth(g, side, u);
        if (d.verb === 'Scout') return scoutWorth(g, side, u);
        if (d.verb === 'To memory') return memoryWorth(g, side, u);
        // A drive check gives what its trigger does before the card comes to hand.
        return handWorth(g, side, u) + (d.verb === 'Check' ? 10 * topWorth(g, u) : 0);
      case 'call':
        if (d.verb === 'Guard') return shieldWorth(g, side, u) / 1e4 - lossOf(g, u) / 10;
        // An order may be chosen as well, but it only ends up in the drop zone. So do some units.
        if (g.def(u).kind !== 'unit' || g.calledInto(u, by)) return -5;
        // A card from hand costs nothing if the ability draws another one for it.
        return formation!.best(u, REAR_CIRCLES, card.zone === 'hand' && !ability?.effects.draw).value;
      case 'arrange':
        return placementWorth(g, d, u);
    }
  };
  return d.from.map((uid) => ({ uid, score: score(uid) })).sort((a, b) => b.score - a.score);
}

/** The best of these cards that can be picked together: each one unless it is ruled out by one before it. */
export function bestTogether<X extends { uid: number }>(
  { apart = [] }: DecisionOf<'cards'>,
  ranked: X[],
): X[] {
  const out = new Set<number>();
  return ranked.filter(({ uid }) => {
    if (out.has(uid)) return false;
    for (const [a, b] of apart)
      if (a === uid) out.add(b);
      else if (b === uid) out.add(a);
    return true;
  });
}

/** The first selection that fits an unusual condition, trying small ones and favourites first. */
export function someLegal(
  from: number[],
  min: number,
  max: number,
  fits: (picked: number[]) => boolean,
): number[] {
  let tries = 2000;
  const extend = (picked: number[], next: number, size: number): number[] | null => {
    if (picked.length === size) return tries-- > 0 && fits(picked) ? picked : null;
    for (let i = next; i <= from.length - (size - picked.length) && tries > 0; i++) {
      const found = extend([...picked, from[i]!], i + 1, size);
      if (found) return found;
    }
    return null;
  };
  for (let size = min; size <= Math.min(max, from.length); size++) {
    const found = extend([], 0, size);
    if (found) return found;
  }
  return from.slice(0, min);
}

/** The unit that has attacked and the strongest one behind the lines that has not. */
function tradingPlaces(g: Game, d: DecisionOf<'cards'>): number[] | null {
  if (d.intent !== 'arrange' || d.max !== 2) return null;
  const units = d.from.filter((u) => g.card(u).circle).sort((a, b) => g.power(b) - g.power(a));
  const tired = units.find((u) => g.card(u).rest && isFront(g.card(u).circle!));
  const fresh = units.find((u) => !g.card(u).rest && !isFront(g.card(u).circle!));
  return tired !== undefined && fresh !== undefined ? [tired, fresh] : null;
}

/** Triggers first, as the next card on top is the next one to be checked. */
export const arrange = (g: Game, d: DecisionOf<'arrange'>): Answer => ({
  kind: 'arrange',
  cards: d.cards.toSorted((a, b) => topWorth(g, b) - topWorth(g, a)),
});

/** How many cards to give up when there is something to gain for each. */
const FEW = 3;

/** How many cards to pick where that is left open. */
function wantedOf(g: Game, d: DecisionOf<'cards'>, best: { score: number }[]): number {
  const { intent, verb } = d;
  if (intent === 'lose' && d.each) return FEW;
  const welcome = best.filter(({ score }) => score > 0).length;
  if (welcome || !best.length) return welcome;
  // What nobody would give up for nothing may still be the price of what the ability does afterwards.
  const isGivenUp =
    intent === 'lose' || (intent === 'arrange' && verb !== 'To the top' && verb !== 'To the bottom');
  return Number(isGivenUp && best[0]!.score + (abilityOf(g, d)?.gain ?? 0) > 0);
}

export function cards(g: Game, d: DecisionOf<'cards'>, legal: Legal): Answer {
  const { min, max } = d;
  const trade = tradingPlaces(g, d);
  if (trade && legal({ kind: 'cards', cards: trade })) return { kind: 'cards', cards: trade };
  const fits = (picked: number[]): boolean => legal({ kind: 'cards', cards: picked });
  const ranked = rank(g, d);
  const best = bestTogether(d, ranked);
  const most = Math.max(min, Math.min(max, wantedOf(g, d, best)));
  const ids = (cards: { uid: number }[]): number[] => cards.map((x) => x.uid);
  const favourites = ids(best.slice(0, most));
  return { kind: 'cards', cards: fits(favourites) ? favourites : someLegal(ids(ranked), min, max, fits) };
}

export function circle(g: Game, d: DecisionOf<'circle'>): Answer {
  if (d.card !== null && d.of === d.side)
    return { kind: 'circle', circle: new Formation(g, d.side).best(d.card, d.circles, false).circle };
  const value = (c: (typeof d.circles)[number]): number => {
    const unit = g.unitAt(d.of, c);
    return (isFront(c) ? 0.1 : 0) + (unit === null ? 0 : unitWorth(g, unit));
  };
  return { kind: 'circle', circle: d.circles.reduce((a, b) => (value(b) > value(a) ? b : a)) };
}

/** Standing up units that stand already would be a waste, unless they attack at once or the ability does more. */
function wakesSomebody(g: Game, source: number, { stands, effects, costs }: Impression): boolean {
  const { zone, circle, side, rest } = g.card(source);
  if (zone !== 'circle' || !stands || stands === 'other' || effects.attack) return true;
  // If the unit stands by now and there is a second cost, that one is for something else.
  if (stands === 'self') return rest || costs > 1;
  if (Object.keys(effects).length > 1) return true;
  const rears = g.rearsOf(side).filter((u) => g.card(u).rest);
  return stands === 'rear' ? rears.length > 0 : rears.some((u) => g.card(u).circle![1] === circle![1]);
}

/** What the cheapest way of saying yes gives up. */
const costOf = (g: Game, { side, prices = [] }: DecisionOf<'option'>): number =>
  priceWorth(g, side, cheapest(g, side, prices));
/**
 * Which of these places to search. A card from anywhere but the hand is one more. Only the deck is offered even if nothing
 * can be found there, and where several cards may come from there and from elsewhere, it only adds to the choice.
 */
function bestPlace(g: Game, side: Side, places: (readonly Zone[])[], seeks: string[] = []): number {
  const everywhere = places.findIndex((zones) => zones.length > 1 && zones.includes('deck'));
  if (everywhere >= 0) return everywhere;
  const isInDeck = g.s.players[side].deck.some((u) => {
    const name = g.def(u).name.toLowerCase();
    return seeks.some((part) => name.includes(part));
  });
  const elsewhere = places.findIndex(
    (zones) => !zones.includes('hand') && (isInDeck || !zones.includes('deck')),
  );
  return Math.max(0, elsewhere);
}

/** How often the texts of a player's units speak of a card, as of the Arcana markers that they count. */
const mentions = (g: Game, side: Side, name: string): number =>
  g.unitsOf(side).reduce((n, u) => n + g.def(u).text.join('\n').split(name).length - 1, 0);

/** The option that stands for the best thing: a [Skill] to use now, if one is worth it, or a card to put somewhere. */
function bestOffer(g: Game, { side, min }: DecisionOf<'option'>, offers: Offer[]): Answer {
  const worth = offers.map((offer) =>
    offer.key === undefined ? mentions(g, side, g.db.def(offer.def).name) : skillWorth(g, side, offer),
  );
  const most = Math.max(...worth);
  return { kind: 'option', picks: min || most > 0 ? [worth.indexOf(most)] : [] };
}

export function option(g: Game, d: DecisionOf<'option'>): Answer {
  const { prices } = d;
  if (d.offers) return bestOffer(g, d, d.offers);
  if (prices && d.each) return { kind: 'option', picks: [Math.min(FEW, prices.length) - 1] };
  if (prices && !d.confirm) return { kind: 'option', picks: [prices.indexOf(cheapest(g, d.side, prices))] };
  const ability = abilityOf(g, d);
  if (d.searches) return { kind: 'option', picks: [bestPlace(g, d.side, d.searches, ability?.seeks)] };
  if (!d.confirm)
    return { kind: 'option', picks: Array.from({ length: Math.max(d.min, d.max) }, (_, i) => i) };
  if (d.idle) return { kind: 'option', picks: [1] };
  if (d.unit !== undefined) return { kind: 'option', picks: [unitWorth(g, d.unit) > costOf(g, d) ? 0 : 1] };
  const { zone } = g.card(d.source?.uid ?? 0);
  // A perfect guard has been called for nothing else, so no card is too good for it.
  if (zone === 'gc' && g.def(d.source!.uid).sentinel) return { kind: 'option', picks: [0] };
  if (ability && !wakesSomebody(g, d.source!.uid, ability)) return { kind: 'option', picks: [1] };
  const { rested = 0, ...price } = cheapest(g, d.side, prices ?? []);
  const own = { itself: 0, rested: zone === 'circle' ? rested : 0 };
  return { kind: 'option', picks: [abilityWorth(g, d.side, ability, { ...price, ...own }) > 0 ? 0 : 1] };
}
