/** Turns happenings into short sentences, for the log and for screen readers. */
import { findCard } from '#cards/pool.ts';
import type { Beat, PlayerView, Side, Spot } from '#engine';
import type { PlayerInfo, Step } from '#match/protocol.ts';
import { shortName } from '../../cards/names.ts';
import { amount, count, signed } from '../../ui/numbers.ts';
import { capital } from '../../ui/text.ts';
import { isPlayed } from './board.ts';
import { CIRCLE_NAMES, listed, TRIGGER_NAMES, zoneName } from './words.ts';

type LineKind = 'turn' | 'move' | 'battle' | 'trigger' | 'damage' | 'ability' | 'end';
export interface LogLine {
  id: number;
  kind: LineKind;
  /** Who it is about; nobody in particular for `null`. */
  side: Side | null;
  text: string;
  /** Printed card to show when the line is tapped. */
  def?: string;
  /** The ability of that card which was used, counting from 1. Not every one is known. */
  ability?: number | null;
}

type Sentence = Omit<LogLine, 'id'>;
type MoveBeat = Extract<Beat, { t: 'move' }>;

export function sentenceFor(
  { beat, view }: Step,
  before: PlayerView | null,
  players: readonly [PlayerInfo, PlayerInfo],
): Sentence | null {
  const { you } = view;
  const who = (side: Side): string => (side === you ? 'You' : players[side].name);
  /** `does(side, 'ride')` is "You ride" or "Kai rides". */
  const does = (side: Side, verb: string): string => `${who(side)} ${side === you ? verb : third(verb)}`;
  const whose = (side: Side): string => (side === you ? 'your' : `${players[side].name}’s`);
  const defOf = (uid: number): string | undefined => view.cards[uid]?.def ?? before?.cards[uid]?.def;
  const nameOf = (uid: number): string | null => {
    const def = findCard(defOf(uid) ?? '');
    return def ? shortName(def) : null;
  };
  /** "Nehalem", "Nehalem and Gounen", "4 cards". */
  const names = (uids: number[]): string => {
    const known = uids.map(nameOf);
    if (uids.length <= 3 && !known.includes(null)) return listed(known as string[]);
    return uids.length === 1 ? 'a card' : count(uids.length, 'card');
  };
  const line = (kind: LineKind, side: Side | null, text: string, uid?: number): Sentence => {
    const def = uid === undefined ? undefined : defOf(uid);
    return { kind, side, text: capital(text), def };
  };

  const move = ({ why, cards }: MoveBeat): Sentence | null => {
    const [first] = cards;
    if (!first) return null;
    const { uid, from, to } = first;
    const uids = cards.map((c) => c.uid);
    const { side } = to;
    const circle = to.circle ? CIRCLE_NAMES[to.circle] : '';
    switch (why) {
      case 'ride':
        return line('move', side, `${does(side, 'ride')} ${names(uids)}`, uid);
      case 'stride':
        return line('move', side, `${does(side, 'stride')} ${names(uids)}`, uid);
      case 'superiorRide':
        return line('move', side, `${does(side, 'ride')} ${names(uids)} through an ability`, uid);
      case 'normal':
      case 'effect':
      case 'token':
        return line('move', side, `${does(side, 'call')} ${names(uids)} to the ${circle}`, uid);
      case 'dress':
        return line(
          'move',
          side,
          `${does(side, 'place')} ${names(uids)} over the unit on the ${circle}`,
          uid,
        );
      case 'draw':
        // Drive checks go to the hand as well, and have just been announced.
        return from.zone === 'trigger'
          ? null
          : line('move', side, `${does(side, 'draw')} ${names(uids)}`, side === you ? uid : undefined);
      case 'discard':
        return line('move', from.side, `${does(from.side, 'discard')} ${names(uids)}`, uid);
      case 'retire':
        return from.zone === 'gc'
          ? null
          : line('move', from.side, `${names(uids)} ${uids.length > 1 ? 'are' : 'is'} retired`, uid);
      case 'guard':
        return line('battle', side, `${does(side, 'guard')} with ${names(uids)}${shieldOf(view, uids)}`, uid);
      case 'intercept':
        return line(
          'battle',
          side,
          `${names(uids)} ${uids.length > 1 ? 'intercept' : 'intercepts'}${shieldOf(view, uids)}`,
          uid,
        );
      case 'heal':
        return line('damage', from.side, `${does(from.side, 'heal')} ${uids.length} damage`);
      case 'shift':
        return line(
          'move',
          side,
          uids.length > 1 ? `${names(uids)} swap places` : `${names(uids)} moves to the ${circle}`,
          uid,
        );
      case 'rideOver':
      case 'strideEnd':
      case 'damage':
      case 'check':
        return null;
      default: {
        // What a unit leaves behind on its circle has not gone anywhere.
        const gone = cards.filter((c) => c === first || c.to.zone !== 'circle');
        return travel(
          from,
          to,
          gone.map((c) => c.uid),
        );
      }
    }
  };
  /** Effects move cards from anywhere to anywhere. */
  const travel = (from: Spot, to: Spot, uids: number[]): Sentence | null => {
    const uid = uids[0]!;
    const what = names(uids);
    if (to.zone === 'play')
      return isPlayed(view, uid) ? line('ability', to.side, `${does(to.side, 'play')} ${what}`, uid) : null;
    // An order that has done its work, or a card that was only put aside for a moment.
    if (from.zone === 'play' || from.zone === 'trigger' || to.zone === 'crest') return null;
    const goes = uids.length > 1 ? 'go' : 'goes';
    if (to.zone === 'removed') return line('move', to.side, `${what} ${goes} out of the match`, uid);
    const zone = zoneName(to.zone, view.sides[to.side]);
    return line('move', to.side, `${what} ${goes} to ${whose(to.side)} ${zone}`, uid);
  };

  switch (beat.t) {
    case 'turn':
      return line('turn', beat.side, `${whose(beat.side)} turn`);
    case 'move':
      return move(beat);
    case 'persona':
      return line(
        'trigger',
        beat.side,
        'Persona ride: a card, and +10,000 power for the front row',
        beat.uid,
      );
    case 'ability': {
      const def = findCard(beat.def);
      if (!def || def.kind === 'order') return null;
      return {
        kind: 'ability',
        side: beat.side,
        text: `${shortName(def)} uses its ability`,
        def: beat.def,
        ability: beat.text,
      };
    }
    case 'attack': {
      const power = view.battle ? ` with ${amount(view.battle.attack)}` : '';
      const boost = beat.boosters.length ? `, boosted by ${names(beat.boosters)}` : '';
      const text = `${names([beat.attacker])} attacks ${names(beat.targets)}${power}${boost}`;
      return line('battle', beat.side, text, beat.attacker);
    }
    case 'check': {
      const def = findCard(beat.def);
      const text = `${beat.drive ? 'Drive check' : 'Damage check'}: ${def ? shortName(def) : 'a card'}`;
      return beat.trigger
        ? {
            kind: 'trigger',
            side: beat.side,
            text: `${text}, ${TRIGGER_NAMES[beat.trigger].toLowerCase()}`,
            def: beat.def,
          }
        : { kind: beat.drive ? 'battle' : 'damage', side: beat.side, text, def: beat.def };
    }
    case 'boon': {
      const gains = gainsOf(beat.stats);
      const [uid] = beat.uids;
      if (!gains || uid === undefined) return null;
      const text = `${names(beat.uids)} ${beat.uids.length > 1 ? 'get' : 'gets'} ${gains}`;
      return line('ability', view.cards[uid]?.side ?? null, text, uid);
    }
    case 'outcome': {
      const side = view.cards[beat.attacker]?.side ?? view.active;
      if (!beat.hits.length) return line('battle', side, 'The attack is stopped');
      if (beat.damage) return line('battle', side, `The attack hits for ${beat.damage} damage`);
      return line('battle', side, `The attack hits ${names(beat.hits)}`);
    }
    case 'energy': {
      const verb = beat.delta > 0 ? 'gain' : 'spend';
      return line('move', beat.side, `${does(beat.side, verb)} ${Math.abs(beat.delta)} energy`);
    }
    case 'flip': {
      const verb = beat.up ? 'counter-charge' : 'counter-blast';
      return line('move', beat.side, `${does(beat.side, verb)} ${beat.uids.length}`);
    }
    case 'reveal': {
      const shown = beat.cards
        .map(({ def: id }) => findCard(id))
        .map((def) => (def ? shortName(def) : 'a card'));
      return line('move', beat.side, `${does(beat.side, 'reveal')} ${listed(shown)}`);
    }
    case 'over':
      return line('end', beat.winner, `${does(beat.winner, 'win')} the match`);
    default:
      return null;
  }
}

const third = (verb: string): string => (/(s|ch|sh)$/.test(verb) ? `${verb}es` : `${verb}s`);

function shieldOf(view: PlayerView, uids: number[]): string {
  const shield = uids.reduce((sum, uid) => sum + (view.cards[uid]?.shield ?? 0), 0);
  return shield ? `, +${amount(shield)}` : '';
}

/** "+10,000 power and +1 critical". */
function gainsOf(stats: Extract<Beat, { t: 'boon' }>['stats']): string {
  const { power, critical, drive, shield } = stats;
  return listed([
    ...(power ? [`${signed(power)} power`] : []),
    ...(critical ? [`${signed(critical)} critical`] : []),
    ...(drive ? [`${signed(drive)} drive`] : []),
    ...(shield ? [`${signed(shield)} shield`] : []),
  ]);
}
