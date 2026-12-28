import { Dialog } from '../../ui/Dialog.tsx';
import type { Board } from '../core/board.ts';
import { ReadingCard } from '../parts/ReadingCard.tsx';
import { useUi, useUiState } from '../state/context.ts';
import styles from './PlayerSheet.module.css';

/** Everything that holds for one player, with the text that says so. */
export function PlayerSheet({ board }: { board: Board }) {
  const ui = useUi();
  const side = useUiState((s) => s.player);
  const { states, effects } = board.view.sides[side ?? board.you];
  return (
    <Dialog
      open={side !== null}
      onClose={() => ui.setState({ player: null })}
      title={board.players[side ?? board.you].name}
    >
      {states.length > 0 && (
        <p className={styles.states}>
          {states.map((state) => (
            <span key={state} className="label">
              {state}
            </span>
          ))}
        </p>
      )}
      {effects.map(({ def, text }) => (
        <ReadingCard key={`${def} ${text}`} reading={{ def, text }} />
      ))}
    </Dialog>
  );
}
