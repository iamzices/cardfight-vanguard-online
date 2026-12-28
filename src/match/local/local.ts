/** Matches in this browser, against the computer or as the tutorial. Both run in a worker. */
import type { Level } from '#ai/level.ts';
import type { Answer, DeckList, Side } from '#engine';
import { Feed } from '../feed.ts';
import { BLASTER_BLADE, LESSON_DECK, OVERLORD, PARTNER_DECK } from '../lesson/decks.ts';
import { type Contestant, cardsOf, type MatchClient, type PlayerInfo, type Saved } from '../protocol.ts';
import { newSecret } from '../secret.ts';
import type { FromWorker, ToWorker } from './local.worker.ts';

const newWorker = (): Worker => new Worker(new URL('./local.worker.ts', import.meta.url), { type: 'module' });
/** One that has loaded the rules and every card already, and waits for a match. */
let spare: Worker | null = null;

/** Gets everything ready for a match in this browser, so that it begins at once, even if the connection is gone. */
export function prepareMatch(): void {
  if (spare) return;
  const worker = newWorker();
  worker.onerror = () => {
    if (spare === worker) spare = null;
  };
  spare = worker;
}

/** A match that runs in a worker in this browser. */
class WorkerMatch extends Feed implements MatchClient {
  readonly mode: MatchClient['mode'];
  readonly you: Side = 0;
  readonly players: [PlayerInfo, PlayerInfo];
  readonly cards: readonly string[];
  readonly fresh: boolean;
  /** Called with what it takes to continue this match later, whenever that has changed. */
  onSave: ((saved: Saved) => void) | null = null;
  /** Called if this match cannot be opened, now or ever. One that could not be loaded may only lack a connection. */
  onUnplayable: (() => void) | null = null;
  private readonly worker: Worker;

  constructor(
    mode: MatchClient['mode'],
    players: [PlayerInfo, PlayerInfo],
    decks: [DeckList, DeckList],
    start: ToWorker,
  ) {
    super();
    this.mode = mode;
    this.players = players;
    this.fresh = !('saved' in start);
    this.cards = [...new Set(decks.flatMap(cardsOf))];
    this.worker = spare ?? newWorker();
    spare = null;
    this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.t === 'update') {
        if (data.saved) this.onSave?.(data.saved);
        this.publish(data.update);
        return;
      }
      if (!this.latest) this.onUnplayable?.();
      this.fail(data.message);
    };
    this.worker.onerror = ({ message }) => this.fail(message || 'The match could not be loaded.');
    this.send(start);
  }

  private fail(message: string): void {
    console.error(message);
    this.setStatus('closed');
  }
  protected send(message: ToWorker): void {
    this.worker.postMessage(message);
  }
  answer(answer: Answer, settled?: boolean): void {
    this.send({ t: 'answer', answer, ...(settled && { settled }) });
  }
  concede(): void {
    this.send({ t: 'concede' });
  }
  /** Frees everything. The match cannot be used afterwards. */
  close(): void {
    this.worker.terminate();
    prepareMatch();
    this.listeners.clear();
    this.setStatus('closed');
  }
}

export interface LocalMatchOptions {
  you: Contestant;
  computer: Contestant;
  level: Level;
  /** Fixes shuffles and who goes first. Random when left out. */
  seed?: string;
  first?: Side;
  /** Continues this match instead of dealing a new one. */
  saved?: Saved;
}

/** A match against the computer. */
export class LocalMatch extends WorkerMatch {
  constructor({ you, computer, level, seed = newSecret(), first, saved }: LocalMatchOptions) {
    const decks: [DeckList, DeckList] = [you.deck, computer.deck];
    super('computer', [you.info, computer.info], decks, {
      t: 'computer',
      decks,
      seed,
      level,
      ...(first !== undefined && { first }),
      ...(saved && { saved }),
    });
  }
  undo(): void {
    this.send({ t: 'undo' });
  }
}

const playing = (name: string, { name: deckName, nation }: DeckList, cover: string): PlayerInfo => ({
  name,
  nation,
  deckName,
  cover,
});

/** The tutorial. */
export class LessonMatch extends WorkerMatch {
  constructor(playerName: string, saved?: Saved) {
    super(
      'lesson',
      [playing(playerName, LESSON_DECK, BLASTER_BLADE), playing('Partner', PARTNER_DECK, OVERLORD)],
      [LESSON_DECK, PARTNER_DECK],
      { t: 'lesson', ...(saved && { saved }) },
    );
  }
}
