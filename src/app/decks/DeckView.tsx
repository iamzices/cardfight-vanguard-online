import { type ReactNode, useState } from 'react';
import { CardDetail } from '../browse/CardDetail.tsx';
import { BrokenName } from '../cards/BrokenName.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { FittedName } from '../cards/FittedName.tsx';
import { Page } from '../page/Page.tsx';
import { cardIn, type Deck, flawOf, isOwn, problemsOf } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';
import { times } from '../ui/numbers.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { Ring } from '../world/Ring.tsx';
import { DeckFigures } from './DeckFigures.tsx';
import { DeckTraits } from './DeckTraits.tsx';
import styles from './DeckView.module.css';
import { RideLine } from './RideLine.tsx';
import { PARTNER_PLACE, partnerTitle, rideCard, rideCards, statsOf } from './stats.ts';

interface DeckViewProps {
  deck: Deck;
  /** Name of the screen. */
  title: string;
  /** What can be done with it. */
  actions: ReactNode;
  /** Said above the name, when something about the deck needs saying. */
  note?: ReactNode;
}

/** A whole deck on one page: its ride line, how to play it, and every card in it. */
export function DeckView({ deck, title, actions, note }: DeckViewProps) {
  const [open, setOpen] = useState<string | null>(null);
  const stats = statsOf(deck);
  const partner = rideCard(deck, PARTNER_PLACE);
  // There is one of each in a ride deck, which goes without saying.
  const inRide = [
    { key: 'ride', title: 'Ride deck', cards: rideCards(deck) },
    { key: 'partner', title: partnerTitle(deck) ?? 'Ride deck', cards: partner ? [partner] : [] },
  ].flatMap(({ key, title, cards }) =>
    cards.length ? { key, title, n: cards.length, entries: cards.map((card) => ({ card, n: null })) } : [],
  );
  const groups = [...inRide, ...stats.groups];
  const order = [...new Set(groups.flatMap((g) => g.entries.map((e) => e.card.id)))];
  const step = (by: 1 | -1): void =>
    setOpen((id) => (id ? order[(order.indexOf(id) + by + order.length) % order.length]! : null));
  const problems = problemsOf(deck);
  const card = open === null ? undefined : findCard(open);

  return (
    <Page nation={deck.nation} title={title} tab={deck.name} className={styles.screen}>
      <div className={styles.light}>
        <Backdrop nation={deck.nation} />
      </div>
      <header className={styles.hero}>
        <Backdrop nation={deck.nation} variant="ground" />
        <div className={styles.words}>
          {note && <p>{note}</p>}
          <h2 className={styles.title}>
            <FittedName of={deck} size="l" />
          </h2>
          {!isOwn(deck) && (
            <>
              <p className={styles.pitch}>{deck.pitch}</p>
              <DeckTraits deck={deck} />
            </>
          )}
          <div className={styles.actions}>{actions}</div>
        </div>
        <div className={styles.line}>
          <span className={styles.ring}>
            <Ring vanguard={deck.nation} state="usable" />
          </span>
          <RideLine deck={deck} onCard={setOpen} travels={deck.id} />
        </div>
      </header>
      {problems.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.heading}>{flawOf(deck)}</h2>
          <ul className={styles.tips}>
            {problems.map(({ message }) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </section>
      )}
      <div className={styles.overview}>
        {!isOwn(deck) && (
          <section className={styles.section}>
            <h2 className={styles.heading}>How to play</h2>
            <ul className={styles.tips}>
              {deck.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        )}
        <section className={styles.section} aria-label="Grades and triggers">
          <DeckFigures nation={deck.nation} stats={stats} />
        </section>
      </div>
      <section className={`${styles.section} ${styles.list}`} aria-label="All cards">
        {groups.map(({ key, title, n, entries }) => (
          <div key={key}>
            <h2 className={styles.groupTitle}>
              {title} <span>{n}</span>
            </h2>
            <ul className={styles.cards} data-arrows>
              {entries.map(({ card, n: copies }) => (
                <li key={card.id}>
                  <button type="button" className={styles.card} onClick={() => setOpen(card.id)}>
                    <span className={styles.picture} aria-hidden="true">
                      <CardFace card={card} variant="unit" />
                    </span>
                    <span className={styles.shelf} />
                    <span className={styles.name}>
                      {copies !== null && <b>{times(copies)}</b>} <BrokenName name={card.name} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <CardDetail card={card ? cardIn(deck, card) : null} onClose={() => setOpen(null)} onStep={step} />
    </Page>
  );
}
