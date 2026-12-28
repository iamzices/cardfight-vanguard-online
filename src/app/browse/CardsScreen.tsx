import { useDeferredValue, useMemo, useState } from 'react';
import { BrokenName } from '../cards/BrokenName.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { NothingFound } from '../cards/NothingFound.tsx';
import { Page } from '../page/Page.tsx';
import { useFavourite } from '../state/decks.ts';
import { closeTo } from '../state/place.ts';
import { findCard } from '../state/pool.ts';
import { go, href } from '../state/router.ts';
import { SMALL, useMedia } from '../ui/useMedia.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { CardDetail } from './CardDetail.tsx';
import { CardGrid } from './CardGrid.tsx';
import styles from './CardsScreen.module.css';
import { Filters } from './Filters.tsx';
import { type CardFilters, NO_FILTERS, searchCards } from './search.ts';

/** Kept while the page is open, so that coming back from a deck finds the same cards. */
let latest: CardFilters = NO_FILTERS;

/** Every card there is. `open` shows one of them in full. */
export function CardsScreen({ open }: { open?: string }) {
  const [filters, setFilters] = useState(latest);
  const deferred = useDeferredValue(filters);
  const found = useMemo(() => searchCards(deferred), [deferred]);
  const groups = useMemo(
    () => [{ cards: found.cards }, { title: 'In card text', cards: found.mentions }],
    [found],
  );
  const list = useMemo(() => [...found.cards, ...found.mentions], [found]);
  const { nation } = useFavourite();
  const small = useMedia(SMALL);
  // Drawn again only when there is something else to show, not with every letter typed.
  const cards = useMemo(
    () => (
      <CardGrid label="Cards" groups={groups} min={small ? 100 : 164} caption={40}>
        {(each) => (
          <a className={styles.card} href={href({ screen: 'card', id: each.id })}>
            <span className={styles.picture} aria-hidden="true">
              <CardFace card={each} variant="unit" />
            </span>
            <span className={styles.name}>
              <BrokenName name={each.name} />
            </span>
          </a>
        )}
      </CardGrid>
    ),
    [groups, small],
  );
  const card = open ? (findCard(open) ?? null) : null;

  const change = (next: CardFilters): void => {
    latest = next;
    setFilters(next);
    // The first results are what matters after typing.
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const step = (by: 1 | -1): void => {
    const at = list.findIndex((c) => c.id === card?.id);
    // One opened by its address need not be in the list. It stands before the first and after the last.
    const next = at < 0 && by < 0 ? list.at(-1) : list[(at + by + list.length) % list.length];
    if (next) go({ screen: 'card', id: next.id }, { replace: true });
  };

  return (
    <Page nation={filters.nation ?? nation} title="Cards" tab={card?.name} className={styles.screen}>
      <div className={styles.light}>
        <Backdrop nation={filters.nation} />
      </div>
      <div className={styles.filters} data-nation={filters.nation ?? undefined}>
        <Filters filters={filters} found={found} onChange={change} />
      </div>
      <div className={styles.results}>
        {list.length > 0 ? cards : <NothingFound onClear={() => change(NO_FILTERS)} />}
      </div>
      <CardDetail
        card={card}
        onClose={() => closeTo({ screen: 'cards' })}
        onStep={list.length > 1 ? step : undefined}
      />
    </Page>
  );
}
