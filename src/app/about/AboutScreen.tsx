import { useRef } from 'react';
import { CardBack, CardFace } from '../cards/CardFace.tsx';
import { NAME } from '../name.ts';
import { Page } from '../page/Page.tsx';
import { anyOf } from '../state/anyOf.ts';
import { findCard } from '../state/pool.ts';
import { ButtonLink } from '../ui/Button.tsx';
import { GitHubIcon } from '../ui/icons.tsx';
import { useLean } from '../ui/useLean.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { Embers } from '../world/Embers.tsx';
import { Ring } from '../world/Ring.tsx';
import styles from './AboutScreen.module.css';
import { IDOLS } from './idols.ts';
import { FEATURES, LEAD, SMALL_PRINT } from './text.ts';

/** Another one every time the site is opened, like the deck on the start page. */
const idol = findCard(anyOf(IDOLS)!)!;
const nation = idol.nation!;

/** What this is, what it can do, and whose it is. An idol stands beside it, and the page has its nation's colours. */
export function AboutScreen() {
  const card = useRef<HTMLDivElement>(null);
  useLean(card);
  return (
    <Page nation={nation} title="About">
      <div className={styles.light}>
        <Backdrop nation={nation} circle={false} />
        <Embers />
      </div>
      <header className={styles.top}>
        <div className={styles.circle} aria-hidden="true">
          <span className={styles.ring}>
            <Ring vanguard={nation} state="usable" />
          </span>
          <div ref={card} className={styles.card}>
            <div className={styles.standing}>
              <CardBack />
              <span className={styles.front}>
                <CardFace card={idol} />
              </span>
            </div>
          </div>
        </div>
        <div className={styles.words}>
          <h2 className={styles.name}>{NAME}</h2>
          <p>{LEAD}</p>
          <ul className={styles.features}>
            {Object.values(FEATURES).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p>{SMALL_PRINT}</p>
          <div className={styles.contact}>
            <ButtonLink
              to="https://github.com/iamzices/cardfight-vanguard-online"
              target="_blank"
              icon={<GitHubIcon title="GitHub" />}
            >
              cardfight-vanguard-online
            </ButtonLink>
          </div>
        </div>
      </header>
    </Page>
  );
}
