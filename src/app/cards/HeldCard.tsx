import { useEffect, useRef } from 'react';
import type { CardDef } from '#engine/types.ts';
import { EASE_OUT, isCalm } from '../ui/motion.ts';
import { useLean } from '../ui/useLean.ts';
import { areSheets } from '../ui/useMedia.ts';
import { printOf } from './art.ts';
import { CardFace } from './CardFace.tsx';
import styles from './HeldCard.module.css';

interface HeldCardProps {
  card: CardDef;
  /** Which card on the table it is. Without it, the card is looked for among those in view. */
  uid?: number;
}

/**
 * A card held up to be read. A dialog opens with it coming out of the place where it was small, and closes with it
 * going back there. It leans towards the pointer and catches the light, as a card does in the hand.
 */
export function HeldCard({ card, uid }: HeldCardProps) {
  const place = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shown = useRef({ card, uid });
  useEffect(() => {
    shown.current = { card, uid };
  });
  useLean(body, { touched: true });
  useEffect(() => {
    const dialog = place.current?.closest('dialog');
    if (!dialog) return;
    const small = (): Element | null => smallOne(printOf(shown.current.card), shown.current.uid, dialog);
    let flight = fly(body.current!, small(), true);
    const shrink = (): void => {
      if (body.current) flight = fly(body.current, small(), false);
    };
    dialog.addEventListener('close', shrink);
    return () => {
      dialog.removeEventListener('close', shrink);
      flight?.cancel();
    };
  }, []);
  return (
    <div ref={place} className={styles.place}>
      <div ref={body} className={styles.body}>
        <CardFace key={card.id} card={card} />
        <i className={styles.gleam} />
      </div>
    </div>
  );
}

const inView = (el: Element): boolean => {
  const { top, right, bottom, left, width } = el.getBoundingClientRect();
  return width > 0 && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth;
};

/** Where this card can be seen small. If in several places, the one that was pointed at. */
function smallOne(id: string, uid: number | undefined, dialog: Element): Element | null {
  const unit = uid === undefined ? null : document.querySelector(`[data-uid="${uid}"]`);
  const all = [...document.querySelectorAll(`[data-card="${CSS.escape(id)}"]`)].filter(
    (el) => !dialog.contains(el),
  );
  const candidates = [...(unit ? [unit] : []), ...all].filter(inView);
  return candidates.find((el) => el.matches(':hover')) ?? candidates[0] ?? null;
}

/** Moves the large card out of the small one, or back into it. A sheet moves enough by itself. */
function fly(card: HTMLElement, small: Element | null, out: boolean): Animation | null {
  if (!small || areSheets() || isCalm()) return null;
  const from = small.getBoundingClientRect();
  const to = card.getBoundingClientRect();
  const x = from.x + from.width / 2 - (to.x + to.width / 2);
  const y = from.y + from.height / 2 - (to.y + to.height / 2);
  // Units may lie sideways, so the longer side is what counts.
  const away = `translate(${x}px, ${y}px) scale(${Math.max(from.width, from.height) / to.height})`;
  // Out of the flow meanwhile, because the text it stands beside may scroll, and that would cut it off.
  const { offsetWidth: width, offsetHeight: height } = card;
  Object.assign(card.style, { position: 'fixed', width: `${width}px`, height: `${height}px` });
  const flight = card.animate(
    { transform: out ? [away, 'none'] : ['none', away] },
    out ? { duration: 380, easing: EASE_OUT } : { duration: 200, easing: 'ease-in' },
  );
  const land = (): void => void Object.assign(card.style, { position: '', width: '', height: '' });
  flight.onfinish = land;
  flight.oncancel = land;
  return flight;
}
