import { type CSSProperties, memo } from 'react';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { Ring } from '../../world/Ring.tsx';
import type { Board } from '../core/board.ts';
import type { Layout } from '../core/layout.ts';
import { CIRCLE_NAMES } from '../core/words.ts';
import { type Goal, targetKey } from '../modes/types.ts';
import { SignIcon } from '../parts/SignIcon.tsx';
import { useMatchState, useUiState } from '../state/context.ts';
import styles from './Goals.module.css';

interface GoalsProps {
  goals: Goal[];
  layout: Layout;
  board: Board;
}

/** Where the card in hand can go: its circle lights up, with a sign and a number for what would happen there. */
export const Goals = memo(function Goals({ goals, layout, board }: GoalsProps) {
  const over = useUiState((s) => s.over);
  const aim = useMatchState((s) => s.draft.aim);
  const dragging = useUiState((s) => s.dragging !== null);
  const attacks = useMatchState((s) => s.decision?.kind === 'battle');
  const { frame } = layout;
  return goals.map(({ at, sign, note, tone, say }) => {
    const key = targetKey(at);
    const picked = over === key || aim === key;
    if (at.on === 'circle') {
      const { x, y, d } = layout.circles.find((c) => c.side === at.side && c.circle === at.circle)!;
      const resident = board.unitAt(at.side, at.circle);
      const mine = at.side === board.you;
      const where =
        resident !== null && board.def(resident)
          ? board.describe(resident)
          : `${mine ? 'your' : 'opposing'} ${CIRCLE_NAMES[at.circle]}`;
      const box = { width: d, height: d, transform: `translate(${x - d / 2}px, ${y - d / 2}px)` };
      return (
        <div key={key} className={styles.pair} data-nation={board.players[at.side].nation}>
          <div className={styles.ring} style={box}>
            <div className={picked ? '' : styles.beckon}>
              <Ring
                vanguard={at.circle === 'V' ? board.players[at.side].nation : undefined}
                state={picked ? 'chosen' : attacks ? 'target' : 'usable'}
              />
            </div>
          </div>
          <button
            type="button"
            className={styles.goal}
            data-goal={key}
            data-uid={resident ?? undefined}
            aria-label={`${say}: ${where}`}
            style={box}
          >
            <Note
              sign={sign}
              note={note}
              tone={tone}
              big={picked}
              // Off the number a unit already has, which lies towards its owner, and off the signs of a resting one.
              shift={resident === null ? 0 : (mine && !board.card(resident)?.rest ? -0.3 : 0.3) * frame.h}
            />
          </button>
        </div>
      );
    }
    // Areas only matter while a card is on its way there; tapping has its own button.
    if (!dragging) return null;
    const w = 3 * frame.col;
    const h = at.on === 'guard' ? frame.band + frame.h * 0.5 : frame.band + frame.h * 2.1;
    return (
      <div
        key={key}
        className={classes(styles.area, picked && styles.over)}
        style={{ width: w, height: h, transform: `translate(${frame.cx - w / 2}px, ${frame.cy - h / 2}px)` }}
      >
        <Note sign={sign} note={note} tone={tone} big={picked} />
      </div>
    );
  });
});

interface NoteProps extends Pick<Goal, 'sign' | 'note' | 'tone'> {
  big: boolean;
  shift?: number;
}

function Note({ sign, note, tone, big, shift = 0 }: NoteProps) {
  if (!sign && !note) return null;
  return (
    <span
      className={classes(styles.note, big && styles.big)}
      style={{ '--shift': `${Math.round(shift)}px` } as CSSProperties}
    >
      <NumberPlate
        kind={sign === 'shield' ? 'defence' : tone === 'bad' && sign ? 'attack' : 'shield'}
        change={note && tone ? (tone === 'good' ? 'up' : 'down') : undefined}
        className={note ? '' : styles.bare}
      >
        {sign && <SignIcon sign={sign} />}
        {note}
      </NumberPlate>
    </span>
  );
}
