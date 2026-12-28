/** Which page is on show, how one gives way to the next, and what lies over all of them. */
import { type ReactElement, useEffect, ViewTransition } from 'react';
import { prepareMatch } from '#match/local/local.ts';
import { HomeScreen } from './home/HomeScreen.tsx';
import { NoMatch } from './match/NoMatch.tsx';
import { Reconnecting } from './match/Reconnecting.tsx';
import { LeaveMatch } from './match/sheets/LeaveMatch.tsx';
import { downloadAll, screen } from './page/download.ts';
import { ErrorBoundary } from './page/ErrorBoundary.tsx';
import { Toasts } from './page/Toasts.tsx';
import { useFocusMemory } from './page/useFocusMemory.ts';
import { useHurry } from './page/useHurry.ts';
import { useScrollMemory } from './page/useScrollMemory.ts';
import { SettingsDialog } from './settings/SettingsDialog.tsx';
import {
  canContinue,
  continueMatch,
  finishMatch,
  isAtStake,
  playAfterLesson,
  playLesson,
  quitMatch,
  reload,
  useMatches,
} from './state/match.ts';
import { pageOf } from './state/pages.ts';
import { type Place, useWhereabouts } from './state/place.ts';
import { useRoom } from './state/room.ts';
import { go, type Route } from './state/router.ts';

// Every screen but the first is a download of its own.
const ChoiceScreen = screen(async () => (await import('./play/ChoiceScreen.tsx')).ChoiceScreen);
const VersusScreen = screen(async () => (await import('./play/VersusScreen.tsx')).VersusScreen);
const FriendScreen = screen(async () => (await import('./play/FriendScreen.tsx')).FriendScreen);
const MatchScreen = screen(async () => (await import('./match/MatchScreen.tsx')).MatchScreen);
const DecksScreen = screen(async () => (await import('./decks/DecksScreen.tsx')).DecksScreen);
const DeckScreen = screen(async () => (await import('./decks/DeckScreen.tsx')).DeckScreen);
const NewDeckScreen = screen(async () => (await import('./decks/NewDeckScreen.tsx')).NewDeckScreen);
const BuilderScreen = screen(async () => (await import('./builder/BuilderScreen.tsx')).BuilderScreen);
const ImportScreen = screen(async () => (await import('./decks/ImportScreen.tsx')).ImportScreen);
const CardsScreen = screen(async () => (await import('./browse/CardsScreen.tsx')).CardsScreen);
const LearnScreen = screen(async () => (await import('./learn/LearnScreen.tsx')).LearnScreen);
const AboutScreen = screen(async () => (await import('./about/AboutScreen.tsx')).AboutScreen);

/** Fetches the other screens while nothing else is happening, so that moving to them is instant. */
function useQuietDownloads(): void {
  useEffect(() => {
    const fetchAll = (): void => {
      downloadAll();
      prepareMatch();
    };
    let timer = 0;
    const later = (): void => {
      timer = window.setTimeout(fetchAll, 1500);
    };
    // On a slow line the first screen needs all of it for its own pictures.
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', later);
    };
  }, []);
}

/** What belongs to an address. It has to return something, so the compiler asks for every kind of address there is. */
function screenFor(place: Place): ReactElement {
  switch (place.screen) {
    case 'home':
      return <HomeScreen />;
    case 'play':
      return <ChoiceScreen nation={place.nation} />;
    case 'versus':
      return <VersusScreen id={place.id} />;
    case 'friend':
      return <FriendScreen />;
    case 'join':
      return <FriendScreen code={place.code} />;
    case 'match':
      return <CurrentMatch />;
    case 'lesson':
      return <StartLesson />;
    case 'decks':
      return <DecksScreen />;
    case 'deck':
      return <DeckScreen key={place.id} id={place.id} />;
    case 'new':
      return <NewDeckScreen nation={place.nation} />;
    case 'build':
      return <BuilderScreen id={place.id} />;
    case 'import':
      return <ImportScreen code={place.code} />;
    case 'cards':
      return <CardsScreen />;
    case 'card':
      return <CardsScreen open={place.id} />;
    case 'learn':
      return <LearnScreen topic={place.topic} />;
    case 'about':
      return <AboutScreen />;
  }
}

/** The match on the table, or what is there while there is none. */
function CurrentMatch() {
  const { running, unfinished } = useMatches();
  const room = useRoom((s) => s.state);
  if (!running) {
    // After a reload, back to a friend: either it is still being tried, or the friend screen says how things stand.
    if (room) return room.t === 'connecting' ? <Reconnecting /> : <FriendScreen />;
    return unfinished ? <Continue /> : <NoMatch />;
  }
  const { id, client, again, friend } = running;
  const isShared = client.mode === 'friend';
  const leaveFor = (place: Route): void => {
    quitMatch();
    go(place, { replace: true });
  };
  // A new match gets a new screen, so that nothing of the last one lingers.
  return (
    <MatchScreen
      key={id}
      client={client}
      onLeave={() => leaveFor({ screen: 'home' })}
      onOver={finishMatch}
      onNext={client.mode === 'lesson' ? playAfterLesson : undefined}
      onChoose={isShared ? undefined : () => leaveFor({ screen: 'play' })}
      onRematch={again}
      friend={friend}
      rescue={
        !isShared
          ? unfinished
            ? { label: 'Continue', run: () => continueMatch({ replace: true }) }
            : { label: 'Try again', run: again }
          : room?.t === 'failed' && (room.reason === 'outdated' || room.reason === 'broken')
            ? { label: 'Reload', run: reload }
            : undefined
      }
    />
  );
}

/** Going back to a match that was left, for instance with the browser's own buttons, goes on with it. */
function Continue() {
  useEffect(() => continueMatch({ replace: true }), []);
  return null;
}

/**
 * `/lesson` is only a way in: it starts the tutorial and hands over to the match screen. While there is a match to go on
 * with, it leads to the guide, which asks about that first.
 */
function StartLesson() {
  useEffect(() => {
    if (canContinue(useMatches.getState())) go({ screen: 'learn' }, { replace: true });
    else playLesson({ replace: true });
  }, []);
  return null;
}

/** The styles for the ways between pages, which base.css knows by these names. */
const WAYS = { forward: 'forward', back: 'back', table: 'table', default: 'auto' };

export function App() {
  const { place, settings, leaving, stay, leave } = useWhereabouts();
  const atStake = useMatches(isAtStake);
  useQuietDownloads();
  useScrollMemory(place);
  useFocusMemory(place);
  useHurry();

  // The browser asks before closing, which would leave a friend waiting.
  useEffect(() => {
    if (!atStake) return;
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [atStake]);

  return (
    <>
      <ErrorBoundary resetOn={place}>
        {/* Without a boundary for what is still being loaded, so that the last page stays in view until the next one is
            there, and the logo in index.html until the first one is. */}
        <ViewTransition key={pageOf(place)} enter={WAYS} exit={WAYS} update="none">
          {screenFor(place)}
        </ViewTransition>
      </ErrorBoundary>
      <ErrorBoundary resetOn={settings}>
        <SettingsDialog open={settings} />
      </ErrorBoundary>
      <LeaveMatch open={leaving !== null} onStay={stay} onLeave={leave} />
      <Toasts />
    </>
  );
}
