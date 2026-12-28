/** Finding out what is different between two JSON values, and turning the one into the other. */

/**
 * How one JSON value differs from another:
 *
 *   0                     this property is gone
 *   [value]               this is the new value
 *   [at, count, items]    in a list: `count` items from position `at` on gave way to `items`
 *   { key: patch, … }     only these properties, or places in a list, changed
 */
export type Patch = 0 | [unknown] | [number, number, unknown[]] | { [key: string]: Patch };

type Dict = Record<string, unknown>;
const isObject = (x: unknown): x is Dict => typeof x === 'object' && x !== null;

/** What turns `before` into `after`, or `undefined` if they are the same. Both must be plain JSON. */
export function diff(before: unknown, after: unknown): Patch | undefined {
  if (before === after) return undefined;
  if (!isObject(before) || !isObject(after) || Array.isArray(before) !== Array.isArray(after)) return [after];
  return Array.isArray(before) ? diffLists(before, after as unknown as unknown[]) : diffParts(before, after);
}

function diffParts(before: Dict, after: Dict): Patch | undefined {
  let changes: { [key: string]: Patch } | undefined;
  for (const key in after) {
    const was = before[key];
    const is = after[key];
    if (was === is || is === undefined) continue;
    const change: Patch | undefined = was === undefined ? [is] : diff(was, is);
    if (change === undefined) continue;
    changes ??= {};
    changes[key] = change;
  }
  for (const key in before) {
    if (before[key] === undefined || after[key] !== undefined) continue;
    changes ??= {};
    changes[key] = 0;
  }
  return changes;
}

function diffLists(before: unknown[], after: unknown[]): Patch | undefined {
  if (before.length === after.length && isObject(before[0]))
    return diffParts(before as unknown as Dict, after as unknown as Dict);
  const same = (i: number, j: number): boolean => diff(before[i], after[j]) === undefined;
  const shorter = Math.min(before.length, after.length);
  let head = 0;
  while (head < shorter && same(head, head)) head++;
  if (head === before.length && head === after.length) return undefined;
  let tail = 0;
  while (tail < shorter - head && same(before.length - 1 - tail, after.length - 1 - tail)) tail++;
  if (head + tail === 0) return [after];
  return [head, before.length - head - tail, after.slice(head, after.length - tail)];
}

/** Carries out what `diff` found. Whatever did not change is shared with `before`, not copied. */
export function patch(before: unknown, change: Patch): unknown {
  if (Array.isArray(change)) {
    if (change.length === 1) return change[0];
    const [at, count, items] = change;
    return (before as unknown[]).toSpliced(at, count, ...items);
  }
  const after = (Array.isArray(before) ? before.slice() : { ...(before as Dict) }) as Dict;
  for (const [key, part] of Object.entries(change))
    if (part === 0) delete after[key];
    else after[key] = patch(after[key], part);
  return after;
}
