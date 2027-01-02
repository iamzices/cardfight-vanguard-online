import { type CSSProperties, type KeyboardEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { NATIONS, type Nation } from '#engine/types.ts';
import { DeckCover } from '../cards/DeckCover.tsx';
import { Page } from '../page/Page.tsx';
import { beginnerDeck, type Deck, isOwn, useOwnDecks } from '../state/decks.ts';
import { usePlayer } from '../state/player.ts';
import { go, href } from '../state/router.ts';
import { classes } from '../ui/classes.ts';
import { useFirst } from '../ui/focus.ts';
import { PlusIcon } from '../ui/icons.tsx';
import { isCalm } from '../ui/motion.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { Emblem } from '../world/Emblem.tsx';
import { NationBar } from '../world/NationBar.tsx';
import { isCrossover, NATION_INFO } from '../world/nations.ts';
import { Ring } from '../world/Ring.tsx';
import { DeckSheet } from './DeckSheet.tsx';
import styles from './NationShelf.module.css';
import { nth } from './nth.ts';

/** The deck looked at last in each nation, so that coming back finds it again. */
const lookedAt = new Map<Nation, string>();

/** The deck to show first: the last one looked at or played, or else one that is easy to play. */
function firstChoice(decks: Deck[], nation: Nation): string | undefined {
  const { lastDeck } = usePlayer.getState();
  const easy = decks.find((deck) => !isOwn(deck) && deck.difficulty === 1);
  return [lookedAt.get(nation), lastDeck, beginnerDeck().id, easy?.id, decks[0]?.id].find((id) =>
    decks.some((deck) => deck.id === id),
  ) as string | undefined;
}

/**
 * One nation from the inside: all of its decks at once, and the chosen one is explained below. Pressing that one again
 * opens its page.
 */
export function NationShelf({ nation }: { nation: Nation }) {
  const own = useOwnDecks((s) => s.decks);
  const decks: Deck[] = [...own, ...STARTER_DECKS].filter((d) => d.nation === nation);
  const [looking, setLooking] = useState({ nation, id: firstChoice(decks, nation) });
  // Another nation is another shelf, but everything around it stays where it is.
  if (looking.nation !== nation) setLooking({ nation, id: firstChoice(decks, nation) });
  const deck = decks.find((d) => d.id === looking.id) ?? decks[0];
  const shelf = useRef<HTMLDivElement>(null);
  const chosen = useFirst<HTMLButtonElement>();

  const choose = (id: string): void => {
    lookedAt.set(nation, id);
    setLooking({ nation, id });
  };
  useCentred(shelf, nation, deck?.id, choose);

  // The place for a new deck counts as well.
  const rows = decks.length < 9 ? 1 : decks.length < 20 ? 2 : 3;
  const columns = Math.ceil((decks.length + 1) / rows);

  const onKeyDown = (event: KeyboardEvent): void => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
    if (!step || !deck) return;
    event.preventDefault();
    const next = decks[(decks.indexOf(deck) + step + decks.length) % decks.length]!;
    choose(next.id);
    document.getElementById(`cover-${next.id}`)?.focus({ preventScroll: true });
  };

  const { title } = NATION_INFO[nation];
  return (
    <Page nation={nation} title="Play" tab={title} className={styles.screen}>
      <Backdrop nation={nation} variant="ground" />
      <h2 className={styles.title}>
        <NationBar nation={nation} />
      </h2>
      <nav className={styles.nations} aria-label="Nations">
        {NATIONS.map((other, i) => (
          <a
            key={other}
            className={classes(styles.nation, isCrossover(other) && styles.crossover)}
            style={nth(i)}
            data-nation={other}
            href={href({ screen: 'play', nation: other })}
            aria-current={other === nation ? 'page' : undefined}
            aria-label={NATION_INFO[other].title}
          >
            <Emblem nation={other} />
          </a>
        ))}
      </nav>
      <div
        className={styles.shelf}
        style={{ '--columns': columns, '--rows': rows } as CSSProperties}
        ref={shelf}
      >
        <div className={styles.decks} role="tablist" aria-label="Decks" onKeyDown={onKeyDown}>
          {decks.map((d, i) => (
            <button
              key={d.id}
              ref={d === deck ? chosen : undefined}
              id={`cover-${d.id}`}
              type="button"
              role="tab"
              className={styles.deck}
              style={nth(i)}
              aria-selected={d === deck}
              aria-controls="deck-sheet"
              aria-label={d.name}
              tabIndex={d === deck ? 0 : -1}
              onClick={() => (d === deck ? go({ screen: 'deck', id: d.id }) : choose(d.id))}
            >
              {d === deck && (
                <span className={styles.ring}>
                  <Ring vanguard={nation} state="usable" />
                </span>
              )}
              <DeckCover deck={d} className={styles.cover} travels />
            </button>
          ))}
        </div>
        <a
          key={nation}
          className={styles.build}
          style={nth(decks.length)}
          href={href({ screen: 'new', nation })}
          aria-label="New deck"
          title="New deck"
        >
          <PlusIcon />
        </a>
      </div>
      {deck && <DeckSheet deck={deck} />}
    </Page>
  );
}

/**
 * Choosing a deck brings it to the middle where the shelf is wider than the screen. On a phone it also works the
 * other way round: whatever stops in the middle is the chosen deck.
 */
function useCentred(
  shelf: RefObject<HTMLDivElement | null>,
  nation: Nation,
  id: string | undefined,
  choose: (id: string) => void,
): void {
  /** The nation whose shelf has been brought to its deck. After that it moves visibly. */
  const settled = useRef<Nation>(null);
  useEffect(() => {
    const row = shelf.current;
    const cover = id ? document.getElementById(`cover-${id}`) : null;
    if (!row || !cover || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({
      left: cover.offsetLeft + cover.offsetWidth / 2 - row.clientWidth / 2,
      behavior: settled.current !== nation || isCalm() ? 'instant' : 'smooth',
    });
    settled.current = nation;
  }, [shelf, nation, id]);

  const latest = useRef(choose);
  latest.current = choose;
  useEffect(() => {
    const row = shelf.current;
    if (!row) return;
    let timer = 0;
    const settle = (): void => {
      if (getComputedStyle(row).scrollSnapType === 'none') return;
      const middle = row.scrollLeft + row.clientWidth / 2;
      const offset = (el: HTMLElement): number => Math.abs(el.offsetLeft + el.offsetWidth / 2 - middle);
      const tabs = [...row.querySelectorAll<HTMLElement>('[role=tab]')];
      const nearest = tabs.reduce((a, b) => (offset(b) < offset(a) ? b : a));
      if (nearest.ariaSelected !== 'true') latest.current(nearest.id.replace('cover-', ''));
    };
    const scrolled = (): void => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 90);
    };
    row.addEventListener('scroll', scrolled, { passive: true });
    return () => {
      clearTimeout(timer);
      row.removeEventListener('scroll', scrolled);
    };
  }, [shelf]);
}
