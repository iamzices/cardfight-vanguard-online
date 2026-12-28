/**
 * Reads answers that may come from anywhere, another player's browser included. An answer is rebuilt field by
 * field, lists too, so whatever reaches the rules has exactly the shape they expect and is nobody else's. Whether
 * it is allowed is decided there.
 */
import type { Answer } from './questions.ts';
import { REAR_CIRCLES, type RearCircle } from './types.ts';

type Loose = Record<string, unknown>;
const isLoose = (x: unknown): x is Loose => typeof x === 'object' && x !== null && !Array.isArray(x);
/** A card's number or a place in a list. */
const isCount = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < 1e6;
// Spread first, because `every` passes over the holes of an array.
const isCounts = (x: unknown): x is number[] => Array.isArray(x) && x.length <= 200 && [...x].every(isCount);
const isRear = (x: unknown): x is RearCircle => REAR_CIRCLES.includes(x as RearCircle);

export function readAnswer(answer: unknown): Answer | null {
  if (!isLoose(answer)) return null;
  const { kind, uid, cards, target } = answer;
  if (target !== undefined && !isCount(target)) return null;
  switch (kind) {
    case 'first':
      return typeof answer.first === 'boolean' ? { kind, first: answer.first } : null;
    case 'mulligan':
    case 'cards':
    case 'arrange':
      return isCounts(cards) ? { kind, cards: [...cards] } : null;
    case 'ride': {
      const { discard } = answer;
      if (uid !== null && !isCount(uid)) return null;
      if (discard === undefined) return { kind, uid };
      return isCount(discard) ? { kind, uid, discard } : null;
    }
    case 'stride':
      return uid === null || isCount(uid) ? { kind, uid } : null;
    case 'main':
      return readAction(answer);
    case 'battle': {
      const { attacker } = answer;
      const boost = answer.boost === true;
      if (attacker !== null && !isCount(attacker)) return null;
      return target === undefined ? { kind, attacker, boost } : { kind, attacker, target, boost };
    }
    case 'guard':
      if (answer.do === 'done') return { kind, do: 'done' };
      if (answer.do === 'blitz') return isCount(uid) ? { kind, do: 'blitz', uid } : null;
      if (answer.do !== 'guard' || !isCounts(cards)) return null;
      return { kind, do: 'guard', cards: [...cards], ...(target !== undefined && { target }) };
    case 'circle':
      return isRear(answer.circle) ? { kind, circle: answer.circle } : null;
    case 'option':
      return isCounts(answer.picks) ? { kind, picks: [...answer.picks] } : null;
    case 'trigger': {
      const { power, critical } = answer;
      if (!isCount(power)) return null;
      if (critical === undefined) return { kind, power };
      return isCount(critical) ? { kind, power, critical } : null;
    }
    case 'stack':
      return isCount(answer.pick) ? { kind, pick: answer.pick } : null;
    default:
      return null;
  }
}

function readAction({ do: action, uid, circle, from, to, key, onto }: Loose): Answer | null {
  if (action === 'end') return { kind: 'main', do: 'end' };
  if (action === 'move') return isRear(from) && isRear(to) ? { kind: 'main', do: 'move', from, to } : null;
  if (!isCount(uid)) return null;
  switch (action) {
    case 'call':
      return isRear(circle) ? { kind: 'main', do: 'call', uid, circle } : null;
    case 'act':
      return typeof key === 'string' ? { kind: 'main', do: 'act', uid, key } : null;
    case 'order':
      return { kind: 'main', do: 'order', uid };
    case 'dress':
      return isCounts(onto) && isRear(circle)
        ? { kind: 'main', do: 'dress', uid, onto: [...onto], circle }
        : null;
    default:
      return null;
  }
}
