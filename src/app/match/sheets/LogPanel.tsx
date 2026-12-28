import { useEffect, useRef } from 'react';
import { RulesText } from '../../cards/RulesText.tsx';
import { classes } from '../../ui/classes.ts';
import { CloseIcon } from '../../ui/icons.tsx';
import { abilityText } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import type { LogLine } from '../core/log.ts';
import { useMatchClient, useMatchState, useUi } from '../state/context.ts';
import styles from './LogPanel.module.css';

/** How far from the bottom still counts as being there: browsers scroll by fractions of a pixel. */
const NEARLY = 8;

/** Everything that has happened, newest at the bottom. Tapping a line shows its card. */
export function LogPanel({ frame }: { frame: Frame }) {
  const ui = useUi();
  const { players, you } = useMatchClient();
  const lines = useMatchState((s) => s.log);
  const list = useRef<HTMLOListElement>(null);
  /** Whoever has scrolled up to read is left alone. */
  const follows = useRef(true);
  const lastTop = useRef(0);
  const last = lines.at(-1)?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new line scrolls into view
  useEffect(() => {
    if (!follows.current) return;
    list.current!.scrollTo({ top: list.current!.scrollHeight });
    lastTop.current = list.current!.scrollTop;
  }, [last]);
  const { dock, portrait, width, height, stage } = frame;
  const place = portrait
    ? { left: 8, width: width - 16, top: stage.y - 4, height: dock.y - stage.y - 4 }
    : { left: dock.x, width: dock.w, top: 66, height: height - 66 - 150 };
  return (
    <section className={styles.log} style={place} data-panel aria-label="Log">
      <button
        type="button"
        className={styles.close}
        aria-label="Close the log"
        onClick={() => ui.setState({ panel: null })}
      >
        <CloseIcon />
      </button>
      <ol
        ref={list}
        className={styles.lines}
        // A line can arrive before the list has begun to move.
        onWheel={({ deltaY, ctrlKey, currentTarget }) => {
          if (deltaY < 0 && !ctrlKey && currentTarget.scrollTop > 0) follows.current = false;
        }}
        onScroll={({ currentTarget: { scrollTop, clientHeight, scrollHeight } }) => {
          // It has only followed a new line. Nobody has scrolled.
          if (scrollTop === lastTop.current) return;
          // Going up counts from the first pixel, or the next line would pull the list down again.
          const near = scrollTop < lastTop.current ? 1 : NEARLY;
          follows.current = scrollTop + clientHeight > scrollHeight - near;
          lastTop.current = scrollTop;
        }}
      >
        {lines.map((line) => (
          <li
            key={line.id}
            className={classes(styles[line.kind], line.side !== null && line.side !== you && styles.foe)}
            data-nation={line.side === null ? undefined : players[line.side].nation}
          >
            <Words line={line} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** What the line says, and the beginning of the ability it is about. */
function Words({ line: { text, def, ability } }: { line: LogLine }) {
  const ui = useUi();
  if (!def) return text;
  const rules = ability ? abilityText({ def, text: ability }) : null;
  return (
    <button
      type="button"
      data-read={def}
      data-ability={ability ?? undefined}
      onClick={() => ui.setState({ inspected: { def, ability } })}
    >
      {text}
      {rules && (
        <span className={styles.rules}>
          <RulesText text={rules} />
        </span>
      )}
    </button>
  );
}
