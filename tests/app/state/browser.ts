/**
 * A pretend browser for the state of the app: every tab has its own address and memory, and all share what is stored.
 */
import { vi } from 'vitest';
import { Feed } from '#match/feed.ts';
import type { FromWorker, ToWorker } from '#match/local/local.worker.ts';

class Store {
  readonly kept = new Map<string, string>();
  /** As when the player has forbidden sites to store anything. */
  blocked = false;
  /** Nothing more fits in. */
  full = false;
  onChange: (key: string, oldValue: string | null, newValue: string | null) => void = () => {};

  getItem(key: string): string | null {
    if (this.blocked) throw new DOMException('Blocked', 'SecurityError');
    return this.kept.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    const before = this.getItem(key);
    if (this.full) throw new DOMException('Full', 'QuotaExceededError');
    this.kept.set(key, value);
    this.onChange(key, before, value);
  }
  removeItem(key: string): void {
    const before = this.getItem(key);
    if (this.kept.delete(key)) this.onChange(key, before, null);
  }
  /** As pages see it: whatever is stored can be listed like the properties of an object. */
  readonly listed = new Proxy(this, {
    get: (store, name) => {
      const value: unknown = Reflect.get(store, name);
      return typeof value === 'function' ? value.bind(store) : value;
    },
    ownKeys: (store) => [...store.kept.keys()],
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  });
}

/** The worker that runs a match, played by the test. */
export class PretendWorker {
  static all: PretendWorker[] = [];
  readonly told: ToWorker[] = [];
  onmessage: ((event: { data: FromWorker }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  ended = false;
  constructor() {
    PretendWorker.all.push(this);
  }
  postMessage(message: ToWorker): void {
    this.told.push(message);
  }
  terminate(): void {
    this.ended = true;
  }
  /** Something has happened in the match, after which it could go on from here another day. */
  moves(turn = 1): void {
    const update = { steps: [], view: { winner: null }, decision: null, waiting: false } as never;
    const saved = { match: { state: { turn } as never, since: [] } };
    this.onmessage?.({ data: { t: 'update', update, saved } });
  }
}

/** A match with a friend, as far as the state of the app asks about it. */
export class FriendMatch extends Feed {
  readonly mode = 'friend';
  readonly fresh: boolean;
  constructor(fresh = true) {
    super();
    this.fresh = fresh;
  }
}

export class Browser {
  readonly shared = new Store();
  readonly tabs: Tab[] = [];
  /** Opens a page in a new tab, with everything in it as if it had just been loaded. */
  async open(pathname = '/'): Promise<Tab> {
    const tab = new Tab(this, pathname);
    this.tabs.push(tab);
    await tab.load();
    return tab;
  }
}

type Modules = Awaited<ReturnType<typeof modules>>;
const modules = async () => ({
  ...(await import('#app/state/match.ts')),
  ...(await import('#app/state/place.ts')),
  ...(await import('#app/state/room.ts')),
  ...(await import('#app/state/reset.ts')),
  ...(await import('#app/state/decks.ts')),
  usePlayer: (await import('#app/state/player.ts')).usePlayer,
  useSettings: (await import('#app/state/settings.ts')).useSettings,
});

type Step = (state: unknown, title: string, to?: string) => void;

export class Tab {
  private readonly browser: Browser;
  readonly own = new Store();
  private window = new EventTarget();
  readonly address: { href: string; pathname: string; search: string; reload: () => void };
  private readonly history: { pushState: Step; replaceState: Step };
  /** How often the page has been loaded again. */
  reloads = 0;
  app!: Modules;

  constructor(browser: Browser, pathname: string) {
    this.browser = browser;
    this.address = {
      href: 'https://vanguard.test/',
      pathname,
      search: '',
      reload: () => {
        this.reloads += 1;
      },
    };
    const lead: Step = (_state, _title, to) => {
      if (to === undefined) return;
      const { pathname, search } = new URL(to, this.address.href);
      Object.assign(this.address, { pathname, search });
    };
    this.history = { pushState: lead, replaceState: lead };
  }
  /** Loads the page, or loads it again: only what is stored is still there. */
  async load(): Promise<void> {
    this.window = new EventTarget();
    this.enter();
    vi.resetModules();
    this.app = await modules();
  }
  /** Makes this the tab whose code is running. */
  enter(): this {
    const { shared, tabs } = this.browser;
    const { address: location, history } = this;
    vi.stubGlobal('window', Object.assign(this.window, { location, history, setTimeout }));
    vi.stubGlobal('localStorage', shared.listed);
    vi.stubGlobal('sessionStorage', this.own.listed);
    vi.stubGlobal('Worker', PretendWorker);
    shared.onChange = (key, oldValue, newValue) => {
      // Only the other tabs are told.
      for (const tab of tabs) if (tab !== this) tab.hears({ key, oldValue, newValue });
      this.enter();
    };
    return this;
  }
  private hears(change: { key: string; oldValue: string | null; newValue: string | null }): void {
    this.enter();
    this.window.dispatchEvent(Object.assign(new Event('storage'), change));
  }
  /** The worker of the match that was started last. */
  get worker(): PretendWorker {
    return PretendWorker.all.findLast((worker) => worker.told.length > 0 && !worker.ended)!;
  }
}
