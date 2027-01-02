/** The main phase: using abilities and building a formation. */
import { type Answer, type DecisionOf, isFront, type RearCircle } from '#engine';
import type { Game } from '#engine/game.ts';
import { ordersLeft } from '#engine/orders.ts';
import { columnOf } from '#engine/types.ts';
import { readingOf } from '../reading.ts';
import { abilityWorth, cheapest, orderWorth, priceWorth, unitWorth } from '../worth.ts';
import { type Calling, Formation } from './formation.ts';

type Main = DecisionOf<'main'>;

/** Bringing back a card the opponent holds prisoner. */
const RELEASE = 0.3;

function actWorth(g: Game, d: Main, act: Main['act'][number]): number {
  const price = cheapest(g, d.side, act.prices);
  const owner = g.card(act.uid);
  if (owner.side !== d.side) return RELEASE - priceWorth(g, d.side, price);
  const { abilities } = readingOf(g.db.def(act.def));
  const ability = act.text === null ? undefined : abilities[act.text - 1];
  // Giving up a unit costs what that unit is worth.
  const self =
    price.itself && owner.zone === 'circle' && owner.circle !== 'V' ? 0.2 * unitWorth(g, act.uid) : 0;
  // Resting a card in the order zone costs nothing, unless it could do more on the opponent's turn.
  const rested = owner.zone === 'circle' ? (price.rested ?? 0) : 0;
  const others = price.rested ? abilities.filter((x) => x.price.rested && x.timing !== 'act') : [];
  const instead = Math.max(0, ...others.map((x) => abilityWorth(g, d.side, x, { ...x.price, rested: 0 })));
  return abilityWorth(g, d.side, ability, { ...price, itself: 0, rested }) - self - instead;
}

/** Where to put the stack: on a circle its material leaves free, in the front row if possible. */
export const dressCircle = (g: Game, onto: number[]): RearCircle => {
  const circles = onto.map((u) => g.card(u).circle as RearCircle);
  return circles.find(isFront) ?? circles[0]!;
};

/** Stacking a piece on units, for the piece that promises most and the pile that costs least. */
function dressing(g: Game, d: Main): Answer | null {
  const options = d.dress.flatMap(({ uid, onto }) => {
    const promise = readingOf(g.def(uid)).abilities.reduce((sum, x) => sum + x.gain, g.def(uid).grade / 10);
    return onto.map((o) => ({ uid, onto: o, value: promise - o.reduce((n, u) => n + g.power(u) / 1e5, 0) }));
  });
  if (!options.length) return null;
  const { uid, onto } = options.reduce((a, b) => (b.value > a.value ? b : a));
  return { kind: 'main', do: 'dress', uid, onto, circle: dressCircle(g, onto) };
}

const best = <X extends { value: number }>(options: X[]): X | null =>
  options.length ? options.reduce((a, b) => (b.value > a.value ? b : a)) : null;

/** The best of these abilities, if any of them is worth what it costs. */
function using(g: Game, d: Main, acts: Main['act']): Answer | null {
  const act = best(
    acts.map((x) => ({ uid: x.uid, key: x.key, value: actWorth(g, d, x) })).filter(({ value }) => value > 0),
  );
  return act && { kind: 'main', do: 'act', uid: act.uid, key: act.key };
}

/** Whether an ability rides a unit. */
export const isRiding = (g: Game, { def, text }: Main['act'][number]): boolean =>
  text !== null && readingOf(g.db.def(def)).abilities[text - 1]?.effects.ride !== undefined;

/** `done` holds what not to do (again) this turn, as named by `deedOf`. */
export function main(g: Game, d: Main, done: ReadonlySet<string>, calling?: Calling): Answer {
  const acts = d.act.filter((x) => !x.idle && !done.has(`${x.uid}/${x.key}`));
  // Grade 3 units and much else have to wait for a grade 3 vanguard.
  const rides = g.grade(g.vanguard(d.side)) < 3 ? acts.filter((x) => isRiding(g, x)) : [];
  const ride = using(g, d, rides);
  if (ride) return ride;

  const orders = d.order.filter((uid) => !done.has(`${uid}`) && orderWorth(g, d.side, uid) > 0.05);
  const order = best(
    orders.map((uid) => {
      const last = orders.length < 2 || ordersLeft(g, d.side, uid) < 2;
      return { uid, value: orderWorth(g, d.side, uid, last) };
    }),
  );
  if (order) return { kind: 'main', do: 'order', uid: order.uid };
  const dress = dressing(g, d);
  if (dress) return dress;

  const formation = new Formation(g, d.side, calling);
  const call = formation.plan(d.call);
  if (call) return { kind: 'main', do: 'call', uid: call.uid, circle: call.circle };
  for (const [back, front] of d.move)
    if (columnOf(back) === columnOf(front) && !done.has(`move ${front[1]}`) && formation.move(front) > 0.05)
      return { kind: 'main', do: 'move', from: front, to: back };

  // Other abilities come last, when there are units for them to strengthen.
  return using(g, d, acts) ?? { kind: 'main', do: 'end' };
}
