import { useRef } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { FittedName } from '../cards/FittedName.tsx';
import { FriendLink } from '../decks/FriendLink.tsx';
import { RideLine } from '../decks/RideLine.tsx';
import { Page } from '../page/Page.tsx';
import { Title } from '../page/Title.tsx';
import { anyOf } from '../state/anyOf.ts';
import { canContinue, continueMatch, playLesson, useMatches } from '../state/match.ts';
import { isNewPlayer, usePlayer } from '../state/player.ts';
import { href } from '../state/router.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { SwapIcon } from '../ui/icons.tsx';
import { useLean } from '../ui/useLean.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { Embers } from '../world/Embers.tsx';
import { Logo } from '../world/Logo.tsx';
import { Ring } from '../world/Ring.tsx';
import styles from './HomeScreen.module.css';

/** Another one every time the site is opened. Until then it stays, so that coming back finds it again. */
const deck = anyOf(STARTER_DECKS)!;

/** The poster: the deck that is about to be played, and the ways in. */
export function HomeScreen() {
  const isNew = usePlayer(isNewPlayer);
  const unfinished = useMatches(canContinue);
  const picture = useRef<HTMLDivElement>(null);
  useLean(picture);
  return (
    <Page nation={deck.nation} logo={false} className={styles.poster}>
      <Backdrop nation={deck.nation} circle={false} />
      <Embers />
      <header className={styles.names}>
        <Title className={styles.logo}>
          <Logo gleams />
        </Title>
      </header>
      <div ref={picture} className={styles.picture}>
        <span className={styles.ring}>
          <Ring vanguard={deck.nation} className={styles.echo} />
          <Ring vanguard={deck.nation} state="usable" className={styles.turning} />
        </span>
        <a className={styles.ride} href={href({ screen: 'deck', id: deck.id })} aria-label={deck.name}>
          <RideLine deck={deck} travels={deck.id} />
        </a>
        <div className={styles.deck}>
          <FittedName of={deck} />
          <ButtonLink
            look="quiet"
            icon={<SwapIcon />}
            to={{ screen: 'play', nation: deck.nation }}
            aria-label="Change deck"
          />
        </div>
      </div>
      <div className={styles.ways}>
        {unfinished && (
          <Button look="primary" size="l" first onClick={() => continueMatch()}>
            Continue
          </Button>
        )}
        <ButtonLink
          look={unfinished ? 'plain' : 'primary'}
          size="l"
          first={!unfinished}
          to={{ screen: 'versus', id: deck.id }}
        >
          Play VS Computer
        </ButtonLink>
        <FriendLink deck={deck} size="l" />
        {isNew && !unfinished && (
          <Button size="l" onClick={() => playLesson()}>
            Start tutorial
          </Button>
        )}
      </div>
    </Page>
  );
}
