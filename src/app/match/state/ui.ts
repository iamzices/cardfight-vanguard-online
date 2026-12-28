/** What the interface itself remembers: what is looked at, opened or dragged. None of it matters to the match. */
import { createStore } from 'zustand/vanilla';
import type { Side, Zone } from '#engine';

/** A card shown large. The table knows more about it when `uid` is given. */
export interface Inspected {
  def: string;
  uid?: number;
  /** Ability to point out, counting from 1. */
  ability?: number | null;
}

/** A pile whose cards are being looked at. With `unit`, those that lie beneath that unit. */
export interface Pile {
  side: Side;
  zone: Zone;
  unit?: number;
}

export interface UiState {
  /** Hand card under the pointer or finger. */
  focus: number | null;
  /** Card the mouse rests on, shown at the side. */
  hovered: Inspected | null;
  /** Card opened on purpose, shown on top of everything. */
  inspected: Inspected | null;
  pile: Pile | null;
  /** Player whose lasting effects are being read. */
  player: Side | null;
  /** Card being dragged, and the place it would land on. */
  dragging: number | null;
  over: string | null;
  panel: 'log' | 'menu' | 'glossary' | null;
  /** The tray is folded away to look at the table. */
  peeking: boolean;
}

export const createUi = () =>
  createStore<UiState>(() => ({
    focus: null,
    hovered: null,
    inspected: null,
    pile: null,
    player: null,
    dragging: null,
    over: null,
    panel: null,
    peeking: false,
  }));
export type Ui = ReturnType<typeof createUi>;
