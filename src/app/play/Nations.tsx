import { useState } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { NATIONS } from '#engine/types.ts';
import { DeckCover } from '../cards/DeckCover.tsx';
import { Page } from '../page/Page.tsx';
import { type Deck, isPlayable, useFavourite, useOwnDecks, usePlayable } from '../state/decks.ts';
import { usePlayer } from '../state/player.ts';
import { href } from '../state/router.ts';
import { classes } from '../ui/classes.ts';
import { useFirst } from '../ui/focus.ts';
import { SMALL, UPRIGHT, useMedia } from '../ui/useMedia.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { NationBar } from '../world/NationBar.tsx';
import { isCrossover } from '../world/nations.ts';
import { Ring } from '../world/Ring.tsx';
import { EasyDecks } from './EasyDecks.tsx';
import styles from './Nations.module.css';
import { nth } from './nth.ts';

/** The nations of Cray, and below them the crossovers. */
const ROWS = [NATIONS.filter((nation) => !isCrossover(nation)), NATIONS.filter(isCrossover)];

/**
 * All nations side by side, each a way into its decks: those of Cray, and below them the crossovers. Whoever is about to
 * choose their first gets some advice.
 */
export function Nations() {
  // Only what was true at first counts: a match that is started from here must not change what is being left.
  const [first] = useState(() => usePlayer.getState().matches === 0);
  const last = usePlayable(usePlayer((s) => s.lastDeck));
  const own = useOwnDecks((s) => s.decks).filter((deck) => deck.id !== last?.id && isPlayable(deck));
  const inRows = useMedia(`${UPRIGHT}, ${SMALL}`);
  // The advice begins with a button of its own.
  const start = useFirst<HTMLAnchorElement>(!first);
  return (
    <Page
      nation={useFavourite().nation}
      title="Play"
      className={classes(styles.screen, first && styles.advised)}
    >
      {first && <EasyDecks />}
      <ul className={styles.nations} data-arrows>
        {ROWS.flatMap((row) =>
          row.map((nation, i) => (
            <li
              key={nation}
              className={classes(styles.nation, isCrossover(nation) && styles.crossover)}
              style={nth(i)}
            >
              <a
                ref={nation === NATIONS[0] ? start : undefined}
                className={styles.enter}
                href={href({ screen: 'play', nation })}
                data-nation={nation}
              >
                <Backdrop nation={nation} variant={inRows ? 'strip' : 'ground'} />
                <span className={styles.name}>
                  <NationBar nation={nation} className={styles.bar ?? ''} />
                </span>
                <span className={styles.covers}>
                  {!inRows && (
                    <span className={styles.ring}>
                      <Ring vanguard={nation} state="usable" />
                    </span>
                  )}
                  {STARTER_DECKS.filter((d) => d.nation === nation)
                    .slice(0, 3)
                    .map((deck) => (
                      <DeckCover key={deck.id} deck={deck} className={styles.cover} travels />
                    ))}
                </span>
              </a>
            </li>
          )),
        )}
      </ul>
      {(last || own.length > 0) && (
        <div className={styles.yours}>
          {last && <Yours title="Last played" decks={[last]} />}
          {own.length > 0 && <Yours title="Your decks" decks={own.slice(0, 7)} />}
        </div>
      )}
    </Page>
  );
}

/** Decks the player knows already, each a way straight to its match. */
function Yours({ title, decks }: { title: string; decks: Deck[] }) {
  return (
    <section className={styles.group}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.decks} data-arrows>
        {decks.map((deck) => (
          <li key={deck.id}>
            <a className={styles.recent} href={href({ screen: 'versus', id: deck.id })}>
              <DeckCover deck={deck} className={styles.small} />
              <span className={styles.deckName}>{deck.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
