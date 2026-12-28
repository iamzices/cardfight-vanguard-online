import { type CSSProperties, useEffect, useId, useRef } from 'react';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { capital } from '../../ui/text.ts';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import { hidesHand } from '../core/layout.ts';
import { ZONE_NAMES } from '../core/words.ts';
import { focusButton } from '../input/stops.ts';
import { isAbout } from '../modes/types.ts';
import { useShownMatch, useUi, useUiState } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import { ArrangeRow } from './ArrangeRow.tsx';
import { PickGrid } from './PickGrid.tsx';
import styles from './Tray.module.css';

interface TrayProps {
  frame: Frame;
  board: Board;
  prompt: Prompt;
  /** What lies in it. */
  uids: number[];
}

/** Cards that are not in plain sight, laid out large enough to recognise: to choose from, or to put in order. */
export function Tray({ frame, board, prompt, uids }: TrayProps) {
  const match = useShownMatch();
  const ui = useUi();
  const peeking = useUiState((s) => s.peeking);
  const tray = useRef<HTMLElement>(null);
  const title = useId();

  // Cards start their way from where they lie here, not from the pile they came out of.
  useEffect(() => {
    match.beforeAnswer = () => {
      const root = tray.current?.closest<HTMLElement>('[data-screen]')?.getBoundingClientRect();
      if (!root || !tray.current) return;
      for (const el of tray.current.querySelectorAll<HTMLElement>('[data-pick]')) {
        const { left, top, width, height } = el.getBoundingClientRect();
        const pose = { x: left - root.left + width / 2, y: top - root.top + height / 2, w: width, r: 0 };
        match.origins.set(Number(el.dataset.pick), pose);
      }
    };
    return () => {
      match.beforeAnswer = null;
      ui.setState({ peeking: false });
    };
  }, [match, ui]);

  const { stage, hand, portrait, height } = frame;
  if (peeking)
    return (
      <div ref={focusButton} className={styles.folded} style={{ left: frame.cx, top: stage.y }} data-panel>
        <Button look="primary" onClick={() => ui.setState({ peeking: false })}>
          Cards
        </Button>
      </div>
    );
  // Where it takes the place of the hand it is as wide as that.
  const whole = hidesHand(frame, prompt.staging);
  const { x, w } = whole ? hand : stage;
  const { q } = prompt;
  const zones = new Set(uids.map((uid) => board.zone(uid)));
  return (
    <section
      ref={tray}
      className={classes(styles.tray, portrait && styles.tall)}
      style={
        {
          left: x,
          width: w,
          top: stage.y,
          '--top': `${stage.y}px`,
          ...(!portrait && { maxHeight: whole ? height - stage.y - 20 : stage.h }),
        } as CSSProperties
      }
      data-panel
      aria-labelledby={title}
    >
      <header className={styles.header}>
        <h2 id={title} className={styles.title}>
          {[...zones].map((zone) => capital(ZONE_NAMES[zone])).join(' / ')}
          <NumberPlate kind="shield" className={styles.count}>
            {uids.length}
          </NumberPlate>
        </h2>
        <Button size="s" onClick={() => ui.setState({ peeking: true })}>
          Table
        </Button>
      </header>
      {isAbout(q, 'cards') && <PickGrid board={board} prompt={prompt} q={q} dense={portrait} />}
      {isAbout(q, 'arrange') && <ArrangeRow board={board} prompt={prompt} q={q} dense={portrait} />}
    </section>
  );
}
