import { useState } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { NATIONS } from '#engine/types.ts';
import { NothingFound } from '../cards/NothingFound.tsx';
import { Page } from '../page/Page.tsx';
import { useFavourite, useOwnDecks } from '../state/decks.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { PlusIcon } from '../ui/icons.tsx';
import { DeckSearch } from './DeckSearch.tsx';
import styles from './DecksScreen.module.css';
import { DeckTile } from './DeckTile.tsx';
import { writeDecks } from './deckCode.ts';
import { ImportDecks } from './ImportDecks.tsx';
import { NationRow } from './NationRow.tsx';
import { saveFile } from './saveFile.ts';
import { ANYTHING, findDecks, type Wanted } from './search.ts';
import tiles from './tiles.module.css';

/** Kept while the page is open, so that coming back from a deck finds the same ones. */
let latest = ANYTHING;

/** The player's own decks and all the ready-made ones. */
export function DecksScreen() {
  const all = useOwnDecks((s) => s.decks);
  const [importing, setImporting] = useState(false);
  const [wanted, setWanted] = useState(latest);
  const search = (next: Wanted): void => {
    latest = next;
    setWanted(next);
  };
  const own = findDecks(all, wanted);
  const ready = findDecks(STARTER_DECKS, wanted);
  return (
    <Page nation={useFavourite().nation} title="Decks" className={styles.screen}>
      <section className={styles.own} aria-label="Your decks">
        <div className={styles.actions}>
          <ButtonLink look="primary" icon={<PlusIcon />} first to={{ screen: 'new' }}>
            New deck
          </ButtonLink>
          <Button onClick={() => setImporting(true)}>Import</Button>
          {all.length > 0 && (
            <Button onClick={() => saveFile('Vanguard decks.txt', writeDecks(all))}>Export</Button>
          )}
          <div className={styles.search}>
            <DeckSearch label="Search decks" wanted={wanted} onChange={search} />
          </div>
        </div>
        {own.length > 0 && (
          <>
            <h2 className={styles.title}>Your decks</h2>
            <ul className={tiles.tiles} data-arrows>
              {own.map((deck) => (
                <li key={deck.id}>
                  <DeckTile deck={deck} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {own.length + ready.length === 0 && <NothingFound what="decks" onClear={() => search(ANYTHING)} />}
      {NATIONS.filter((nation) => ready.some((d) => d.nation === nation)).map((nation) => (
        <NationRow key={nation} nation={nation}>
          {ready
            .filter((d) => d.nation === nation)
            .map((deck) => (
              <li key={deck.id}>
                <DeckTile deck={deck} />
              </li>
            ))}
        </NationRow>
      ))}
      <ImportDecks open={importing} onClose={() => setImporting(false)} />
    </Page>
  );
}
