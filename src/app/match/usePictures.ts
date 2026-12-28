import { useEffect, useRef } from 'react';
import { findCard } from '#cards/pool.ts';
import { forgetPictures, keepPictures } from '../cards/art.ts';
import type { Board } from './core/board.ts';
import { useMatchClient } from './state/context.ts';

/**
 * Fetches the pictures of all cards that may come up, and of others as soon as they are known. A card of a friend is
 * known from the moment it is taken off the deck, which is well before it is turned over.
 */
export function usePictures(board: Board | null, width: number | null): void {
  const { cards } = useMatchClient();
  const asked = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!board || width === null) return;
    if (!asked.current) forgetPictures();
    const known = Object.values(board.view.cards).flatMap(({ def }) => def ?? []);
    const before = asked.current ?? new Set();
    asked.current = new Set([...before, ...known, ...(cards ?? [])]);
    keepPictures(
      [...asked.current].filter((id) => !before.has(id)).flatMap((id) => findCard(id) ?? []),
      width,
    );
  }, [board, width, cards]);
}
