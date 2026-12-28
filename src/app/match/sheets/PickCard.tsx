import { type PointerEvent, useRef } from 'react';
import type { CardDef } from '#engine';
import { CardBack, CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { LONG_PRESS } from '../core/presses.ts';
import type { Mark } from '../modes/types.ts';
import { SignIcon } from '../parts/SignIcon.tsx';
import { useUi } from '../state/context.ts';
import styles from './PickCard.module.css';

interface PickCardProps {
  uid: number;
  card: CardDef | undefined;
  label: string;
  mark?: Mark;
  /** Lies face down on the table, although you may know what it is. */
  turned?: boolean;
  /** Where it comes from, if that is not the same for all of them. */
  zone?: string;
  /** How many copies this one stands for. */
  copies?: number;
  /** Only on show. */
  faded?: boolean;
  onPick?: () => void;
}

/** A card in a list: tap to choose it, hold or right-click to read it. */
export function PickCard({ uid, card, label, mark, turned, zone, copies = 1, faded, onPick }: PickCardProps) {
  const ui = useUi();
  const press = useRef({ timer: 0, x: 0, y: 0, read: false });
  const read = (): void => {
    press.current.read = true;
    if (card) ui.setState({ inspected: { uid, def: card.id }, hovered: null });
  };
  const down = (e: PointerEvent): void => {
    press.current = { timer: 0, x: e.clientX, y: e.clientY, read: false };
    if (e.pointerType !== 'mouse') press.current.timer = window.setTimeout(read, LONG_PRESS);
  };
  const stop = (): void => clearTimeout(press.current.timer);
  const move = (e: PointerEvent): void => {
    const { x, y } = press.current;
    if (Math.hypot(e.clientX - x, e.clientY - y) > 8) stop();
  };
  const chosen = mark?.look === 'chosen';
  return (
    <button
      type="button"
      className={classes(
        styles.pick,
        chosen && styles.chosen,
        faded && styles.faded,
        mark?.weak && styles.weak,
      )}
      data-pick={uid}
      aria-label={label}
      aria-pressed={onPick && mark ? chosen : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      // Otherwise the click that follows a touch would hit the card just opened, and close it.
      onTouchEnd={(e) => press.current.read && e.preventDefault()}
      onPointerLeave={stop}
      onContextMenu={(e) => {
        e.preventDefault();
        read();
      }}
      onClick={() => {
        if (press.current.read) press.current.read = false;
        else if (onPick) onPick();
        else read();
      }}
    >
      {card ? <CardFace card={card} variant="unit" /> : <CardBack />}
      {turned && (
        <span className={styles.turned}>
          <CardBack />
        </span>
      )}
      {(zone || copies > 1) && (
        <NumberPlate kind="shield" className={classes(styles.plate, zone && styles.zone)}>
          {zone}
          {copies > 1 && ` ×${copies}`}
        </NumberPlate>
      )}
      {mark?.sign && (
        <span className={classes(styles.sign, mark.sign === 'drop' && styles.drop)}>
          <SignIcon sign={mark.sign} />
        </span>
      )}
    </button>
  );
}
