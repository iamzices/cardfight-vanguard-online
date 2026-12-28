import { type CSSProperties, type MouseEvent, type PointerEvent, useRef, useState } from 'react';
import { classes } from '../../ui/classes.ts';
import type { Board } from '../core/board.ts';
import { clamp } from '../core/frame.ts';
import { putAt } from '../modes/choices.ts';
import type { Q } from '../modes/types.ts';
import { useShownMatch } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import styles from './ArrangeRow.module.css';
import { PickCard } from './PickCard.tsx';

/** How many pixels a pointer has to travel before a press becomes a drag. */
const THRESHOLD = 8;

interface ArrangeRowProps {
  board: Board;
  prompt: Prompt;
  q: Q<'arrange'>;
  /** There is little room. */
  dense: boolean;
}

/** Cards to put in order: one is dragged to its place, or tapped, and then the place is. */
export function ArrangeRow({ board, prompt, q, dense }: ArrangeRowProps) {
  const match = useShownMatch();
  const { d, draft } = q;
  const { cards } = draft;
  const columns = Math.max(cards.length, dense ? 3 : 5);
  /** What is pressed, where, and from which place. */
  const press = useRef({ uid: -1, x: 0, from: 0, dragged: false });
  /** The card that follows the pointer, and how far along the row it is. */
  const [drag, setDrag] = useState<{ uid: number; x: number } | null>(null);

  const down = (e: PointerEvent, uid: number): void => {
    press.current = { uid, x: e.clientX, from: cards.indexOf(uid), dragged: false };
  };
  const move = (e: PointerEvent<HTMLElement>): void => {
    const { uid, x, from, dragged } = press.current;
    const row = e.currentTarget;
    const by = e.clientX - x;
    if (!e.buttons || uid < 0 || !prompt.live || (!dragged && Math.abs(by) < THRESHOLD)) return;
    if (!dragged) row.setPointerCapture(e.pointerId);
    press.current.dragged = true;
    const step = (row.clientWidth + Number.parseFloat(getComputedStyle(row).columnGap)) / columns;
    const along = clamp(from * step + by, 0, (cards.length - 1) * step);
    setDrag({ uid, x: along });
    const place = Math.round(along / step);
    if (cards[place] !== uid) match.move(putAt(q, uid, place));
  };
  const up = (): void => {
    press.current.uid = -1;
    setDrag(null);
  };
  /** The click that ends a drag means nothing more. */
  const click = (e: MouseEvent): void => {
    if (press.current.dragged) e.stopPropagation();
    press.current.dragged = false;
  };
  return (
    <div className={classes(styles.frame, dense && styles.dense)}>
      <div
        className={styles.row}
        style={{ '--n': columns } as CSSProperties}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={click}
      >
        {cards.map((_, place) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: places stay, whatever lies there
          <span key={place} className={`num ${styles.number}`}>
            {place === 0 ? 'Top' : place + 1}
          </span>
        ))}
        {/* Always in the same order for the browser, so that a card that makes room slides instead of jumping. */}
        {d.cards.map((uid) => {
          const place = cards.indexOf(uid);
          const isDragged = drag?.uid === uid;
          return (
            <span
              key={uid}
              className={classes(styles.card, isDragged && styles.dragged)}
              style={{ '--place': place, ...(isDragged && { translate: drag.x }) } as CSSProperties}
              onPointerDown={(e) => down(e, uid)}
            >
              <PickCard
                uid={uid}
                card={board.def(uid)}
                label={`${place + 1}: ${board.describe(uid)}`}
                mark={isDragged ? { look: 'chosen' } : prompt.marks.get(uid)}
                onPick={prompt.live ? () => match.tap(uid) : undefined}
              />
            </span>
          );
        })}
      </div>
    </div>
  );
}
