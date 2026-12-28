/** Which decks the computer picks from when the player leaves the choice to chance. */
import type { Level } from '#ai/level.ts';
import { STARTER_DECKS, type StarterDeck } from '#cards/decks/index.ts';
import { type Deck, isOwn, vanguardOf } from './decks.ts';

/** Enough to remain a surprise. */
const CHOICE = 8;
const AVERAGE = 50;

/** A deck of one's own is taken to be as strong as the ready-made one with the same vanguard. */
function strengthOf(deck: Deck): number {
  if (!isOwn(deck)) return deck.strength;
  const lines = vanguardOf(deck)?.lines ?? [];
  return STARTER_DECKS.find((d) => lines.includes(d.line))?.strength ?? AVERAGE;
}

/** The decks that are closest in strength. On the easy level they are also simple to play against. */
export function rivalsOf(deck: Deck, level: Level): StarterDeck[] {
  const strength = strengthOf(deck);
  const distance = (d: StarterDeck): number => Math.abs(d.strength - strength);
  return STARTER_DECKS.filter((d) => d.id !== deck.id && (level !== 'easy' || d.difficulty === 1))
    .toSorted((a, b) => distance(a) - distance(b))
    .slice(0, CHOICE);
}
