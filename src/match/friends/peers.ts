/**
 * Lines from one browser to another, over WebRTC. PeerJS introduces the two: its free public service knows whoever has
 * opened a room by the room's code. From then on they talk to each other directly, or through a relay where their
 * networks allow nothing else.
 */
import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import { newSecret } from '../secret.ts';
import type { Line } from './line.ts';

/** Nobody has a room under this code, the service does not answer, or there is no way between the two networks. */
export type Unreachable = 'notFound' | 'offline' | 'blocked';

/** The service knows the players of many other games as well. */
const addressOf = (name: string): string => `e41f07b2-${name}`;

const SECOND = 1000;
/** How long to wait for the service, and then for a way to the other browser, which takes a while through a relay. */
const FOR_SERVICE = 6 * SECOND;
const FOR_WAY = 20 * SECOND;
/** Between two attempts to be known to the service again. */
const PAUSE = 3 * SECOND;
/** How often each end asks whether the other is still there, and after how long a silence it is not. */
const PULSE = 3 * SECOND;
const SILENCE = 10 * SECOND;
const ASK = '?';
const HERE = '!';

// ── Finding each other ───────────────────────────────────────────────────────────────────────────

/** Where to find another service than the public one, if the site was built with an address. The tests do that. */
function service(): PeerOptions {
  const address = import.meta.env.VITE_BROKER;
  if (!address) return {};
  const { protocol, hostname, port, pathname } = new URL(address);
  const secure = protocol === 'wss:';
  return { host: hostname, port: Number(port) || (secure ? 443 : 80), path: pathname, secure };
}

/** Tells a browser what its network looks like from outside, which is all that most pairs of friends need. */
const MIRROR: RTCIceServer = { urls: 'stun:stun.l.google.com:19302' };

/**
 * Pass everything on between two browsers that cannot reach each other. Free, and without an account. Strict networks
 * let nothing through but what looks like a visit to a website, as the last address does. With more than four addresses
 * in all, browsers take longer to find a way. `/tools/relays/` shows which of them answer.
 */
export const RELAYS: RTCIceServer[] = [
  {
    urls: [
      'turn:turn.evan-brass.net',
      'turn:turn.evan-brass.net?transport=tcp',
      'turns:turn.evan-brass.net:443?transport=tcp',
    ],
    username: 'user',
    credential: 'password',
  },
];

/** Makes this browser known to the service. `token` lets it take up the same address again after a page reload. */
async function register(address: string, token: string): Promise<Peer | 'taken' | 'offline'> {
  // Only for those who play with friends.
  const peerjs = await import('peerjs').catch(() => null);
  if (!peerjs) return 'offline';
  const config = { iceServers: [MIRROR, ...RELAYS] };
  const peer = new peerjs.Peer(address, { ...service(), token, config });
  const outcome = await new Promise<'known' | 'taken' | 'offline'>((done) => {
    peer.once('open', () => done('known'));
    peer.once('error', ({ type }) => done(type === 'unavailable-id' ? 'taken' : 'offline'));
    setTimeout(() => done('offline'), FOR_SERVICE);
  });
  if (outcome === 'known') return peer;
  peer.destroy();
  return outcome;
}

/** Calls the room with this code. */
export async function dial(code: string): Promise<Line | Unreachable> {
  const peer = await register(addressOf(newSecret()), newSecret());
  if (typeof peer === 'string') return 'offline';
  const connection = peer.connect(addressOf(code), { reliable: true });
  const outcome = await new Promise<'open' | Unreachable>((done) => {
    connection.once('open', () => done('open'));
    connection.once('error', () => done('blocked'));
    peer.once('error', ({ type }) => done(type === 'peer-unavailable' ? 'notFound' : 'offline'));
    setTimeout(() => done('blocked'), FOR_WAY);
  });
  if (outcome !== 'open') {
    peer.destroy();
    return outcome;
  }
  // The two know each other now.
  peer.disconnect();
  return lineOver(connection, () => peer.destroy());
}

/** Opens a room under this code and hands over a line to everybody who calls. Returns how to close it. */
export async function listen(
  code: string,
  token: string,
  onLine: (line: Line) => void,
): Promise<(() => void) | 'taken' | 'offline'> {
  const peer = await register(addressOf(code), token);
  if (typeof peer === 'string') return peer;
  peer.on('connection', (connection) => connection.once('open', () => onLine(lineOver(connection))));
  // Friends who are here already do not need the service. One who has to come back does.
  const reappear = (): void => {
    if (peer.disconnected && !peer.destroyed) peer.reconnect();
  };
  peer.on('disconnected', () => setTimeout(reappear, PAUSE));
  const page = new AbortController();
  addEventListener('online', reappear, { signal: page.signal });
  document.addEventListener('visibilitychange', reappear, { signal: page.signal });
  return () => {
    page.abort();
    peer.destroy();
  };
}

// ── Staying in touch ─────────────────────────────────────────────────────────────────────────────

/**
 * WebRTC takes half a minute to notice that a page has gone, and never notices that a phone has put it to sleep. So
 * both ends keep asking whether the other is there.
 */
function lineOver(connection: DataConnection, onOver = (): void => {}): Line {
  let heard = Date.now();
  const over = new AbortController();
  const line: Line = {
    onText: () => {},
    onEnd: () => {},
    send: (text) => {
      if (connection.open) void connection.send(text);
    },
    end: () => void stop(true),
  };
  /** `flush` lets what was said before still arrive. Returns whether there was anything left to stop. */
  const stop = (flush: boolean): boolean => {
    if (over.signal.aborted) return false;
    over.abort();
    clearInterval(pulse);
    connection.close({ flush });
    setTimeout(onOver, SECOND);
    return true;
  };
  const lose = (flush = false): void => {
    if (stop(flush)) line.onEnd();
  };
  const pulse = setInterval(() => {
    if (Date.now() - heard > SILENCE) lose();
    else line.send(ASK);
  }, PULSE);
  connection.on('data', (data) => {
    if (over.signal.aborted) return;
    heard = Date.now();
    if (data === ASK) line.send(HERE);
    else if (data !== HERE) line.onText(data as string);
  });
  connection.on('close', () => lose());
  // The other end hears of it at once. This one may yet be brought back, by the browser's back button.
  addEventListener('pagehide', () => lose(true), { signal: over.signal });
  return line;
}
