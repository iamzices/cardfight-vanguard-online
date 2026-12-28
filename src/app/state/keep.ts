/** Keeps a store in this browser. Every tab shares what is kept, and a browser that stores nothing is no error. */
import type { StateCreator, StoreApi, UseBoundStore } from 'zustand';
import { create } from 'zustand';
import { type PersistStorage, persist } from 'zustand/middleware';

/** For anything to do with storage, which can be full, or blocked altogether. `null` if it did not work. */
export function attempt<T>(act: () => T): T | null {
  try {
    return act();
  } catch {
    return null;
  }
}

interface Keeping<T> {
  /** Goes up by one whenever a store holds something in another shape than before. */
  version: number;
  /**
   * Makes what the store needs of what was stored. That may come from any version up to this one, and may be spoilt:
   * take over whatever can be read, and nothing without looking at it.
   */
  read: (stored: unknown, version: number) => Partial<T>;
  /** Told when something could not be stored. Everything still works until the page is closed. */
  onLoss?: () => void;
}

/** Like `create`, for something to be remembered under `name`. */
export function createKept<T>(
  name: string,
  initial: StateCreator<T, [['zustand/persist', unknown]]>,
  { version, read, onLoss = () => {} }: Keeping<T>,
): UseBoundStore<StoreApi<T>> {
  const stored = (): { state: unknown; version: number } | null =>
    attempt(() => JSON.parse(localStorage.getItem(name) ?? 'null'));
  const storage: PersistStorage<Partial<T>> = {
    getItem: () => {
      const found = stored();
      return found && found.version <= version ? { state: read(found.state, found.version), version } : null;
    },
    setItem: (_, value) => {
      const kept = attempt(() => {
        // A newer version has been here, in another tab. This page would take back what only that one knows.
        if ((stored()?.version ?? 0) > version) return false;
        localStorage.setItem(name, JSON.stringify(value));
        return true;
      });
      if (!kept) onLoss();
    },
    removeItem: () => localStorage.removeItem(name),
  };
  const store = create<T>()(persist(initial, { name, version, storage }));
  globalThis.window?.addEventListener('storage', ({ key, newValue }) => {
    // Another tab has changed it, or deleted everything.
    if (key !== name) return;
    if (newValue === null) store.setState(store.getInitialState(), true);
    else void store.persist.rehydrate();
  });
  return store;
}

// ── Looking at what was stored ───────────────────────────────────────────────────────────────────

/** Says whether something is what a field may hold. */
export type Fits<T> = (value: unknown) => value is T;

export const isText: Fits<string> = (value) => typeof value === 'string';
export const isNumber: Fits<number> = (value): value is number => Number.isFinite(value);
export const isFlag: Fits<boolean> = (value) => typeof value === 'boolean';
export const isRecord: Fits<Record<string, unknown>> = (value): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
export const isOneOf =
  <T>(options: readonly T[]): Fits<T> =>
  (value): value is T =>
    options.some((option) => option === value);

/** The fields that hold what they may. All others are left out, and so stay as they are at first. */
export function readFields<T>(stored: unknown, fields: { [K in keyof T]: Fits<T[K]> }): Partial<T> {
  const found: Partial<T> = {};
  if (isRecord(stored))
    for (const key in fields) {
      const value = stored[key];
      if (fields[key](value)) found[key] = value;
    }
  return found;
}
