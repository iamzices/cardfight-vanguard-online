import { type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import type { CardDef } from '#engine';
import { RATIO } from '../cards/art.ts';
import styles from './CardGrid.module.css';

export interface CardGroup {
  /** Left out for the only or the main group. */
  title?: string;
  cards: readonly CardDef[];
}

interface CardGridProps {
  /** Names the list for screen readers. */
  label: string;
  groups: readonly CardGroup[];
  /** Smallest width of a card. As many as fit stand side by side. */
  min: number;
  /** Height kept free under every card for its caption, at the usual size of letters. */
  caption: number;
  /** The element that scrolls, when it is not the page itself. */
  scroller?: RefObject<HTMLElement | null>;
  children: (card: CardDef) => ReactNode;
}

const GAP = 10;
const TITLE_HEIGHT = 48;
/** How much is kept ready beyond the edges of the view, as a share of its height. */
const MARGIN = 0.5;

/**
 * Any number of cards in a grid. Only the cards in or near view exist, so a thousand are as quick as ten and
 * no picture is fetched before it is about to be seen.
 */
export function CardGrid({ label, groups, min, caption, scroller, children }: CardGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  /** How much larger than usual the letters are, by the browser's own setting. */
  const [letters, setLetters] = useState(1);
  const [view, setView] = useState({ from: 0, to: 0 });

  useLayoutEffect(() => {
    const grid = ref.current!;
    const outer = scroller?.current ?? null;
    const measure = (): void => {
      setWidth(grid.clientWidth);
      setLetters(Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
      const visible = outer?.clientHeight ?? window.innerHeight;
      const hidden = (outer?.getBoundingClientRect().top ?? 0) - grid.getBoundingClientRect().top;
      // Coarse steps, so that most scrolling does not render anything.
      const step = visible / 4;
      const from = Math.floor((hidden - visible * MARGIN) / step) * step;
      const to = Math.ceil((hidden + visible * (1 + MARGIN)) / step) * step;
      setView((before) => (before.from === from && before.to === to ? before : { from, to }));
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(grid);
    const target = outer ?? window;
    target.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      resized.disconnect();
      target.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [scroller]);

  const columns = Math.max(2, Math.floor((width + GAP) / (min + GAP)));
  const cell = (width - GAP * (columns - 1)) / columns;
  const row = cell * RATIO + caption * letters + GAP;
  let height = 0;
  const placed = groups
    .filter(({ cards }) => cards.length > 0)
    .map((group) => {
      const top = height + (group.title ? TITLE_HEIGHT * letters : 0);
      height = top + Math.ceil(group.cards.length / columns) * row;
      const from = Math.max(0, Math.floor((view.from - top) / row)) * columns;
      const to = Math.max(0, Math.ceil((view.to - top) / row)) * columns;
      const inView = group.cards.slice(from, to);
      const shelves = Array.from(
        { length: Math.ceil(inView.length / columns) },
        (_, i) => from / columns + i,
      );
      return { ...group, top, from, inView, shelves };
    });

  return (
    <div ref={ref} className={styles.grid} style={{ height }} data-arrows>
      {width > 0 &&
        placed.map(({ title, cards, top, from, inView, shelves }) => (
          <section key={title ?? ''} className={styles.group} style={{ top }}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {shelves.map((at) => (
              <div key={at} className={styles.shelf} style={{ top: at * row + cell * RATIO }} />
            ))}
            <ul aria-label={title ?? label}>
              {inView.map((card, i) => (
                <li
                  key={card.id}
                  className={styles.cell}
                  style={{
                    top: Math.floor((from + i) / columns) * row,
                    left: ((from + i) % columns) * (cell + GAP),
                    width: cell,
                  }}
                  aria-setsize={cards.length}
                  aria-posinset={from + i + 1}
                >
                  {children(card)}
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
