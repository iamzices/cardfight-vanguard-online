/** What it means to touch something on the table, with a finger, the mouse or the keyboard. */
import type { Zone } from '#engine';
import type { Target } from '../modes/types.ts';
import type { ShownMatch } from '../state/shownMatch.ts';
import type { Ui } from '../state/ui.ts';

/** Something on the table that can be tapped, clicked or reached with the keyboard. */
export interface Thing {
  /** A card on the table or in a list. */
  uid: number | null;
  /** Key of a goal, as made by `targetKey`. */
  goal: string | null;
  /** `side:zone` of a pile, or `side:under:unit` for what lies beneath a unit. */
  pile: string | null;
}

export function thingOf(el: Element): Thing {
  const card = el.closest<HTMLElement>('[data-uid], [data-pick]')?.dataset;
  const uid = card?.uid ?? card?.pick;
  return {
    uid: uid === undefined ? null : Number(uid),
    goal: el.closest<HTMLElement>('[data-goal]')?.dataset.goal ?? null,
    pile: el.closest<HTMLElement>('[data-pile]')?.dataset.pile ?? null,
  };
}

export function inspect(uid: number, match: ShownMatch, ui: Ui): void {
  const def = match.readable(uid);
  if (def) ui.setState({ inspected: { uid, def }, focus: null, hovered: null });
}

function openPile(pile: string, ui: Ui): void {
  const [side, zone, unit] = pile.split(':');
  ui.setState({
    pile: { side: side === '1' ? 1 : 0, zone: zone as Zone, ...(unit && { unit: Number(unit) }) },
    hovered: null,
  });
}

/** Does what touching this thing means now; failing that, shows it. Returns `false` if it was nothing at all. */
export function activate({ uid, goal, pile }: Thing, match: ShownMatch, ui: Ui): boolean {
  if (goal && match.tapPlace(parseTarget(goal))) return true;
  if (uid !== null && match.tap(uid)) return true;
  if (pile) openPile(pile, ui);
  else if (uid === null) return false;
  else inspect(uid, match, ui);
  return true;
}

/** Empty ground was tapped, or Escape pressed: closes, goes on or takes back. `false` if there is nothing to do. */
export function leaveBe(match: ShownMatch, ui: Ui): boolean {
  const { inspected, panel } = ui.getState();
  if (!inspected && !panel) return match.next() || match.cancel();
  ui.setState({ inspected: null, panel: null });
  return true;
}

/** The table was tapped or clicked. While something is being shown, that calls for the next thing, wherever it was. */
export function tapOn(thing: Thing, match: ShownMatch, ui: Ui): void {
  if (!match.playing) {
    if (!activate(thing, match, ui)) leaveBe(match, ui);
    return;
  }
  const { uid } = thing;
  // Unless it fits the question that is about to come: that is no impatience, but a player who already knows.
  if (uid === null || match.isShowing(uid) || !match.tap(uid)) leaveBe(match, ui);
}

function parseTarget(key: string): Target {
  if (key === 'guard' || key === 'table') return { on: key };
  const [side, circle] = key.split(':');
  return { on: 'circle', side: side === '1' ? 1 : 0, circle: circle as 'V' };
}
