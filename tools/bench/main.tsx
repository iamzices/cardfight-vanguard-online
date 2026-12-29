/**
 * Starts the match screen on its own, for looking at it and for driving it with a script:
 *
 *   npx vite --port 5173 --strictPort
 *   http://localhost:5173/tools/bench/?you=dragon-empire&them=stoicheia&seed=1&first=0
 *   http://localhost:5173/tools/bench/?scene=guard
 *   http://localhost:5173/tools/bench/?scene=strike&top=D-BT01/063,D-BT01/066
 *   http://localhost:5173/tools/bench/?fx=shapes
 */
import '#app/styles/base.css';
import { createRoot } from 'react-dom/client';
import { mix } from '#app/audio/index.ts';
import { SOUNDS } from '#app/audio/sounds.ts';
import { MatchScreen } from '#app/match/MatchScreen.tsx';
import { useSettings } from '#app/state/settings.ts';
import { CARDS } from '#cards/pool.ts';
import type { DeckList, Nation, Side } from '#engine';
import { seedRng } from '#engine/rng.ts';
import { LessonMatch, LocalMatch } from '#match/local/local.ts';
import type { Contestant, MatchClient } from '#match/protocol.ts';
import { randomDeck } from '../../tests/support/randomDeck.ts';
import { FxBench } from './fx.tsx';
import { sceneMatch } from './scenes.ts';

const params = new URLSearchParams(window.location.search);
const text = (key: string, otherwise: string): string => params.get(key) ?? otherwise;

const settings: Partial<ReturnType<typeof useSettings.getState>> = {
  speed: Number(text('speed', '1')) as 1,
  autoPay: text('autoPay', '0') === '1',
  autoOrder: text('autoOrder', '0') === '1',
  guardHelp: text('guardHelp', '1') === '1',
  sound: text('sound', '0') === '1',
};
useSettings.setState(settings);

function contestant(nation: Nation, name: string, seed: string): Contestant {
  const deck: DeckList = randomDeck(nation, seedRng(seed), params.get('line') ?? undefined);
  const cover = CARDS.find((c) => c.id === deck.ride[3])?.id ?? '';
  return { info: { name, nation, deckName: deck.name, cover }, deck };
}

function start(): MatchClient {
  const scene = params.get('scene');
  if (scene === 'lesson') return new LessonMatch('Lena');
  if (scene) return sceneMatch(scene, params.get('top')?.split(','));
  const seed = text('seed', '1');
  const first = params.get('first');
  return new LocalMatch({
    you: contestant(text('you', 'dragon-empire') as Nation, 'Lena', `you${seed}`),
    computer: contestant(text('them', 'stoicheia') as Nation, 'Tom', `them${seed}`),
    level: 'normal',
    seed,
    ...(first !== null && { first: Number(first) as Side }),
  });
}

const root = createRoot(document.getElementById('root')!);
if (params.has('fx')) root.render(<FxBench />);
else {
  const match = start();
  Object.assign(window, { match, SOUNDS, mix });
  root.render(
    <MatchScreen
      client={match}
      onLeave={() => {
        document.title = 'left';
      }}
      onRematch={() => window.location.reload()}
    />,
  );
}
