/** The way into a room, and the room that this browser keeps itself. */
import { newCode } from './code.ts';
import type { SavedRoom } from './keeper.ts';
import { type Line, shortLine } from './line.ts';
import { listen, type Unreachable } from './peers.ts';
import type { FromWorker, ToWorker } from './room.worker.ts';

/** What it takes to open a room again, under the code that it had. */
export interface KeptRoom {
  code: string;
  room: SavedRoom;
}

/** Where a player gets into a room, for the first time and after every lost connection. */
export interface Door {
  /** `null` until the room has one. */
  readonly code: string | null;
  /** Leads to the player's seat. */
  readonly token: string;
  /** `broken` and `elsewhere` are final, until the page is loaded again. */
  enter(): Promise<Line | Unreachable | 'broken' | 'elsewhere'>;
  close(): void;
}

const SECOND = 1000;
/** Between two attempts to be found under the old code again. */
const PAUSE = 2 * SECOND;
/** How long the friend may take to hear what was said last. */
const LAST_WORDS = 1.5 * SECOND;

/** A room that this browser keeps for itself and a friend, in a worker of its own. */
export class OwnDoor implements Door {
  code: string | null;
  readonly token: string;
  /** Another tab has opened it since, and has the room from then on. */
  isElsewhere = false;
  /** Has been open before. */
  private readonly isBack: boolean;
  private readonly worker: Worker;
  private readonly lines = new Map<number, Line>();
  private count = 0;
  /** Settles once the friend can find the room, with how to end that, or with `null` if it cannot be. */
  private open: Promise<(() => void) | null> | null = null;
  private isClosed = false;
  /** There is something for this browser to come back to. */
  private isKept: boolean;

  /** Opens a new room, or one that this browser has kept under its code. */
  constructor(
    token: string,
    onChange: (kept: KeptRoom) => void,
    room: SavedRoom,
    code: string | null = null,
  ) {
    this.token = token;
    this.code = code;
    this.isBack = code !== null;
    this.isKept = this.isBack;
    this.worker = new Worker(new URL('./room.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.t === 'changed') {
        if (this.isClosed) return;
        this.isKept = true;
        onChange({ code: this.code!, room: data.room });
      } else if (data.t === 'text') this.lines.get(data.id)?.send(data.text);
      else this.release(data.id)?.end();
    };
    // It could not be loaded, or something went very wrong in there.
    this.worker.onerror = () => this.breakOff();
    // In two tabs at once the match would go on in two ways. So the last one to open the room takes it from the other.
    navigator.locks
      ?.request(`vanguard.room.${token}`, { steal: true }, () => new Promise(() => {}))
      .catch(({ name }: DOMException) => {
        // A browser that may not store anything has no locks. No other tab can know of the room then.
        if (name !== 'AbortError') return;
        this.isElsewhere = true;
        this.breakOff();
      });
    this.post({ t: 'open', room });
  }
  private post(message: ToWorker): void {
    this.worker.postMessage(message);
  }

  /** For the player on this page. The friend's lines come in by themselves. */
  async enter(): Promise<Line | Unreachable | 'broken' | 'elsewhere'> {
    this.open ??= this.appear();
    // Whoever comes back need not wait until the friend can do the same.
    if (!this.isBack) await this.open;
    if (this.isClosed) return this.isElsewhere ? 'elsewhere' : this.isKept ? 'broken' : 'offline';
    if (this.code === null) return 'offline';
    const [mine, theirs] = shortLine();
    this.connect(theirs);
    return mine;
  }

  /** Leads a line into the room. */
  private connect(line: Line): void {
    if (this.isClosed) {
      line.end();
      return;
    }
    const id = this.count++;
    this.lines.set(id, line);
    line.onText = (text) => this.post({ t: 'text', id, text });
    line.onEnd = () => {
      if (this.release(id)) this.post({ t: 'end', id });
    };
    this.post({ t: 'line', id });
  }
  private release(id: number): Line | undefined {
    const line = this.lines.get(id);
    this.lines.delete(id);
    return line;
  }

  /** Makes the room known under a code that nobody else has, or once more under its own. */
  private async appear(): Promise<(() => void) | null> {
    while (!this.isClosed) {
      const code = this.code ?? newCode();
      const stop = await listen(code, this.token, (line) => this.connect(line));
      if (typeof stop === 'function') {
        this.code = code;
        return stop;
      }
      if (this.isBack) await new Promise((done) => setTimeout(done, PAUSE));
      else if (stop === 'offline') break;
    }
    return null;
  }

  /** Closes it, and ends the line of everybody who is in there. */
  private breakOff(): void {
    this.close();
    for (const id of this.lines.keys()) this.release(id)?.end();
  }
  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    setTimeout(async () => {
      this.worker.terminate();
      const stop = await this.open;
      stop?.();
    }, LAST_WORDS);
  }
}
