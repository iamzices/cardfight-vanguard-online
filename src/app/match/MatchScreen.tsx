import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import type { Friend } from '#match/friends/room.ts';
import type { MatchClient } from '#match/protocol.ts';
import { Lights } from '../fx/lights.ts';
import { Title } from '../page/Title.tsx';
import { useSettings } from '../state/settings.ts';
import { Leaving } from '../ui/Leaving.tsx';
import { isCalm } from '../ui/motion.ts';
import { Controls } from './controls/Controls.tsx';
import { CUES } from './core/cues.ts';
import { standing } from './core/guard.ts';
import { AT_REST, type Layout, layout as layOut } from './core/layout.ts';
import { Announcer } from './effects/Announcer.tsx';
import { Effects } from './effects/Effects.tsx';
import { FaceOff } from './effects/FaceOff.tsx';
import { Light } from './effects/Light.tsx';
import { useCamera } from './effects/useCamera.ts';
import { useSounds } from './effects/useSounds.ts';
import { useTempo } from './effects/useTempo.ts';
import { useKeys } from './input/useKeys.ts';
import { usePointer } from './input/usePointer.ts';
import styles from './MatchScreen.module.css';
import { trayFor } from './modes/index.ts';
import { Notes } from './notes/Notes.tsx';
import { Ending } from './sheets/Ending.tsx';
import { Inspector } from './sheets/Inspector.tsx';
import { LogPanel } from './sheets/LogPanel.tsx';
import { Menu } from './sheets/Menu.tsx';
import { PileSheet } from './sheets/PileSheet.tsx';
import { PlayerSheet } from './sheets/PlayerSheet.tsx';
import { Status, type Way } from './sheets/Status.tsx';
import { Tray } from './sheets/Tray.tsx';
import {
  MatchContext,
  useBoard,
  useMatchClient,
  useMatchState,
  useShownMatch,
  useUi,
  useUiState,
} from './state/context.ts';
import { usePrompt } from './state/prompt.ts';
import { ShownMatch } from './state/shownMatch.ts';
import { createUi } from './state/ui.ts';
import { Arrow } from './table/Arrow.tsx';
import { Attacks } from './table/Attacks.tsx';
import { Ground } from './table/Ground.tsx';
import { Lasting } from './table/Lasting.tsx';
import type { Mover } from './table/mover.ts';
import { Players } from './table/Players.tsx';
import { Rail } from './table/Rail.tsx';
import { Table } from './table/Table.tsx';
import { usePictures } from './usePictures.ts';
import { useSize } from './useSize.ts';

interface MatchScreenProps {
  client: MatchClient;
  /** The player has decided to go. */
  onLeave(): void;
  /** Somebody has won, as far as it has been shown. */
  onOver?(won: boolean): void;
  /** After a won tutorial: on to the first real match. */
  onNext?: Way;
  /** On to a match with a deck still to be chosen. */
  onChoose?: () => void;
  onRematch?: () => void;
  /** Against a friend: how far the two of you are with playing again. */
  friend?: Friend;
  /** What helps if the match breaks off. Leaving is always possible. */
  rescue?: Way;
}

/** The match: a table for two, and everything needed to play on it. */
export function MatchScreen(props: MatchScreenProps) {
  const { client } = props;
  const [value] = useState(() => {
    const match = new ShownMatch(client);
    const tempo = (): number => useSettings.getState().speed * match.store.getState().haste;
    return { match, ui: createUi(), lights: new Lights(tempo) };
  });
  // A new match begins with the two decks facing each other. Behind them the table is made ready.
  const [stage, setStage] = useState<'facing' | 'parting' | 'table'>(
    client.fresh && !isCalm() ? 'facing' : 'table',
  );
  const begun = stage !== 'facing';
  useEffect(() => (begun ? value.match.start() : undefined), [value, begun]);
  return (
    <MatchContext value={value}>
      <Screen {...props}>
        {stage !== 'table' && (
          <FaceOff onBegin={() => setStage('parting')} onDone={() => setStage('table')} />
        )}
      </Screen>
    </MatchContext>
  );
}

interface ScreenProps extends MatchScreenProps {
  /** Lies over the table for as long as it is there. */
  children: ReactNode;
}

/** The cues for styles, as `--at-ride` and so on. */
const BEATS = Object.fromEntries(Object.entries(CUES).map(([name, ms]) => [`--at-${name}`, `${ms}ms`]));

function Screen(props: ScreenProps) {
  const { children, onLeave, onOver, onNext, onChoose, onRematch, friend, rescue } = props;
  const { players, you, mode } = useMatchClient();
  const match = useShownMatch();
  const ui = useUi();
  const root = useRef<HTMLElement>(null);
  const aimer = useRef<HTMLDivElement>(null);
  const latest = useRef<Layout | null>(null);
  const [movers] = useState(() => new Map<number, Mover>());
  const size = useSize(root);
  const board = useBoard();
  const prompt = usePrompt(board);
  const moment = useMatchState((s) => s.moment);
  const logOpen = useUiState((s) => s.panel === 'log');
  const speed = useSettings((s) => s.speed);

  const staging = prompt?.staging ?? AT_REST;
  // As long as you are being attacked the table leaves room for the sum, whoever is asked something meanwhile.
  const attacked = board !== null && standing(board) !== null;
  const layout = useMemo(
    () =>
      board && size
        ? layOut(board.view, size, {
            ...staging,
            tall: staging.tall || attacked,
            feature: moment?.feature ?? [],
            featureSide: moment?.featureSide ?? null,
            above: moment?.above ?? null,
            forward: moment?.forward ?? [],
            // Before the first turn your own vanguard lies face down as well.
            concealed: moment?.concealed ?? (board.view.turn === 0 ? board.vanguard(board.you) : null),
          })
        : null,
    [board, size, staging, attacked, moment],
  );
  useEffect(() => {
    latest.current = layout;
  }, [layout]);
  usePictures(board, layout?.frame.w ?? null);
  const winner = useMatchState((s) => s.view?.winner ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a match ends once
  useEffect(() => {
    if (winner !== null) onOver?.(winner === you);
  }, [winner]);
  usePointer({ root, arrow: aimer, layout: latest, movers, match, ui });
  useKeys(root, match, ui);
  useCamera(root, layout);
  useTempo(root);
  useSounds();

  const laidOut = prompt && trayFor(prompt.q);
  return (
    <main
      ref={root}
      className={styles.screen}
      style={{ '--pace': 1 / speed, ...BEATS } as CSSProperties}
      data-screen
      data-nation={players[you].nation}
    >
      <Title tab={mode === 'lesson' ? 'Tutorial' : 'Match'} hidden />
      {layout && board && (
        <>
          <Ground frame={layout.frame} board={board} />
          <Rail frame={layout.frame} board={board} />
          <Table layout={layout} board={board} prompt={prompt} movers={movers} />
          <Attacks layout={layout} board={board} />
          <Arrow ref={aimer} free />
          <Players frame={layout.frame} board={board} />
          <Lasting frame={layout.frame} board={board} />
          <Light layout={layout} board={board} />
          <Effects layout={layout} board={board} movers={movers} />
          <Controls frame={layout.frame} board={board} prompt={prompt} />
          <Leaving>
            {laidOut && (
              <Tray key={prompt.q.d.id} frame={layout.frame} board={board} prompt={prompt} uids={laidOut} />
            )}
          </Leaving>
          <Leaving>{logOpen && <LogPanel frame={layout.frame} />}</Leaving>
          <Menu frame={layout.frame} onLeave={onLeave} />
          <PileSheet frame={layout.frame} board={board} prompt={prompt} />
          <PlayerSheet board={board} />
          <Inspector board={board} frame={layout.frame} />
          <Notes layout={layout} board={board} prompt={prompt} />
          <Ending board={board} {...{ onLeave, onNext, onChoose, onRematch, friend }} />
        </>
      )}
      {children}
      <Status board={board} onLeave={onLeave} rescue={rescue} />
      <Announcer board={board} prompt={prompt} />
    </main>
  );
}
