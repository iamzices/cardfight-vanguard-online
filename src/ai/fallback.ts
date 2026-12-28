/** A plain legal answer to any question, for when thinking has failed. */
import type { Answer, Match, Side } from '#engine';
import { someLegal } from './habits/choices.ts';

export function fallback(match: Match, side: Side): Answer {
  const d = match.decisionFor(side)!;
  const fits = (cards: number[]): boolean => match.whyIllegal(side, { kind: 'cards', cards }) === null;
  switch (d.kind) {
    case 'first':
      return { kind: 'first', first: true };
    case 'mulligan':
      return { kind: 'mulligan', cards: [] };
    case 'ride':
      return { kind: 'ride', uid: null };
    case 'stride':
      return { kind: 'stride', uid: null };
    case 'main':
      return { kind: 'main', do: 'end' };
    case 'battle':
      return { kind: 'battle', attacker: null };
    case 'guard':
      return { kind: 'guard', do: 'done' };
    case 'cards':
      return { kind: 'cards', cards: fits(d.suggest) ? d.suggest : someLegal(d.from, d.min, d.max, fits) };
    case 'circle':
      return { kind: 'circle', circle: d.circles[0]! };
    case 'option':
      return { kind: 'option', picks: Array.from({ length: d.min }, (_, i) => i) };
    case 'trigger':
      return { kind: 'trigger', power: d.units[0]!, ...(d.critical && { critical: d.units[0]! }) };
    case 'arrange':
      return { kind: 'arrange', cards: d.cards };
    case 'stack':
      return { kind: 'stack', pick: 0 };
  }
}
