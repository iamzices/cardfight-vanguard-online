import type { ConnectionStatus, MatchClient, Update } from './protocol.ts';

/**
 * The listening side of every `MatchClient`: updates and the state of the connection go out to whoever asks for them.
 */
export abstract class Feed implements Pick<MatchClient, 'status' | 'subscribe' | 'onStatus'> {
  status: ConnectionStatus = 'live';
  /** How things stand. That something was refused or taken back is only news for a moment. */
  protected latest: Omit<Update, 'refused' | 'undone'> | null = null;
  protected readonly listeners = new Set<(update: Update) => void>();
  private readonly statusListeners = new Set<(status: ConnectionStatus) => void>();
  /** Updates that nobody has listened to yet, such as the opening deal. */
  private readonly unheard: Update[] = [];

  subscribe(listener: (update: Update) => void): () => void {
    this.listeners.add(listener);
    // Whoever comes later gets the present without replaying the past.
    if (this.unheard.length) this.flush();
    else if (this.latest) listener({ ...this.latest, steps: [] });
    return () => this.listeners.delete(listener);
  }
  onStatus(listener: (status: ConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  setStatus(status: ConnectionStatus): void {
    if (status === this.status) return;
    this.status = status;
    for (const listener of this.statusListeners) listener(status);
  }
  /** Passes an update on as soon as somebody listens. */
  protected publish(update: Update): void {
    const { refused: _refused, undone: _undone, ...latest } = update;
    this.latest = latest;
    this.unheard.push(update);
    if (this.listeners.size) this.flush();
  }
  private flush(): void {
    for (const update of this.unheard.splice(0)) for (const listener of this.listeners) listener(update);
  }
}
