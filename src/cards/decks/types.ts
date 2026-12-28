import type { DeckList } from '#engine';

/** How a deck plays, in a word or two. */
type DeckStyle =
  | 'Aggressive'
  | 'Balanced'
  | 'Combo'
  | 'Comeback'
  | 'Control'
  | 'Many attacks'
  | 'Power'
  | 'Swarm'
  | 'Tactical'
  | 'Tricky';

/** A ready-made deck with everything a new player needs to choose one. */
export interface StarterDeck extends DeckList {
  /** Stable, URL-friendly id, e.g. `overlord`. */
  id: string;
  /** Ride line, as in the card data. */
  line: string;
  /**
   * What the player does with the deck, for someone who has never played: one sentence of at most 90 characters that
   * starts with a verb.
   */
  pitch: string;
  style: DeckStyle;
  difficulty: 1 | 2 | 3;
  /**
   * How many of 100 matches it wins against the other ready-made decks if the computer plays both sides
   * (`node tools/arena.ts habit habit`). Newer cards are stronger, as in real life; this keeps matches even all the
   * same.
   */
  strength: number;
  /** Three or four short tips: what to do, and why. */
  tips: string[];
  /** The card that represents the deck in menus. */
  cover: string;
  /** Units by grade from the highest down, then orders, sentinels and triggers. */
  main: DeckList['main'];
}
