import { Button } from '../../ui/Button.tsx';
import type { Board } from '../core/board.ts';
import { focusButton } from '../input/stops.ts';
import { useMatchClient, useMatchState } from '../state/context.ts';
import styles from './Status.module.css';

/** What a player can do now, and its name on the button. */
export interface Way {
  label: string;
  run: () => void;
}
interface StatusProps {
  board: Board | null;
  onLeave: () => void;
  rescue?: Way;
}

/** The state of the connection, whenever it is anything but fine. */
export function Status({ board, onLeave, rescue }: StatusProps) {
  const { mode, farewell } = useMatchClient();
  const status = useMatchState((s) => s.status);
  const over = useMatchState((s) => s.view != null && s.view.winner !== null);
  // Once somebody has won, only a room that is lost for good is still worth a word: nobody can play again in it.
  if (status === 'live' || (over && !farewell)) return null;
  if (status === 'closed') {
    const why =
      mode === 'friend'
        ? (farewell ?? 'The match is no longer available.')
        : board
          ? 'The match was interrupted.'
          : 'The match could not be loaded. Check your connection or reload the page.';
    return <BrokenOff why={why} onLeave={onLeave} rescue={rescue} />;
  }
  const friend = board ? board.players[board.foe].name : 'Friend';
  return (
    <div className={styles.status} role="status" data-panel>
      <span className={styles.dot} />
      {status === 'away' ? `${friend} is away` : `Reconnecting to ${friend}`}
    </div>
  );
}

/** Nothing on the table can be answered any more, so this lies over all of it. */
function BrokenOff({ why, onLeave, rescue }: Omit<StatusProps, 'board'> & { why: string }) {
  return (
    <div className={styles.layer} data-panel>
      <div className={styles.broken} role="alertdialog" aria-modal="true" aria-label={why}>
        <p>{why}</p>
        <div ref={focusButton} className={styles.ways}>
          {rescue && (
            <Button look="primary" onClick={() => rescue.run()}>
              {rescue.label}
            </Button>
          )}
          <Button onClick={onLeave}>Leave</Button>
        </div>
      </div>
    </div>
  );
}
