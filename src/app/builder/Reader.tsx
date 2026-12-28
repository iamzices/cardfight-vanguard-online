import { type RefObject, useEffect, useState } from 'react';
import type { CardDef } from '#engine';
import type { DeckList } from '#engine/deck.ts';
import { CardFacts } from '../browse/CardFacts.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { CardText } from '../cards/CardText.tsx';
import { cardIn } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';
import { classes } from '../ui/classes.ts';
import styles from './Reader.module.css';

/** Milliseconds the mouse has to rest on a card before it is shown, and to have left it before it is gone. */
const REST = 140;
const LEFT = 90;

/**
 * Shows the card under the mouse large and with its text, on whichever side of the builder the mouse is not. It looks
 * for `data-read` on whatever the mouse is over. A touch screen has a button on every card for this.
 */
export function Reader({ deck, within }: { deck: DeckList; within: RefObject<HTMLElement | null> }) {
  const [seen, setSeen] = useState<{ card: CardDef; from: 'pool' | 'deck' } | null>(null);
  useEffect(() => {
    let timer = 0;
    let open = false;
    const show = (next: typeof seen): void => {
      open = next !== null;
      setSeen(next);
    };
    const look = ({ target, pointerType, buttons }: PointerEvent): void => {
      if (pointerType !== 'mouse') return;
      clearTimeout(timer);
      const place = target instanceof Element ? target.closest<HTMLElement>('[data-read]') : null;
      const card = findCard(place?.dataset.read ?? '');
      if (buttons) show(null);
      else if (place && card) {
        const next = { card, from: place.closest('[data-drop="main"]') ? 'deck' : 'pool' } as const;
        timer = window.setTimeout(() => show(next), open ? 0 : REST);
      } else timer = window.setTimeout(() => show(null), LEFT);
    };
    const away = (): void => {
      clearTimeout(timer);
      show(null);
    };
    const end = new AbortController();
    const options = { signal: end.signal, passive: true };
    const root = within.current!;
    root.addEventListener('pointerover', look, options);
    root.addEventListener('pointerdown', look, options);
    root.addEventListener('pointerleave', away, options);
    // Cards that only pass by under the mouse are not being looked at.
    root.addEventListener('wheel', away, options);
    return () => {
      clearTimeout(timer);
      end.abort();
    };
  }, [within]);

  if (!seen) return null;
  const { from } = seen;
  const card = cardIn(deck, seen.card);
  return (
    <aside
      className={classes(styles.reader, styles[from])}
      data-nation={card.nation ?? undefined}
      aria-hidden="true"
    >
      <div className={styles.head}>
        <div className={styles.picture}>
          <CardFace card={card} />
        </div>
        <div className={styles.facts}>
          <h3 className={styles.name}>{card.name}</h3>
          <CardFacts card={card} />
        </div>
      </div>
      <CardText card={card} className={styles.text} />
    </aside>
  );
}
