/** Keeps count of what matters while a match is played, to tell at the end what decided it. */
import { findCard } from '#cards/pool.ts';
import type { PlayerView, Side, TriggerKind } from '#engine';
import type { PlayerInfo, Step } from '#match/protocol.ts';
import { shortName } from '../../cards/names.ts';
import { TRIGGER_NAMES } from './words.ts';

export interface Blow {
  side: Side;
  uid: number;
  /** Printed card of the attacker. */
  attacker: string;
  triggers: TriggerKind[];
}
export interface Story {
  /** The most recent attack, which in most matches is the one that ended it. */
  blow: Blow | null;
  /** Every trigger each player has checked, in order, as far as this page has seen them. */
  triggers: readonly [TriggerKind[], TriggerKind[]];
}
export const BLANK_STORY: Story = { blow: null, triggers: [[], []] };

export function continueStory(story: Story, { beat, view }: Step): Story {
  const { blow, triggers } = story;
  if (beat.t === 'attack') {
    const attacker = view.cards[beat.attacker]?.def ?? '';
    return { ...story, blow: { side: beat.side, uid: beat.attacker, attacker, triggers: [] } };
  }
  if (beat.t !== 'check' || !beat.trigger) return story;
  const found = beat.trigger;
  const [first, second] = triggers;
  return {
    blow: beat.drive && blow?.side === beat.side ? { ...blow, triggers: [...blow.triggers, found] } : blow,
    triggers: beat.side === 0 ? [[...first, found], second] : [first, [...second, found]],
  };
}

/** One or two sentences on what decided the match. */
export function moral({ blow }: Story, view: PlayerView, players: readonly [PlayerInfo, PlayerInfo]): string {
  const { winner, reason, you } = view;
  if (winner === null || reason === null) return '';
  const loser: Side = winner === 0 ? 1 : 0;
  const name = loser === you ? 'You' : players[loser].name;
  switch (reason) {
    case 'damage': {
      const attacker = blow?.side === winner ? findCard(blow.attacker) : undefined;
      if (!attacker || !blow) return `${name} took the last damage.`;
      const hit = `${shortName(attacker)} dealt the last damage.`;
      const trigger = blow.triggers.at(-1);
      if (!trigger) return hit;
      return blow.triggers.length > 1
        ? `${hit} ${blow.triggers.length} triggers in that attack made it unstoppable.`
        : `${hit} The ${TRIGGER_NAMES[trigger].toLowerCase()} in that attack came just in time.`;
    }
    case 'deckOut':
      return `${name} ran out of cards.`;
    case 'concede':
      return loser === you ? '' : `${name} conceded.`;
    case 'noVanguard':
      return `${name} had no vanguard left.`;
    case 'effect':
      return `${name} lost by the effect of a card.`;
  }
}
