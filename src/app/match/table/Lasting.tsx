import type { CSSProperties } from 'react';
import { findCard } from '#cards/pool.ts';
import type { Side } from '#engine';
import { CardFace } from '../../cards/CardFace.tsx';
import { classes } from '../../ui/classes.ts';
import type { Board } from '../core/board.ts';
import type { Frame, Rect } from '../core/frame.ts';
import { useUi } from '../state/context.ts';
import styles from './Lasting.module.css';

const VISIBLE = 3;

/** What holds for each player as a whole, shown by the cards that say so. */
export function Lasting({ frame, board }: { frame: Frame; board: Board }) {
  if (!frame.lasting) return null;
  return (
    <>
      <Row board={board} side={board.foe} frame={frame} place={frame.lasting.foe} />
      <Row board={board} side={board.you} frame={frame} place={frame.lasting.mine} />
    </>
  );
}

interface RowProps {
  board: Board;
  side: Side;
  frame: Frame;
  place: Rect;
}
function Row({ board, side, frame, place }: RowProps) {
  const ui = useUi();
  const { effects } = board.view.sides[side];
  const upwards = side === board.you;
  if (!effects.length) return null;
  // So that the row stays quiet, the rest is only counted.
  const more = effects.length - VISIBLE;
  const from = upwards ? { bottom: frame.height - place.y - place.h } : { top: place.y };
  const height = { '--height': `${place.h}px` } as CSSProperties;
  return (
    <div
      className={classes(styles.row, upwards && styles.upwards)}
      style={{ left: place.x, width: place.w, ...from, ...height }}
      data-nation={board.players[side].nation}
      data-panel
    >
      {effects.slice(0, VISIBLE).map(({ def, text }) => {
        const card = findCard(def);
        const item = { def, ability: text };
        return (
          card && (
            <button
              key={`${def} ${text}`}
              type="button"
              className={styles.card}
              aria-label={`${card.name}, lasting effect`}
              data-read={def}
              data-ability={text ?? undefined}
              onClick={() => ui.setState({ inspected: item, hovered: null })}
            >
              <CardFace card={card} variant="unit" />
            </button>
          )
        );
      })}
      {more > 0 && (
        <button
          type="button"
          className={`num ${styles.more}`}
          aria-label="All lasting effects"
          onClick={() => ui.setState({ player: side })}
        >
          +{more}
        </button>
      )}
    </div>
  );
}
