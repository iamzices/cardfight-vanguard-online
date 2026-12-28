/**
 * Pretend browser tabs for matches between friends. Each has its own storage and timers, and the lines between them can
 * be cut at any time. Tabs of the same browser share a second storage, and locks. Stands in for `peers.ts` and for the
 * worker. Needs vitest's fake timers.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { vi } from 'vitest';
import type { KeptRoom } from '#match/friends/door.ts';
import type { SavedRoom } from '#match/friends/keeper.ts';
import type { Line } from '#match/friends/line.ts';
import type * as peers from '#match/friends/peers.ts';
import type { FromWorker, ToWorker } from '#match/friends/room.worker.ts';

/** How long everything takes to arrive, in milliseconds. */
const DELAY = 10;
/** Lets time pass, and whatever happens meanwhile. */
export const pass = (ms = 5 * DELAY): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

/** The tab whose code is running, and which of its pages. */
const here = new AsyncLocalStorage<{ tab: Tab; page: number }>();
const thisTab = (): Tab => here.getStore()!.tab;

/** Whatever is called back later belongs to the page that asked for it, and ends with it. */
function bound<A extends unknown[]>(action: (...args: A) => void): (...args: A) => void {
  const where = here.getStore();
  if (!where) return action;
  return (...args) => {
    if (where.tab.page === where.page) here.run(where, () => action(...args));
  };
}

/** What all tabs of a browser have in common. */
class Browser {
  readonly storage = new Map<string, string>();
  /** How to tell whoever holds a lock that another tab has taken it. */
  readonly locks = new Map<string, (why: DOMException) => void>();
}

export class Tab {
  readonly storage = new Map<string, string>();
  readonly browser: Browser;
  readonly net: Net;
  /** Goes up with every reload. */
  page = 1;
  hidden = false;
  private events = new Map<string, (() => void)[]>();

  /** In a browser of its own, or beside another tab. */
  constructor(net: Net, beside?: Tab) {
    this.net = net;
    this.browser = beside?.browser ?? new Browser();
  }

  /** Runs something as this tab. */
  run<T>(action: () => T): T {
    return here.run({ tab: this, page: this.page }, action);
  }
  listen(event: string, action: () => void): void {
    this.events.set(event, [...(this.events.get(event) ?? []), bound(action)]);
  }
  fire(event: string): void {
    for (const action of this.events.get(event) ?? []) action();
  }
  /** The page is gone, and everything in it but what it has stored. The same as closing the tab, for all others. */
  reload(): void {
    this.page += 1;
    this.events.clear();
    this.net.left(this);
  }
}

interface Pair {
  tabs: [Tab, Tab];
  cut: () => void;
}

/** The service that introduces browsers to each other, and everything between them. */
export class Net {
  /** Why nobody gets through right now. */
  trouble: peers.Unreachable | null = null;
  /** Codes that others use already. */
  readonly taken = new Set<string>();
  /** Text that never arrives, and takes the line with it. */
  loses: (text: string) => boolean = () => false;
  private readonly rooms = new Map<string, { tab: Tab; token: string; onLine: (line: Line) => void }>();
  private pairs: Pair[] = [];

  /** Makes this the net that all tabs use. */
  install(runRoom: (post: (message: FromWorker) => void) => (message: ToWorker) => void): void {
    const net = this;
    const { setTimeout: later, setInterval: often } = globalThis;
    vi.stubGlobal('setTimeout', (action: () => void, ms?: number) => later(bound(action), ms));
    vi.stubGlobal('setInterval', (action: () => void, ms?: number) => often(bound(action), ms));
    const storage = (place: () => Map<string, string>) => ({
      getItem: (key: string) => place().get(key) ?? null,
      setItem: (key: string, value: string) => void place().set(key, value),
      removeItem: (key: string) => void place().delete(key),
    });
    vi.stubGlobal(
      'sessionStorage',
      storage(() => thisTab().storage),
    );
    vi.stubGlobal(
      'localStorage',
      storage(() => thisTab().browser.storage),
    );
    vi.stubGlobal('navigator', {
      locks: {
        /** Only one who steals gets it from somebody else. All others wait, and here that is for ever. */
        request: (name: string, { steal = false }: LockOptions) =>
          new Promise((_, lose) => {
            const { locks } = thisTab().browser;
            if (locks.has(name) && !steal) return;
            locks.get(name)?.(new DOMException('Another tab has taken it.', 'AbortError'));
            locks.set(name, bound(lose));
          }),
      },
    });
    const listen = (event: string, action: () => void) => thisTab().listen(event, action);
    vi.stubGlobal('addEventListener', listen);
    vi.stubGlobal('document', {
      addEventListener: listen,
      get visibilityState() {
        return thisTab().hidden ? 'hidden' : 'visible';
      },
    });
    vi.stubGlobal(
      'Worker',
      class {
        onmessage: (event: { data: FromWorker }) => void = () => {};
        onerror: () => void = () => {};
        private readonly receive: (message: ToWorker) => void;
        private isOver = false;
        constructor() {
          net.workers.push(this);
          const tell = bound((data: FromWorker) => {
            if (!this.isOver) this.onmessage({ data });
          });
          // What goes to a worker and back is copied, so nothing can be shared by mistake.
          this.receive = runRoom((message) => {
            const copy = structuredClone(message);
            later(() => tell(copy), 1);
          });
        }
        postMessage(message: ToWorker): void {
          const copy = structuredClone(message);
          later(() => {
            if (!this.isOver) this.receive(copy);
          }, 1);
        }
        terminate(): void {
          this.isOver = true;
          net.stopped += 1;
        }
      },
    );
  }
  readonly workers: { onerror: () => void }[] = [];
  /** How many of them have been ended. */
  stopped = 0;

  readonly listen: typeof peers.listen = async (code, token, onLine) => {
    const room = { tab: thisTab(), token, onLine: bound(onLine) };
    await new Promise<void>((done) => setTimeout(done, DELAY));
    if (this.trouble) return 'offline';
    if (this.taken.has(code)) return 'taken';
    // Only whoever has opened the room under this code can do so again.
    const before = this.rooms.get(code);
    if (before && before.token !== token) return 'taken';
    this.rooms.set(code, room);
    return () => {
      if (this.rooms.get(code) === room) this.rooms.delete(code);
    };
  };
  readonly dial: typeof peers.dial = async (code) => {
    const tab = thisTab();
    await new Promise<void>((done) => setTimeout(done, DELAY));
    const room = this.rooms.get(code);
    if (this.trouble || !room) return this.trouble ?? 'notFound';
    const [mine, theirs] = this.join(tab, room.tab);
    room.onLine(theirs);
    return mine;
  };

  private join(a: Tab, b: Tab): [Line, Line] {
    let isOpen = true;
    const make = (tab: Tab, other: () => Line): Line => {
      const line: Line = {
        onText: () => {},
        onEnd: () => {},
        send: (text) => {
          if (!isOpen) return;
          if (this.loses(text)) pair.cut();
          else later(other(), (to) => to.onText(text));
        },
        end: () => {
          ended.add(line);
          if (isOpen) hangUp(other());
          setTimeout(() => (isOpen = false), 0);
        },
      };
      owners.set(line, { tab, page: tab.page });
      return line;
    };
    const ended = new Set<Line>();
    const owners = new Map<Line, { tab: Tab; page: number }>();
    const later = (line: Line, what: (line: Line) => void): void => {
      const { tab, page } = owners.get(line)!;
      tab.run(() => setTimeout(() => tab.page === page && what(line), DELAY));
    };
    /** Whoever has ended the line needs no telling. */
    const hangUp = (line: Line): void => later(line, (it) => ended.has(it) || it.onEnd());
    const first: Line = make(a, () => second);
    const second: Line = make(b, () => first);
    const pair: Pair = {
      tabs: [a, b],
      cut: () => {
        if (!isOpen) return;
        isOpen = false;
        for (const line of [first, second]) hangUp(line);
      },
    };
    this.pairs.push(pair);
    return [first, second];
  }

  /** Every line between two browsers is gone, and both ends notice. */
  cut(): void {
    for (const pair of this.pairs.splice(0)) pair.cut();
  }
  left(tab: Tab): void {
    for (const [code, room] of this.rooms) if (room.tab === tab) this.rooms.delete(code);
    for (const pair of this.pairs) if (pair.tabs.includes(tab)) pair.cut();
  }
}

/** The room of this tab, as the owner's browser has stored it. */
export function roomOf(tab: Tab): SavedRoom {
  const { code } = JSON.parse(tab.storage.get('vanguard.seat')!);
  const rooms: KeptRoom[] = JSON.parse(tab.browser.storage.get('vanguard.rooms')!);
  return rooms.find((own) => own.code === code)!.room;
}
