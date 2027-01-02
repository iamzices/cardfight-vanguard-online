import { useState } from 'react';
import { NATIONS, type Nation } from '#engine/types.ts';
import { BrokenName } from '../cards/BrokenName.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { NothingFound } from '../cards/NothingFound.tsx';
import { Page } from '../page/Page.tsx';
import { freshName, newDeckId, useFavourite, useOwnDecks, vanguardOf } from '../state/decks.ts';
import type { Line } from '../state/pool.ts';
import { go } from '../state/router.ts';
import { PlusIcon } from '../ui/icons.tsx';
import { NATION_INFO } from '../world/nations.ts';
import { DeckSearch } from './DeckSearch.tsx';
import { NationRow } from './NationRow.tsx';
import styles from './NewDeckScreen.module.css';
import { ANYTHING, findLines } from './search.ts';
import tiles from './tiles.module.css';

/** Saves a new deck that has nothing but the ride deck of its line, and opens it in the builder. */
function begin(nation: Nation, line?: Line): void {
  const id = newDeckId();
  useOwnDecks.getState().save({
    id,
    nation,
    name: freshName(line?.title ?? NATION_INFO[nation].title),
    ride: line?.ride ?? [],
    partner: line?.partner,
    main: {},
  });
  go({ screen: 'build', id }, { replace: true });
}

/** The first step of a new deck: choosing its vanguard, from one nation to begin with or from all of them. */
export function NewDeckScreen({ nation = null }: { nation?: Nation | null }) {
  const [wanted, setWanted] = useState({ ...ANYTHING, nation });
  const found = NATIONS.map((each) => ({ nation: each, lines: findLines(each, wanted) })).filter(
    ({ lines }) => lines.length > 0,
  );
  return (
    <Page nation={useFavourite().nation} title="New deck" className={styles.screen}>
      <div className={styles.search}>
        <DeckSearch label="Search vanguards" wanted={wanted} onChange={setWanted} />
      </div>
      {found.length === 0 && <NothingFound what="vanguards" onClear={() => setWanted(ANYTHING)} />}
      {found.map(({ nation: here, lines }) => (
        <NationRow key={here} nation={here}>
          {lines.map((line) => {
            const ace = vanguardOf(line);
            return (
              <li key={line.id}>
                <button type="button" className={tiles.tile} onClick={() => begin(here, line)}>
                  <span className={styles.card} aria-hidden="true">
                    {ace && <CardFace card={ace} variant="art" />}
                  </span>
                  <BrokenName name={line.title} />
                </button>
              </li>
            );
          })}
          {!wanted.text && (
            <li>
              <button type="button" className={tiles.tile} onClick={() => begin(here)}>
                <span className={styles.blank}>
                  <PlusIcon />
                </span>
                Empty deck
              </button>
            </li>
          )}
        </NationRow>
      ))}
    </Page>
  );
}
