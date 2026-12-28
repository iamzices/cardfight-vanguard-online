import type { Side } from '#engine';
import { classes } from '../../ui/classes.ts';
import { count } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import { useUi } from '../state/context.ts';
import styles from './LastingButton.module.css';

interface LastingButtonProps {
  board: Board;
  side: Side;
  className?: string;
}

/** How many effects last for a player, where there is no room to show them. Opens them, and the player's states. */
export function LastingButton({ board, side, className }: LastingButtonProps) {
  const ui = useUi();
  const { effects, states } = board.view.sides[side];
  const n = effects.length;
  if (!n && !states.length) return null;
  return (
    <button
      type="button"
      className={classes(styles.button, className)}
      aria-label={[...states, n && count(n, 'lasting effect')].filter(Boolean).join(', ')}
      data-panel
      onClick={() => ui.setState({ player: side })}
    >
      <span className={`num ${styles.count}`}>{n + states.length}</span>
    </button>
  );
}
