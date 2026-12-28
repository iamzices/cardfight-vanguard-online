/** The few physical things every sound effect is made of: moving air, a struck skin, struck metal, held notes. */

export interface Rig {
  ctx: BaseAudioContext;
  out: AudioNode;
  /** When the sound begins, on the context's clock. */
  start: number;
}

interface Timing {
  /** Seconds after the sound begins. */
  at?: number;
  length: number;
  gain: number;
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseFor(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

/** A gain that rises quickly and dies away like something real. */
function envelope({ ctx, start, out }: Rig, { at = 0, length, gain }: Timing, attack = 0.004): GainNode {
  const node = ctx.createGain();
  const t = start + at;
  node.gain.setValueAtTime(0.0001, t);
  node.gain.exponentialRampToValueAtTime(gain, t + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, length));
  node.connect(out);
  return node;
}

interface Air extends Timing {
  /** Colour of the air at the beginning and at the end, in hertz. */
  from: number;
  to: number;
  /** How narrow that colour is. Paper is wide, wind narrow. */
  focus?: number;
  type?: BiquadFilterType;
  attack?: number;
}
/** Paper sliding, a card cutting through the air, an explosion: all of it is filtered noise. */
export function air(rig: Rig, { from, to, focus = 0.8, type = 'bandpass', attack, ...timing }: Air): void {
  const { ctx, start } = rig;
  const { at = 0, length } = timing;
  const source = ctx.createBufferSource();
  source.buffer = noiseFor(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = focus;
  filter.frequency.setValueAtTime(from, start + at);
  filter.frequency.exponentialRampToValueAtTime(to, start + at + length);
  source.connect(filter).connect(envelope(rig, timing, attack));
  source.start(start + at, Math.random());
  source.stop(start + at + length + 0.02);
}

/** Overtones of a skin. A phone's speaker cannot play the lowest one, and the ear fills it in from the others. */
const SKIN: [ratio: number, gain: number, length: number][] = [
  [1, 1, 1],
  [2.1, 0.42, 0.62],
  [3.6, 0.26, 0.42],
  [5.8, 0.14, 0.26],
];
/** A large skin struck once: its pitch drops as it settles. */
export function drum(rig: Rig, { from, to, ...timing }: Timing & { from: number; to: number }): void {
  const { ctx, start } = rig;
  const { at = 0, length, gain } = timing;
  for (const [ratio, share, part] of SKIN) {
    const osc = ctx.createOscillator();
    const fade = length * part;
    osc.frequency.setValueAtTime(from * ratio, start + at);
    osc.frequency.exponentialRampToValueAtTime(to * ratio, start + at + length * 0.4);
    osc.connect(envelope(rig, { at, length: fade, gain: gain * share }, 0.003));
    osc.start(start + at);
    osc.stop(start + at + Math.max(fade, length * 0.4) + 0.02);
  }
}

/** How the overtones of struck metal relate to its pitch: unevenly, which is what makes it metal. */
const METAL = [1, 2.76, 5.4, 8.93];
const GLASS = [1, 2.32, 4.25, 6.63];

interface Strike extends Timing {
  pitch: number;
  of?: 'metal' | 'glass';
}
/** A blade, a shield, a bell. High overtones fade first. */
export function strike(rig: Rig, { pitch, of = 'metal', ...timing }: Strike): void {
  const { ctx, start } = rig;
  const { at = 0, length, gain } = timing;
  (of === 'metal' ? METAL : GLASS).forEach((ratio, i) => {
    if (pitch * ratio > 15_000) return;
    const osc = ctx.createOscillator();
    osc.frequency.value = pitch * ratio;
    const fade = length / (1 + i * 0.9);
    osc.connect(envelope(rig, { at, length: fade, gain: gain / (1 + i * 1.3) }, 0.002));
    osc.start(start + at);
    osc.stop(start + at + fade + 0.02);
  });
}

interface Swell extends Timing {
  notes: number[];
  /** Seconds until it is at its loudest. */
  rise?: number;
  type?: OscillatorType;
  /** Upper edge of its brightness, in hertz. */
  bright?: number;
}
/** Notes held together, slightly out of tune with each other, so that they sound like many. */
export function swell(
  rig: Rig,
  { notes, rise = 0.04, type = 'triangle', bright = 2400, ...timing }: Swell,
): void {
  const { ctx, start } = rig;
  const { at = 0, length, gain } = timing;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = bright;
  filter.connect(envelope(rig, { at, length, gain: gain / Math.sqrt(notes.length) }, rise));
  for (const pitch of notes)
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = pitch;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(start + at);
      osc.stop(start + at + length + 0.02);
    }
}

/** The room everything happens in: a short tail that lets hard sounds breathe. */
export function room(ctx: BaseAudioContext): ConvolverNode {
  const seconds = 1.3;
  const impulse = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let last = 0;
    let decay = 1;
    for (let i = 0; i < data.length; i++) {
      // Nobody hears the steps, and the first tap in a match does not have to wait for 100,000 powers.
      if (i % 64 === 0) decay = (1 - i / data.length) ** 3.2;
      // Walls swallow the high end, so the noise is smoothed as it decays.
      last += (Math.random() * 2 - 1 - last) * 0.42;
      data[i] = last * decay;
    }
  }
  const node = ctx.createConvolver();
  node.buffer = impulse;
  return node;
}
