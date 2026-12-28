import type { Side } from '#engine';
import { classes } from '../../ui/classes.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { Embers } from '../../world/Embers.tsx';
import { Emblem } from '../../world/Emblem.tsx';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import styles from './Ground.module.css';

/**
 * Two playmats that meet in the middle: yours in your nation's light, the other turned towards your opponent. Whoever's
 * turn it is has the light, and something always moves in it.
 */
export function Ground({ frame, board }: { frame: Frame; board: Board }) {
  // Both halves are as tall as the screen and only slide, so moving the line between them costs nothing.
  return (
    <div className={styles.ground} aria-hidden="true">
      <div className={styles.half} style={{ transform: `translateY(${frame.cy - frame.height}px)` }}>
        <div className={styles.turned}>
          <Half frame={frame} board={board} side={board.foe} />
        </div>
      </div>
      <div className={styles.half} style={{ transform: `translateY(${frame.cy}px)` }}>
        <div className={styles.near}>
          <Half frame={frame} board={board} side={board.you} />
        </div>
        <div className={styles.seam} />
      </div>
    </div>
  );
}

/** One side of the table as its own player sees it, with the middle of the table at the top. */
function Half({ frame, board, side }: { frame: Frame; board: Board; side: Side }) {
  const { nation } = board.players[side];
  const { damage, loseAt } = board.view.sides[side];
  const active = board.view.active === side;
  const height = side === board.you ? frame.height - frame.cy : frame.cy;
  return (
    <div className={styles.side} style={{ height }} data-nation={nation}>
      <div className={active ? styles.lit : ''}>
        <Backdrop variant="ground" nation={nation} />
      </div>
      {frame.mat && (
        <>
          <span className={styles.emblem} style={{ right: frame.cx + frame.mat.w / 2 + 24 }}>
            <Emblem nation={nation} />
          </span>
          <div
            className={styles.mat}
            style={{ left: frame.cx, top: frame.mat.gap, width: frame.mat.w, height: frame.mat.h }}
          />
        </>
      )}
      {active && <Embers />}
      <div className={classes(styles.evening, !active && styles.dark)} />
      <div className={classes(styles.peril, damage.length >= loseAt - 1 && styles.last)} />
    </div>
  );
}
