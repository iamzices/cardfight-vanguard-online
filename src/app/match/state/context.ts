/** Hands the match on screen to every component of the match screen, without passing it from one to the next. */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import type { MatchClient } from '#match/protocol.ts';
import type { Lights } from '../../fx/lights.ts';
import { useSettings } from '../../state/settings.ts';
import { Board } from '../core/board.ts';
import { hasGuardHelp, type MatchState, type ShownMatch } from './shownMatch.ts';
import type { Ui, UiState } from './ui.ts';

interface MatchContextValue {
  match: ShownMatch;
  ui: Ui;
  lights: Lights;
}
export const MatchContext = createContext<MatchContextValue | null>(null);

function useContextValue(): MatchContextValue {
  const value = useContext(MatchContext);
  if (!value) throw new Error('Used outside a match screen');
  return value;
}
export const useShownMatch = (): ShownMatch => useContextValue().match;
export const useMatchClient = (): MatchClient => useContextValue().match.client;
export const useUi = (): Ui => useContextValue().ui;
export const useLights = (): Lights => useContextValue().lights;
export const useMatchState = <T>(pick: (state: MatchState) => T): T =>
  useStore(useContextValue().match.store, pick);
export const useUiState = <T>(pick: (state: UiState) => T): T => useStore(useContextValue().ui, pick);

export function useGuardHelp(): boolean {
  const client = useMatchClient();
  return useSettings((s) => hasGuardHelp(s, client));
}

/** Answers that come sooner than this need no sign that somebody is thinking. */
const PATIENCE = 700;
/** The opponent has been deciding for a while, and nothing happens until they are done. */
export function useThinking(): boolean {
  const waiting = useMatchState((s) => s.waiting && s.moment === null && s.view?.winner === null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setLong(true), PATIENCE);
    return () => {
      clearTimeout(timer);
      setLong(false);
    };
  }, [waiting]);
  return waiting && long;
}

/** The table as it is shown right now. */
export function useBoard(): Board | null {
  const view = useMatchState((s) => s.view);
  const { players } = useMatchClient();
  return useMemo(() => view && new Board(view, players), [view, players]);
}
