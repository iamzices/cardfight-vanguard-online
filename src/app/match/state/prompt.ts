import { useMemo } from 'react';
import type { Board } from '../core/board.ts';
import type { Staging } from '../core/layout.ts';
import { modeFor, type Reading, readingFor, stagingDuring, stagingFor } from '../modes/index.ts';
import {
  type Ability,
  type Action,
  type Goal,
  isNamed,
  type Mark,
  type Q,
  type Threat,
} from '../modes/types.ts';
import { useMatchState, useUiState } from './context.ts';
import { isInTheWay } from './shownMatch.ts';

/** The open question, worked out into everything the screen needs to show for it. */
export interface Prompt {
  q: Q;
  /** Can be answered right now: nothing has been sent yet, and nothing has to be read first. */
  live: boolean;
  /** The question in words, for screen readers. */
  say: string;
  marks: ReadonlyMap<number, Mark>;
  /** Places that would do something if tapped. */
  goals: Goal[];
  actions: Action[];
  /** Abilities to choose from by their texts. */
  abilities: Ability[];
  /** Ability texts that belong to the question. */
  reading: Reading[];
  threat: Threat | null;
  /** So many buttons, or such a wide one, that a narrow screen has no room for anything beside them. */
  crowded: boolean;
  staging: Staging;
  dim: 'none' | 'soft' | 'strong';
}

const NO_MARKS: ReadonlyMap<number, Mark> = new Map();

export function usePrompt(board: Board | null): Prompt | null {
  const decision = useMatchState((s) => s.decision);
  const draft = useMatchState((s) => s.draft);
  const sent = useMatchState((s) => s.sent);
  const note = useMatchState((s) => (isInTheWay(s.notes[0]) ? s.notes[0] : undefined));
  const dragging = useUiState((s) => s.dragging);
  return useMemo(() => {
    if (!decision || !board) return null;
    const q: Q = { d: decision, draft, board };
    const mode = modeFor(q);
    const held = dragging ?? draft.held;
    const actions = mode.actions();
    const staging = stagingFor(q);
    const reading = readingFor(q);
    const asked: Prompt = {
      q,
      live: !sent && !note,
      say: mode.say(),
      marks: mode.marks(),
      goals: held === null ? mode.spots() : mode.goals(held),
      actions,
      abilities: mode.abilities(),
      // Something to read has a button of its own there.
      crowded: actions.length + reading.length > 1 || actions.some(({ note }) => note && isNamed(note)),
      reading,
      threat: mode.threat(),
      staging,
      dim: mode.dim(),
    };
    return note
      ? { ...asked, marks: NO_MARKS, goals: [], dim: 'none', staging: stagingDuring(staging) }
      : asked;
  }, [decision, draft, board, sent, note, dragging]);
}
