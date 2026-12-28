/** Plays the game's sounds. Nothing is loaded, and nothing sounds before the player has touched the page. */
import { useSettings } from '../state/settings.ts';
import { SOUNDS, type SoundName } from './sounds.ts';
import { room } from './synth.ts';

export type { SoundName } from './sounds.ts';

interface Desk {
  ctx: AudioContext;
  /** Sounds go in here. */
  input: AudioNode;
  volume: GainNode;
}
let desk: Desk | null = null;

/** `null` where the browser has no web audio, or has it turned off. The match goes on without a sound then. */
function openDesk(): Desk | null {
  try {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const opened = { ctx, ...mix(ctx) };
    opened.volume.gain.value = loudness();
    return opened;
  } catch {
    return null;
  }
}
/** Loudness is felt in steps that grow, so the slider is squared. */
const loudness = (): number => useSettings.getState().volume ** 2 * 1.4;

/** Lets everything through a limiter, with a little of it coming back from the walls. */
export function mix(ctx: BaseAudioContext): { input: AudioNode; volume: GainNode } {
  const input = ctx.createGain();
  const walls = ctx.createGain();
  walls.gain.value = 0.2;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.16;
  const volume = ctx.createGain();
  input.connect(limiter);
  input.connect(walls).connect(room(ctx)).connect(limiter);
  limiter.connect(volume).connect(ctx.destination);
  return { input, volume };
}

/** What browsers take for a gesture. With a finger, that is only lifting it. */
const GESTURES = ['pointerdown', 'touchend', 'keydown'] as const;

/**
 * Browsers only allow sound after a gesture. The one that started the match is enough for most of them, the others
 * wait for the next. A phone call or a locked screen also ends it, so every gesture makes sure that it is on. Returns
 * what turns it off again: as long as it is on, a phone keeps its loudspeaker awake.
 */
export function readySound(): () => void {
  const open = (): void => {
    if (!useSettings.getState().sound) return;
    desk ??= openDesk();
    if (desk && desk.ctx.state !== 'running') void desk.ctx.resume().catch(() => {});
  };
  if (navigator.userActivation?.hasBeenActive) open();
  for (const gesture of GESTURES) window.addEventListener(gesture, open, { capture: true });
  return () => {
    for (const gesture of GESTURES) window.removeEventListener(gesture, open, { capture: true });
    void desk?.ctx.close();
    desk = null;
  };
}

/** `delay` is in milliseconds. */
export function play(name: SoundName, delay = 0): void {
  const { sound, volume } = useSettings.getState();
  if (!desk || !sound || volume <= 0 || desk.ctx.state !== 'running' || document.hidden) return;
  const { ctx, input } = desk;
  desk.volume.gain.setTargetAtTime(loudness(), ctx.currentTime, 0.01);
  SOUNDS[name]({ ctx, out: input, start: ctx.currentTime + 0.005 + delay / 1000 });
}
