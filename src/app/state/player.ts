/** What this browser remembers about its player, so that nothing has to be chosen twice. */
import { createKept, type Fits, isFlag, isNumber, isText, readFields } from './keep.ts';

export interface Player {
  /** The deck of the last match, offered again next time. */
  lastDeck: string | null;
  /** The deck chosen for the next match with a friend, or `null` for that of the last match. */
  friendDeck: string | null;
  /** The computer's deck, or `null` for a different one every time. */
  opponentDeck: string | null;
  /** Matches begun, not counting the tutorial. */
  matches: number;
  /** The tutorial has been won. */
  lessonDone: boolean;
  /** The hints for the first real match have been given. */
  hinted: boolean;
  /** The hint about the order of abilities has been given. */
  orderHinted: boolean;
}

const FRESH: Player = {
  lastDeck: null,
  friendDeck: null,
  opponentDeck: null,
  matches: 0,
  lessonDone: false,
  hinted: false,
  orderHinted: false,
};

const isTextOrNull: Fits<string | null> = (value) => value === null || isText(value);

export const usePlayer = createKept<Player & { set: (change: Partial<Player>) => void }>(
  'vanguard.player',
  (set) => ({ ...FRESH, set: (change) => set(change) }),
  {
    version: 1,
    read: (stored) =>
      readFields<Player>(stored, {
        lastDeck: isTextOrNull,
        friendDeck: isTextOrNull,
        opponentDeck: isTextOrNull,
        matches: isNumber,
        lessonDone: isFlag,
        hinted: isFlag,
        orderHinted: isFlag,
      }),
  },
);

/** A match has begun. */
export function countMatch(): void {
  const { matches, set } = usePlayer.getState();
  set({ matches: matches + 1 });
}

/** This is their first real match, or the way into it, and it has not got far yet. */
export const needsHints = ({ matches, hinted }: Player): boolean => matches <= 1 && !hinted;
/** Nobody has played here yet: offer the tutorial. */
export const isNewPlayer = (player: Player): boolean => player.matches === 0 && !player.lessonDone;
