/** Runs a match off the main thread, so that a thinking computer never disturbs the animation. */
import type { Level } from '#ai/level.ts';
import type { Answer, DeckList, Side } from '#engine';
import { computerMatch, type Director } from '../director.ts';
import { lesson } from '../lesson/lesson.ts';
import type { Saved, Update } from '../protocol.ts';
import { LocalSession } from './localSession.ts';

export type ToWorker =
  | { t: 'computer'; decks: [DeckList, DeckList]; seed: string; level: Level; first?: Side; saved?: Saved }
  | { t: 'lesson'; saved?: Saved }
  | { t: 'answer'; answer: Answer; settled?: boolean }
  | { t: 'undo' }
  | { t: 'concede' };
export type FromWorker =
  /** `saved` is what it takes to go on from here, if that is possible. */
  { t: 'update'; update: Update; saved?: Saved } | { t: 'crashed'; message: string };

const post = (message: FromWorker): void => self.postMessage(message);
let session: LocalSession;

function start(director: Director, saved?: Saved): void {
  session = new LocalSession(
    director,
    (update, passing) => post({ t: 'update', update, ...(!passing && { saved: session.save() }) }),
    saved,
  );
  session.start();
}

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  try {
    if (data.t === 'computer') {
      const { t: _, saved, ...options } = data;
      start(computerMatch(options), saved);
    } else if (data.t === 'lesson') start(lesson(data.saved?.told), data.saved);
    else if (data.t === 'answer') session.answer(data.answer, data.settled);
    else if (data.t === 'undo') session.undo();
    else session.concede();
  } catch (error) {
    post({ t: 'crashed', message: error instanceof Error ? (error.stack ?? error.message) : String(error) });
  }
};
