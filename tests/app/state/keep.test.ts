import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createKept } from '#app/state/keep.ts';

interface Counter {
  n: number;
}
const start = (): Counter => ({ n: 0 });
const stored = (n: number, version = 1): string => JSON.stringify({ state: { n }, version });
/** A store as it is today, in its first version. */
const counter = (name: string, onLoss?: () => void) =>
  createKept<Counter>(name, start, {
    version: 1,
    read: (state) => state as Counter,
    ...(onLoss && { onLoss }),
  });

/** What the browser does for the other tabs whenever one of them changes something. */
function changedElsewhere(key: string, newValue: string | null): void {
  if (newValue === null) localStorage.removeItem(key);
  else localStorage.setItem(key, newValue);
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}

describe('what is kept in this browser', () => {
  let kept: Map<string, string>;
  beforeEach(() => {
    kept = new Map();
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    });
  });

  test('is there again on the next visit', () => {
    counter('a').setState({ n: 3 });
    expect(counter('a').getState().n).toBe(3);
  });

  test('follows the other tabs, so that none of them overwrites what another has done', () => {
    const store = counter('b');
    changedElsewhere('b', stored(5));
    expect(store.getState().n).toBe(5);
    changedElsewhere('something else', stored(9));
    expect(store.getState().n).toBe(5);
    changedElsewhere('b', null);
    expect(store.getState().n).toBe(0);
  });

  test('is read by every later version, whatever has become of the store since', () => {
    kept.set('d', stored(4));
    // The second version counts in pairs and has a new name for it.
    const store = createKept<{ pairs: number }>('d', () => ({ pairs: 0 }), {
      version: 2,
      read: (state, version) => {
        const { n = 0, pairs = 0 } = state as { n?: number; pairs?: number };
        return { pairs: version < 2 ? n / 2 : pairs };
      },
    });
    expect(store.getState().pairs).toBe(2);
    store.setState({ pairs: 3 });
    expect(kept.get('d')).toBe('{"state":{"pairs":3},"version":2}');
  });

  test('is left alone by a page that has stayed open since before the last update', () => {
    const onLoss = vi.fn();
    const store = counter('e', onLoss);
    store.setState({ n: 1 });
    const newer = '{"state":{"pairs":3},"version":2}';
    changedElsewhere('e', newer);
    expect(store.getState().n).toBe(1);
    store.setState({ n: 5 });
    expect(kept.get('e')).toBe(newer);
    expect(onLoss).toHaveBeenCalledOnce();
  });

  test('works without storage as well, and says so', () => {
    const refuse = (): never => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
    const onLoss = vi.fn();
    const store = counter('c', onLoss);
    expect(onLoss).not.toHaveBeenCalled();
    store.setState({ n: 1 });
    expect(store.getState().n).toBe(1);
    expect(onLoss).toHaveBeenCalledOnce();
  });
});
