/** Finding the service that introduces two browsers to each other. */
import { afterEach, expect, test, vi } from 'vitest';
import { listen } from '#match/friends/peers.ts';

const asked = vi.hoisted(() => vi.fn());
vi.mock('peerjs', () => ({
  Peer: class {
    constructor(_address: string, options: object) {
      asked(options);
    }
    once(event: string, tell: (error: { type: string }) => void): void {
      if (event === 'error') tell({ type: 'network' });
    }
    destroy(): void {}
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each([
  ['wss://peers.example.com', { host: 'peers.example.com', port: 443, path: '/', secure: true }],
  ['wss://example.com:9000/peers', { host: 'example.com', port: 9000, path: '/peers', secure: true }],
  ['ws://127.0.0.1:5177', { host: '127.0.0.1', port: 5177, path: '/', secure: false }],
])('a site built with %s looks for the service there', async (address, place) => {
  vi.stubEnv('VITE_BROKER', address);
  await listen('CODE', 'token', () => {});
  expect(asked).toHaveBeenLastCalledWith(expect.objectContaining(place));
});
