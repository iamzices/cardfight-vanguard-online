import type { ReactNode } from 'react';
import type { Side } from '#engine';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import type { Board } from '../core/board.ts';
import styles from './TurnOrder.module.css';

interface TurnOrderProps {
  board: Board;
  side: Side;
  className?: string;
  /** What stands in the same place for the rest of the match. */
  children?: ReactNode;
}

/** Who goes first, to be known while the opening hands are chosen. The turns themselves show it from then on. */
export function TurnOrder({ board, side, className, children }: TurnOrderProps) {
  const { phase, first, sides } = board.view;
  // No hands are drawn before it is decided.
  const decided = sides.some(({ hand }) => hand.length > 0);
  if (phase !== 'setup' || !decided) return children;
  return (
    <NumberPlate kind="shield" className={classes(styles.order, className)}>
      {side === first ? '1st' : '2nd'}
    </NumberPlate>
  );
}
