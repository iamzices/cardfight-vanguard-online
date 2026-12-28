import { type CSSProperties, type ReactNode, useState } from 'react';
import { classes } from '../../ui/classes.ts';
import { HandIcon, WarningIcon } from '../../ui/icons.tsx';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import { guardSum, standing } from '../core/guard.ts';
import { guardTarget } from '../modes/battle.ts';
import { hasList } from '../modes/index.ts';
import { type Action, isAbout } from '../modes/types.ts';
import { LastingButton } from '../parts/LastingButton.tsx';
import { ReadingCard } from '../parts/ReadingCard.tsx';
import { TurnOrder } from '../parts/TurnOrder.tsx';
import { Who } from '../parts/Who.tsx';
import { useMatchState } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import type { Inspected } from '../state/ui.ts';
import { AbilityList } from './AbilityList.tsx';
import { Actions } from './Actions.tsx';
import styles from './Controls.module.css';
import { Meter } from './Meter.tsx';
import { OptionList } from './OptionList.tsx';
import { SuggestButton } from './SuggestButton.tsx';

interface ControlsProps {
  frame: Frame;
  board: Board;
  prompt: Prompt | null;
}

/** Screens lower than this, such as a phone held sideways, have room for a list or for a text, but not for both. */
const LOW = 480;

/**
 * The buttons for the open question, always in the same corner, with whatever the table itself cannot show:
 * the text of the ability that asks, and the sums of a defence.
 */
export function Controls({ frame, board, prompt }: ControlsProps) {
  const problem = useMatchState((s) => s.problem);
  // The tutorial says itself what is wanted, and what is best.
  const isTutorial = useMatchState((s) => s.notes.length > 0);
  const { dock, portrait, height } = frame;
  const shape = !portrait ? 'corner' : prompt?.staging.tucked ? 'sheet' : dock.h > 100 ? 'tall' : 'bar';
  const fixed = shape === 'bar' || shape === 'tall';
  const style: CSSProperties = {
    left: dock.x,
    width: dock.w,
    ...(fixed
      ? { top: dock.y, height: dock.h }
      : { bottom: portrait ? 6 : height - dock.y - dock.h, maxHeight: portrait ? height * 0.7 : dock.h }),
  };
  // What there is to choose from comes first. A button opens the text instead.
  const brief = prompt !== null && height < LOW && hasList(prompt.q) && prompt.reading.length > 0;
  // From the attack to the damage the sum stays where it is, and grows with what their checks bring.
  const sum = prompt ? null : standing(board);
  const resting = useResting(prompt, board);
  const extras =
    shape === 'bar'
      ? null
      : prompt
        ? extrasFor(brief ? { ...prompt, reading: [] } : prompt, portrait)
        : sum && <Meter sum={sum} />;
  return (
    <section
      ref={reportHeight}
      className={classes(styles.controls, styles[shape])}
      style={style}
      data-panel
      data-nation={board.players[board.you].nation}
      aria-label={prompt?.say ?? 'Waiting'}
    >
      {problem && (
        <p className={styles.problem} role="alert">
          <WarningIcon />
          {problem}
        </p>
      )}
      {extras && <div className={styles.panel}>{extras}</div>}
      <div className={classes(styles.row, sum !== null && styles.waiting)}>
        {shape === 'bar' && !prompt?.crowded && (
          <p className={styles.me}>
            <Who board={board} side={board.you}>
              <LastingButton board={board} side={board.you} className={styles.lasting} />
              <TurnOrder board={board} side={board.you}>
                <HandIcon title="Cards in your hand" />
                <b className="num">{board.mine.hand.length}</b>
              </TurnOrder>
            </Who>
          </p>
        )}
        {!isTutorial && prompt && isAbout(prompt.q, 'guard') && (
          <SuggestButton q={prompt.q} live={prompt.live} />
        )}
        {prompt && (
          <Actions
            actions={prompt.actions}
            live={prompt.live}
            slim={portrait}
            unread={extras && !brief ? null : unreadOf(prompt)}
          />
        )}
        {resting && (
          <div className={styles.resting}>
            <Actions actions={[resting]} live={false} slim={portrait} unread={null} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * The main button of your last question, while the answer to it is being shown in your own turn. The next question
 * hardly ever needs another one, so it only steps back for a moment and does not blink with everything you do.
 */
function useResting(prompt: Prompt | null, board: Board): Action | null {
  const [last, setLast] = useState<Prompt | null>(null);
  if (prompt && prompt !== last) setLast(prompt);
  const main = last?.actions.find((action) => action.look === 'main');
  return !prompt && board.yourTurn && board.view.winner === null && main ? main : null;
}

/** Trays end where this panel begins, so its height is made known to the rest of the screen. */
function reportHeight(el: HTMLElement | null): (() => void) | undefined {
  const screen = el?.closest<HTMLElement>('[data-screen]');
  if (!el || !screen) return;
  const watcher = new ResizeObserver(() => screen.style.setProperty('--dock-height', `${el.offsetHeight}px`));
  watcher.observe(el);
  return () => watcher.disconnect();
}

/** The card that asks, or the one that was picked up or tapped last, until it has found its place. */
function unreadOf({ q: { d, draft, board }, reading: [asking] }: Prompt): Inspected | null {
  if (asking) return { def: asking.def, ability: asking.text };
  const uid = d.kind === 'mulligan' ? draft.cards.at(-1) : draft.held;
  const def = uid == null || draft.aim !== null ? undefined : board.def(uid)?.id;
  return uid != null && def ? { uid, def } : null;
}

/** The slim bar on a phone has no room for these; there a button opens the card instead. */
function extrasFor({ q, live, reading, abilities }: Prompt, portrait: boolean): ReactNode {
  if (isAbout(q, 'guard') && q.draft.held === null)
    return <Meter sum={guardSum(q.d, q.board, q.draft.cards, guardTarget(q))} />;
  // Whatever else is asked is answered on the table or from a tray.
  if (!reading.length && !hasList(q)) return null;
  const { held } = q.draft;
  // The card that was picked up shines on the table, unless it lies in a zone that is only a number on a narrow screen.
  const isInSight = held !== null && (!portrait || q.board.isOnField(held));
  return (
    <>
      {reading.map((r) => (
        <ReadingCard key={`${r.def} ${r.text}`} reading={r} />
      ))}
      {isAbout(q, 'option') && <OptionList q={q} live={live} />}
      {abilities.length > 0 && <AbilityList abilities={abilities} live={live} pictured={!isInSight} />}
    </>
  );
}
