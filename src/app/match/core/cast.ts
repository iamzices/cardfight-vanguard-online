/**
 * Works out who is on stage. Cards that come into view need to know where from, and cards that go out of view
 * have to stay until they have got there, so the cards on screen are more than the cards in a layout.
 */
import type { Spot } from '#engine';
import type { Pose } from './frame.ts';
import type { Layout, Place } from './layout.ts';
import type { Happening } from './pace.ts';

export interface Actor {
  uid: number;
  place: Place;
  /** Where it starts when it first appears; `null` to simply be there. */
  from: Pose | null;
  /** It was face down there. */
  faceDown: boolean;
  /** On its way out. It is removed once it has arrived. */
  leaving: boolean;
  /** Leaves the match for good and so fades away instead of going anywhere. */
  fading: boolean;
}

const near = (a: Pose, b: Pose): boolean => Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3;

export function cast(
  before: readonly Actor[] | null,
  /** The layout those actors were in, which also knows where hidden cards were. */
  previous: Layout | null,
  next: Layout,
  beat: Happening | null,
  /** Where cards were last seen outside the table, such as in a tray. */
  origins: ReadonlyMap<number, Pose>,
): Actor[] {
  const moves = new Map<number, { from: Spot; to: Spot }>();
  if (beat?.t === 'move') for (const { uid, from, to } of beat.cards) moves.set(uid, { from, to });
  const was = new Map(previous?.cards.map((place) => [place.uid, place]));
  const present = new Map(next.cards.map((place) => [place.uid, place]));
  const old = new Map(before?.map((actor) => [actor.uid, actor]));

  const originOf = (place: Place): Pose | null => {
    // A match opens on a table that is simply there; only what is being dealt has a way to go.
    if (!before) return moves.has(place.uid) ? next.at(moves.get(place.uid)!.from) : null;
    const origin = origins.get(place.uid);
    if (origin) return origin;
    const hidden = was.get(place.uid);
    if (hidden) return hidden;
    const move = moves.get(place.uid);
    if (move) return (previous ?? next).at(move.from);
    // Shown from the deck, for instance, without having moved there.
    return place.role === 'feature' ? next.at({ zone: 'deck', side: 0, circle: null }) : null;
  };

  const wasFaceDown = ({ uid }: Place): boolean => {
    if (origins.has(uid)) return false;
    const hidden = was.get(uid);
    const from = moves.get(uid)?.from.zone;
    return hidden ? !hidden.up : from === 'deck' || (!from && before !== null);
  };

  const actors: Actor[] = [];
  for (const place of next.cards) {
    if (place.role === 'hidden') continue;
    const actor = old.get(place.uid);
    // Whoever stays where they are stays the same, which saves drawing them again.
    if (actor && actor.place === place && !actor.leaving) actors.push(actor);
    else if (actor && !actor.fading) actors.push({ ...actor, place, leaving: false });
    else
      actors.push({
        uid: place.uid,
        place,
        from: originOf(place),
        faceDown: wasFaceDown(place),
        leaving: false,
        fading: false,
      });
  }
  for (const actor of old.values()) {
    const place = present.get(actor.uid);
    if (place && place.role !== 'hidden') continue;
    if (actor.leaving) {
      actors.push(actor);
      continue;
    }
    const to = moves.get(actor.uid)?.to;
    const fading = to?.zone === 'removed';
    const pose = place ?? (to ? next.at(to) : null);
    // Covered by other cards where it already lies: nobody will miss it.
    if (!fading && pose && near(pose, actor.place)) continue;
    const goal =
      fading || !pose ? actor.place : { ...actor.place, x: pose.x, y: pose.y, w: pose.w, r: pose.r };
    // Whatever goes into the deck or a hidden hand is turned over on the way.
    const up = place ? place.up : fading ? actor.place.up : false;
    actors.push({ ...actor, place: { ...goal, up, role: 'pile' }, leaving: true, fading: fading || !pose });
  }
  return actors.sort((a, b) => a.uid - b.uid);
}
