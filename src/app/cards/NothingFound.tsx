import { Button } from '../ui/Button.tsx';
import { Ring } from '../world/Ring.tsx';
import { CardBack } from './CardFace.tsx';
import styles from './NothingFound.module.css';

/** Instead of a list without cards: an empty circle with a card face down, and the way back. */
export function NothingFound({ what = 'cards', onClear }: { what?: string; onClear: () => void }) {
  return (
    <div className={styles.nothing}>
      <div className={styles.circle}>
        <Ring vanguard={null} state="dim" />
        <span className={styles.card}>
          <CardBack />
        </span>
      </div>
      <h2 className={styles.words}>No {what} found</h2>
      <Button onClick={onClear}>Clear</Button>
    </div>
  );
}
