import { afterEach, beforeEach, expect, test, vi } from 'vitest';

/** An audio context that does nothing but remember whether it is on. */
class PretendContext {
  static all: PretendContext[] = [];
  state = 'suspended';
  sampleRate = 100;
  currentTime = 0;
  destination = this.node();
  constructor() {
    PretendContext.all.push(this);
  }
  private node(): object {
    const param = { value: 0, setTargetAtTime: () => {} };
    const node: object = new Proxy({}, { get: (_, name) => (name === 'connect' ? () => node : param) });
    return node;
  }
  createGain = () => this.node();
  createDynamicsCompressor = () => this.node();
  createConvolver = () => this.node();
  createBuffer = () => ({ getChannelData: () => new Float32Array(1) });
  resume = async () => {
    this.state = 'running';
  };
  close = async () => {
    this.state = 'closed';
  };
}

const press = (): boolean => window.dispatchEvent(new Event('pointerdown'));

beforeEach(() => {
  PretendContext.all = [];
  vi.resetModules();
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', { hidden: false });
});
afterEach(() => vi.unstubAllGlobals());

test('a browser without web audio stays silent, and nothing breaks', async () => {
  const { play, readySound } = await import('#app/audio/index.ts');
  const off = readySound();
  press();
  play('draw');
  vi.stubGlobal('AudioContext', () => {
    throw new Error('Turned off');
  });
  press();
  play('draw');
  off();
});

test('sound is on from the first gesture until the match is left', async () => {
  vi.stubGlobal('AudioContext', PretendContext);
  const { readySound } = await import('#app/audio/index.ts');
  const off = readySound();
  expect(PretendContext.all).toHaveLength(0);
  press();
  press();
  expect(PretendContext.all.map(({ state }) => state)).toEqual(['running']);
  off();
  press();
  expect(PretendContext.all.map(({ state }) => state)).toEqual(['closed']);
});
