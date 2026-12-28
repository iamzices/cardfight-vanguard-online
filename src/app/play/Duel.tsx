import type { ReactNode } from 'react';
import type { Nation } from '#engine/types.ts';
import { FittedName } from '../cards/FittedName.tsx';
import { Page } from '../page/Page.tsx';
import type { Route } from '../state/router.ts';
import { classes } from '../ui/classes.ts';
import { SwapIcon } from '../ui/icons.tsx';
import { Backdrop } from '../world/Backdrop.tsx';
import { Ring } from '../world/Ring.tsx';
import styles from './Duel.module.css';

interface DuelProps {
  nation: Nation;
  title: string;
  /** As in `Page`. */
  back: Route;
  /** The seats of the opponent and the player, as they will face each other in the match. */
  far: ReactNode;
  near: ReactNode;
  children: ReactNode;
}

/** Two players facing each other, with a panel beside them for whatever has to be settled first. */
export function Duel({ nation, title, back, far, near, children }: DuelProps) {
  return (
    <Page nation={nation} title={title} back={back} className={styles.duel}>
      <div className={styles.table}>
        {far}
        {near}
        <span className={styles.versus} aria-hidden="true">
          VS
        </span>
      </div>
      <div className={styles.panel}>{children}</div>
    </Page>
  );
}

interface SeatProps {
  side: 'far' | 'near';
  who: string;
  /** `null` while anybody and anything may come. */
  nation: Nation | null;
  card: ReactNode;
  /** The deck, or what is known about it. */
  name: string;
  /** Lets the player choose another deck for this seat. */
  onChange?: () => void;
  /** It is too late for another deck. */
  settled?: boolean;
}

/** Lights a seat in the blue of the cards' backs while nobody knows its nation. */
const UNKNOWN: Nation = 'brandt-gate';

/** One player's half: the deck's cover standing in its circle, and its name plate. */
export function Seat({ side, who, nation, card, name, onChange, settled = false }: SeatProps) {
  const names = (
    <>
      <span className={`${styles.who} label`}>{who}</span>
      <FittedName of={{ name, nation: nation ?? UNKNOWN }} size="l" />
    </>
  );
  return (
    <section className={classes(styles.seat, styles[side])} data-nation={nation ?? UNKNOWN} aria-label={who}>
      <div className={styles.light}>
        <Backdrop nation={nation} variant="ground" />
      </div>
      <div className={styles.stand}>
        <span className={styles.ring}>
          <Ring vanguard={nation} state="usable" />
        </span>
        {onChange ? (
          // For the pointer alone. The keyboard has the name beside it.
          <button
            type="button"
            className={styles.card}
            tabIndex={-1}
            aria-label="Change deck"
            disabled={settled}
            onClick={onChange}
          >
            {card}
          </button>
        ) : (
          <div className={styles.card}>{card}</div>
        )}
      </div>
      {onChange ? (
        <button type="button" className={styles.names} disabled={settled} onClick={onChange}>
          {names}
          {!settled && <SwapIcon className={styles.swap} title="Change deck" />}
        </button>
      ) : (
        <div className={styles.names}>{names}</div>
      )}
    </section>
  );
}
