import { useEffect, useState } from 'react';
import { create } from 'zustand';
import type { DeckList } from '#engine/deck.ts';
import { confirmSaved, copyDeck, type Deck, findDeck, isOwn, listOf, useOwnDecks } from '../state/decks.ts';
import { go } from '../state/router.ts';

/** How many steps can be taken back. */
const STEPS = 200;

/** The deck as it was before each change, and before each change was taken back. */
interface Steps {
  past: DeckList[];
  future: DeckList[];
}

/**
 * Changes a deck, and saves every change as it is made. The saved deck is always the current one, so all of this can be
 * called at any time. Only the steps before and after it are kept here.
 *
 * A ready-made deck stays as it is: the first change makes a copy, which is the deck from then on.
 */
export function createDeckEditor(id: string, onCopy: (id: string) => void = () => {}) {
  const useSteps = create<Steps>(() => ({ past: [], future: [] }));
  let copy: string | undefined;
  const current = (): Deck | undefined => findDeck(copy ?? id);
  const save = (deck: Deck, next: Partial<DeckList>): void => {
    if (isOwn(deck)) useOwnDecks.getState().save({ ...deck, ...next });
    else {
      copy = copyDeck({ ...deck, ...next }).id;
      onCopy(copy);
    }
  };
  /** Everything but the name, which has its own way to be changed and taken back: typing. */
  const put = (deck: Deck, { ride, partner, main, stride = {} }: DeckList): void =>
    save(deck, { ride, partner, main, stride });

  return {
    /** The deck it began with. */
    id,
    useSteps,
    /** Whether this is the deck it changes, under its first name or as a copy. */
    isFor: (other: string): boolean => other === id || other === copy,
    change: (next: DeckList): void => {
      const deck = current();
      if (!deck) return;
      useSteps.setState(({ past }) => ({ past: [...past, listOf(deck)].slice(-STEPS), future: [] }));
      put(deck, next);
    },
    rename: (name: string): void => {
      const deck = current();
      if (deck) save(deck, { name });
    },
    undo: (): void => {
      const deck = current();
      const { past, future } = useSteps.getState();
      const before = past.at(-1);
      if (!deck || !before) return;
      useSteps.setState({ past: past.slice(0, -1), future: [listOf(deck), ...future] });
      put(deck, before);
    },
    redo: (): void => {
      const deck = current();
      const { past, future } = useSteps.getState();
      const [after, ...rest] = future;
      if (!deck || !after) return;
      useSteps.setState({ past: [...past, listOf(deck)], future: rest });
      put(deck, after);
    },
    /** Calls back once, with the next step in either direction. */
    onNextStep: (act: () => void): void => {
      const stop = useSteps.subscribe(() => {
        stop();
        act();
      });
    },
  };
}
export type DeckEditor = ReturnType<typeof createDeckEditor>;

const start = (id: string): DeckEditor =>
  createDeckEditor(id, (copy) => {
    go({ screen: 'build', id: copy }, { replace: true });
    confirmSaved('Saved to your decks');
  });

/** The editor of a deck for as long as the builder is open, with the keys everybody knows: Ctrl+Z, Ctrl+Shift+Z. */
export function useDeckEditor(id: string): DeckEditor {
  const [editor, setEditor] = useState(() => start(id));
  if (!editor.isFor(id)) setEditor(start(id));
  useEffect(() => {
    const keys = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
      if (event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      if (event.shiftKey) editor.redo();
      else editor.undo();
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [editor]);
  return editor;
}
