import { findCard } from '#cards/pool.ts';
import type { Side } from '#engine';
import { CardFace } from '../../cards/CardFace.tsx';
import { classes } from '../../ui/classes.ts';
import { Emblem } from '../../world/Emblem.tsx';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import styles from './TurnBanner.module.css';

interface TurnBannerProps {
  frame: Frame;
  board: Board;
  side: Side;
  turn: number;
}

/** Whose turn begins: a blade in their colour cuts across the middle of the table, with their vanguard on it. */
export function TurnBanner({ frame, board, side, turn }: TurnBannerProps) {
  const mine = side === board.you;
  const { nation, name } = board.players[side];
  const vanguard = findCard(board.def(board.vanguard(side) ?? -1)?.id ?? '');
  return (
    <div
      className={classes(styles.banner, mine && styles.mine)}
      style={{ top: frame.cy }}
      data-nation={nation}
      aria-hidden="true"
    >
      <span className={styles.emblem}>
        <Emblem nation={nation} />
      </span>
      {vanguard && (
        <span className={styles.vanguard}>
          <CardFace card={vanguard} variant="art" />
        </span>
      )}
      <p className={styles.words}>
        <span>{mine ? 'Your turn' : name}</span>
        <span className={styles.turn}>
          <small className="label">Turn</small> {turn}
        </span>
      </p>
    </div>
  );
}
