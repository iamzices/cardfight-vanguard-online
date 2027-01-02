/**
 * How each happening is staged: what is shown large in the middle meanwhile, and how long before the next one
 * begins. Cards keep gliding while the next moment starts, so these times are shorter than the motion they
 * belong to. All of them are milliseconds at normal speed.
 */
import { findCard } from '#cards/pool.ts';
import type { Beat, Circle, PlayerView, Side } from '#engine';
import type { Step } from '#match/protocol.ts';
import { abilityText } from './board.ts';
import { CUES } from './cues.ts';

/** What can be shown: whatever happens in a match, and one ceremony that the rules know nothing about. */
export type Happening = Beat | { t: 'standUp' };

export interface Moment {
  view: PlayerView;
  beat: Happening;
  hold: number;
  /** Cards shown large in the middle. */
  feature: { uid: number; def: string }[];
  /** They are shown on this player's half rather than in the middle. */
  featureSide: Side | null;
  /** One of them is still face down. */
  concealed: number | null;
  /** A card that is about to be called waits above its circle while the unit there makes room. */
  above: { uid: number; side: Side; circle: Circle } | null;
  /** Units it is about. They stand in front of the light that falls on them. */
  forward: number[];
  /** How much there is to it, from an ordinary one (1) to one that may decide the match (3). */
  weight: 1 | 2 | 3;
  /** Not even somebody in a hurry gets past it any sooner, so that nobody misses what has happened. */
  least?: number;
  /** What it takes to read about it comes on top. That is the same at every speed. */
  reading?: number;
}

type MoveBeat = Extract<Beat, { t: 'move' }>;
export type AbilityBeat = Extract<Beat, { t: 'ability' }>;

const MOVES: Partial<Record<NonNullable<MoveBeat['why']>, number>> = {
  normal: 300,
  effect: 340,
  token: 280,
  dress: 620,
  rideOver: 180,
  guard: CUES.guarded,
  intercept: CUES.guarded,
  damage: 320,
  heal: 480,
  retire: 320,
  discard: 300,
  shift: 260,
};

function moveTime(beat: MoveBeat): number {
  const n = beat.cards.length;
  if (beat.why === 'retire' && beat.cards.some(({ from }) => from.zone === 'circle')) return CUES.burnt + 60;
  if (beat.why === 'draw') return 220 + 80 * Math.min(6, n - 1);
  const base = beat.why ? (MOVES[beat.why] ?? 260) : 260;
  return base + 40 * Math.min(6, n - 1);
}

/** Milliseconds to get the gist of an ability. It can still be read while all it does is being shown. */
function readingTime(beat: AbilityBeat): number {
  const words = abilityText(beat)?.split(/\s+/).length ?? 0;
  return Math.min(3600, 400 + 50 * words);
}
/** Gives energy at the start of every turn. The number that goes up says it all. */
const isRoutine = ({ def }: AbilityBeat): boolean => findCard(def)?.name === 'Energy Generator';

const PHASE_TIMES: Record<string, number> = {
  stand: 60,
  draw: 40,
  ride: 80,
  main: 160,
  battle: 320,
  end: 140,
};

/** The card that takes the place of the unit that is being retired, if that is what happens next. */
function successor(retired: MoveBeat, next: Beat | undefined): Moment['above'] {
  if (retired.why !== 'retire' || next?.t !== 'move' || next.cards.length > 1) return null;
  const [{ from }] = retired.cards as [MoveBeat['cards'][0]];
  const [{ uid, to }] = next.cards as [MoveBeat['cards'][0]];
  const isSame = to.zone === 'circle' && to.side === from.side && to.circle === from.circle;
  return isSame && to.circle ? { uid, side: to.side, circle: to.circle } : null;
}

/** Milliseconds a new vanguard is held up, and what is left once it has landed, by how great its ride is. */
const RIDES: Record<Moment['weight'], [raise: number, land: number]> = {
  1: [560, 400],
  2: [780, 480],
  3: [1250, 820],
};
const weightOf = (grade: number): Moment['weight'] => (grade >= 3 ? 3 : grade === 2 ? 2 : 1);

/** The next damage would be the last, or one more trigger turns an attack that falls short. */
function isDecisive({ sides, battle }: PlayerView, side: Side, drive: boolean): boolean {
  if (!drive) return sides[side].damage.length + 1 >= sides[side].loseAt;
  return (
    battle?.targets.some(
      ({ defence }) => battle.attack < defence && battle.attack + sides[battle.side].triggerPower >= defence,
    ) ?? false
  );
}
/**
 * Checks made while attacking happen in the middle, for both players to see. Damage is taken at home, unless it is the
 * last.
 */
const stageOf = (side: Side, drive: boolean, decides: boolean): Side | null =>
  drive || decides ? null : side;

const isMore = ({ uids }: Extract<Beat, { t: 'boon' }>, next: Beat | undefined): boolean =>
  next?.t === 'boon' && !next.stats.power && next.uids.join() === uids.join();

/** A new vanguard, however it came to be one. */
export const isRide = (beat: { t: string } | undefined): beat is MoveBeat =>
  beat?.t === 'move' && ['ride', 'superiorRide', 'stride'].includes((beat as MoveBeat).why ?? '');

interface Around {
  /** What was on the table until now. */
  before: PlayerView | null;
  /** What happens after this, as far as that is known. */
  next?: Beat;
  /** The ability has been shown before in this match. */
  isKnown?: boolean;
}

export function moments({ beat, view }: Step, { before, next, isKnown = false }: Around): Moment[] {
  const plain: Moment = {
    view,
    beat,
    hold: 0,
    feature: [],
    featureSide: null,
    concealed: null,
    above: null,
    forward: [],
    weight: 1,
  };
  const only = (hold: number): Moment[] => [{ ...plain, hold }];
  const known = (uid: number): { uid: number; def: string }[] => {
    const def = view.cards[uid]?.def;
    return def === undefined ? [] : [{ uid, def }];
  };
  const mine = 'side' in beat && beat.side === view.you;

  switch (beat.t) {
    case 'turn':
      // "Stand up, the Vanguard!" Until now both of them have been lying face down.
      return beat.turn === 1
        ? [
            {
              ...plain,
              beat: { t: 'standUp' },
              hold: CUES.standUp + 1050,
              forward: view.sides.flatMap(({ circles }) => circles.V ?? []),
            },
            { ...plain, hold: 700 },
          ]
        : only(700);
    case 'phase':
      return only(PHASE_TIMES[beat.phase] ?? 100);
    case 'move': {
      const { uid, to } = beat.cards[0]!;
      if (beat.why === 'check') {
        const drive = to.side === view.active;
        const decides = isDecisive(view, to.side, drive);
        // With every further check there is more at stake. Before one that decides something, time stands still.
        const later = next?.t === 'check' && drive ? 80 * next.index : 0;
        return [
          {
            ...plain,
            hold: decides ? 1080 : drive ? 620 + later : 420,
            ...(decides && { least: 700 }),
            feature: known(uid),
            featureSide: stageOf(to.side, drive, decides),
            concealed: uid,
            weight: decides ? 3 : drive ? 2 : 1,
          },
        ];
      }
      // The new vanguard is held up for everybody to see, then comes down on its circle. The higher its grade, the
      // longer this takes, because that is the story of a match.
      if (isRide(beat) && before) {
        const [shown] = known(uid);
        const weight = weightOf(findCard(shown?.def ?? '')?.grade ?? 1);
        const [raise, land] = RIDES[weight];
        return [
          { ...plain, view: before, hold: raise, feature: known(uid), weight },
          { ...plain, hold: CUES.ride + land, least: 420, forward: [uid], weight },
        ];
      }
      // While its price is being paid it stays where the player has just chosen it.
      if (isRide(next)) return [{ ...plain, hold: moveTime(beat), feature: known(next.cards[0]!.uid) }];
      const above = successor(beat, next);
      if (above && known(above.uid).length) return [{ ...plain, hold: CUES.burnt, above }];
      return only(moveTime(beat));
    }
    case 'persona': {
      const { FL, V, FR } = view.sides[beat.side].circles;
      const forward = [FL, V, FR].filter((unit) => unit !== null);
      return [{ ...plain, hold: 1500, least: 600, forward, weight: 3 }];
    }
    case 'ability':
      if (isRoutine(beat)) return [];
      return [{ ...plain, hold: mine ? 420 : 500, reading: mine || isKnown ? 0 : readingTime(beat) }];
    case 'attack':
      return only(mine ? 460 : 820);
    case 'check': {
      const decides = before !== null && isDecisive(before, beat.side, beat.drive);
      const [hold, least] =
        beat.trigger === 'over'
          ? [2600, 900]
          : beat.trigger
            ? [decides ? 1700 : 1400, 480]
            : [decides ? 760 : beat.drive ? 640 : 460, 330];
      return [
        {
          ...plain,
          hold,
          least,
          feature: [{ uid: beat.uid, def: beat.def }],
          featureSide: stageOf(beat.side, beat.drive, decides),
          weight: decides ? 3 : beat.drive ? 2 : 1,
        },
      ];
    }
    case 'boon':
      // Power and critical of the same trigger belong together, one right behind the other.
      return [{ ...plain, hold: isMore(beat, next) ? 110 : 520, forward: beat.uids }];
    case 'safe':
      return [{ ...plain, hold: 900, least: 420, forward: beat.uids, weight: 2 }];
    case 'outcome': {
      const contact = CUES.strike + CUES.stop;
      return [{ ...plain, hold: contact + (beat.damage ? 560 : 400), least: contact + 60 }];
    }
    case 'energy':
      return only(240);
    case 'flip':
      return only(260);
    case 'lock':
      return [{ ...plain, hold: 420, forward: beat.uids }];
    case 'pose':
      // Resting to attack is part of the attack and should not delay it.
      return only(view.phase === 'battle' ? 110 : 220);
    case 'shuffle':
      return only(320);
    case 'reveal':
      // Of very many cards only the last ones matter.
      return [{ ...plain, hold: Math.min(1100 + 250 * (beat.cards.length - 1), 4000), feature: beat.cards }];
    case 'over':
      return beat.reason === 'damage' ? [{ ...plain, hold: 1500, least: 900 }] : only(500);
  }
}
