import type { CSSProperties, ReactNode } from 'react';
import type { Side } from '#engine';
import type { Board } from '../core/board.ts';
import styles from './Who.module.css';

/** A player's name with something beside it, and lit up below both the state the player is in, if there is one. */
export function Who({ board, side, children }: { board: Board; side: Side; children?: ReactNode }) {
  const { states } = board.view.sides[side];
  const [state, ...more] = states;
  const { name } = board.players[side];
  // As in `NamePlate`, with the letters set a little wider and only their lean beside them.
  const style = { '--ems': name.length * 0.51 + 0.2 } as CSSProperties;
  return (
    <span className={styles.who}>
      <span className={styles.line}>
        <span className={styles.name} style={style}>
          {name}
        </span>
        {children}
      </span>
      {state && (
        <span className={`label ${styles.states}`}>
          {state}
          {more.length > 0 && ` +${more.length}`}
        </span>
      )}
    </span>
  );
}
