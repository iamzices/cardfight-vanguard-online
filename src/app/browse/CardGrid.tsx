import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CardDef } from '#engine';
import { RATIO } from '../cards/art.ts';
import styles from './CardGrid.module.css';
import { CAPTION_FONT, LINE, linesOf } from './lines.ts';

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
  /** Height kept free under every card for a name of two lines, at the usual size of letters. */
  caption: number;
  /** How much of a card's width its name has to leave to something else, at the usual size of letters. */
  aside?: number;
  /** The element that scrolls, when it is not the page itself. `null` until it is there. */
  scroller?: HTMLElement | null;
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
export function CardGrid({ label, groups, min, caption, aside = 0, scroller, children }: CardGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  /** How much larger than usual the letters are, by the browser's own setting. */
  const [letters, setLetters] = useState(1);
  const [view, setView] = useState({ from: 0, to: 0 });
  const [hasFont, setHasFont] = useState(() => document.fonts.check(CAPTION_FONT));

  useLayoutEffect(() => {
    if (!hasFont) document.fonts.load(CAPTION_FONT).then(() => setHasFont(true));
  }, [hasFont]);

  useLayoutEffect(() => {
    const grid = ref.current!;
    const measure = (): void => {
      setWidth(grid.clientWidth);
      setLetters(Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
      const visible = scroller?.clientHeight ?? window.innerHeight;
      const hidden = (scroller?.getBoundingClientRect().top ?? 0) - grid.getBoundingClientRect().top;
      // Coarse steps, so that most scrolling does not render anything.
      const step = visible / 4;
      const from = Math.floor((hidden - visible * MARGIN) / step) * step;
      const to = Math.ceil((hidden + visible * (1 + MARGIN)) / step) * step;
      setView((before) => (before.from === from && before.to === to ? before : { from, to }));
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(grid);
    const target = scroller ?? window;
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: names are measured anew once their font is there
  const { placed, height } = useMemo(() => {
    let height = 0;
    const placed = groups
      .filter(({ cards }) => cards.length > 0 && cell > 0)
      .map((group) => {
        height += group.title ? TITLE_HEIGHT * letters : 0;
        const top = height;
        /** Where each row begins. It is as high as the longest of its names needs. */
        const rows: number[] = [];
        for (let i = 0; i < group.cards.length; i += columns) {
          rows.push(height - top);
          const names = group.cards.slice(i, i + columns).map(({ name }) => name);
          const lines = Math.max(2, ...names.map((name) => linesOf(name, cell / letters - aside)));
          height += cell * RATIO + (caption + (lines - 2) * LINE) * letters + GAP;
        }
        return { ...group, top, rows, bottom: height - top };
      });
    return { placed, height };
  }, [groups, columns, cell, letters, caption, aside, hasFont]);

  return (
    <div ref={ref} className={styles.grid} style={{ height }} data-arrows>
      {width > 0 &&
        placed.map(({ title, cards, top, rows, bottom }) => {
          const inView = rows
            .map((start, at) => ({ at, start, end: rows[at + 1] ?? bottom }))
            .filter(({ start, end }) => top + end > view.from && top + start < view.to);
          return (
            <section key={title ?? ''} className={styles.group} style={{ top }}>
              {title && <h2 className={styles.title}>{title}</h2>}
              {inView.map(({ at, start }) => (
                <div key={at} className={styles.shelf} style={{ top: start + cell * RATIO }} />
              ))}
              <ul aria-label={title ?? label}>
                {inView.flatMap(({ at, start }) =>
                  cards.slice(at * columns, (at + 1) * columns).map((card, i) => (
                    <li
                      key={card.id}
                      className={styles.cell}
                      style={{ top: start, left: i * (cell + GAP), width: cell }}
                      aria-setsize={cards.length}
                      aria-posinset={at * columns + i + 1}
                    >
                      {children(card)}
                    </li>
                  )),
                )}
              </ul>
            </section>
          );
        })}
    </div>
  );
}
