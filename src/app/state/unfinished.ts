/**
 * The match in this browser that is not over yet. It is kept twice: for this tab, so that a reload goes on with the
 * match it showed, and for the next visit. That second place is shared by all tabs. A browser that stores nothing
 * simply forgets it.
 */
import type { LocalMatchOptions } from '#match/local/local.ts';
import { type Saved, version } from '#match/protocol.ts';
import { attempt } from './keep.ts';

/** What was being played, and how to start the same again. */
export type LocalGame =
  { mode: 'computer'; options: Omit<LocalMatchOptions, 'saved'> } | { mode: 'lesson'; playerName: string };

export interface Unfinished {
  /** Stays the same for as long as the match lasts, in whichever tab it goes on. */
  id: string;
  game: LocalGame;
  saved: Saved;
}

const KEY = 'vanguard.match';
const STORES = [() => sessionStorage, () => localStorage];

type Stored = Unfinished & { version?: string };
const read = (text: string | null): Stored | null => attempt(() => JSON.parse(text ?? 'null'));

/** What can be continued of what a place holds. The same answers would lead somewhere else under any other rules. */
function find(store: () => Storage): Stored | null {
  const match = attempt(() => read(store().getItem(KEY)));
  return match?.version === version() ? match : null;
}
/** Takes this match out of a place, unless that holds another one by now. */
const drop = (store: () => Storage, id: string): void =>
  void attempt(() => {
    if (read(store().getItem(KEY))?.id === id) store().removeItem(KEY);
  });

/** Returns whether the match can be continued later. */
export function keepMatch(match: Unfinished): boolean {
  const text = JSON.stringify({ ...match, version: version() });
  const keep = (store: () => Storage): boolean => {
    const kept = attempt(() => {
      store().setItem(KEY, text);
      return true;
    });
    // Where there is no room for it, an earlier position would pass for the present one.
    if (!kept) drop(store, match.id);
    return kept ?? false;
  };
  return STORES.map(keep).includes(true);
}

/** The match to go on with. Of the same one, the shared place knows more: another tab may have played it on. */
export function unfinishedMatch(): Unfinished | null {
  const [own, shared] = STORES.map(find);
  return own && own.id !== shared?.id ? own : (shared ?? null);
}

/** Forgets this match, and leaves alone what another tab has kept in the meantime. */
export function forgetMatch(id: string): void {
  for (const store of STORES) drop(store, id);
}

/**
 * Another tab has changed the shared place. If its match is over and the place is empty now, the one of this tab goes
 * back there, unless it was that very match: then it is over here as well.
 */
export function reclaimPlace({ key, oldValue, newValue }: StorageEvent): void {
  if (key !== KEY || newValue !== null) return;
  attempt(() => {
    const own = sessionStorage.getItem(KEY);
    if (!own) return;
    if (read(own)?.id === read(oldValue)?.id) sessionStorage.removeItem(KEY);
    else localStorage.setItem(KEY, own);
  });
}
