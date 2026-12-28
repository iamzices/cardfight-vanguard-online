/** What everything in a match sounds like. All original, made from the pieces in `synth.ts`. */
import { air, drum, type Rig, strike, swell } from './synth.ts';

// Everything tonal belongs to the same chord, so that sounds can overlap without clashing.
const D2 = 73.4;
const A2 = 110;
const D3 = 146.8;
const F3 = 174.6;
const A3 = 220;
const D4 = 293.7;
const FS4 = 370;
const A4 = 440;
const D5 = 587.3;
const E5 = 659.3;
const FS5 = 740;
const A5 = 880;
const D6 = 1174.7;

const slide = (rig: Rig, at = 0, gain = 0.85): void =>
  air(rig, { at, from: 1500, to: 5200, length: 0.1, gain, focus: 0.6, attack: 0.02 });
/** A card put down with intent. */
const snap = (rig: Rig, at = 0, gain = 0.5): void => {
  air(rig, { at, from: 4200, to: 1500, length: 0.04, gain: gain * 1.7, focus: 0.5 });
  drum(rig, { at, from: 190, to: 74, length: 0.13, gain: gain * 1.1 });
};
/** Something heavy meeting something heavier. */
const slam = (rig: Rig, at = 0, gain = 1): void => {
  drum(rig, { at, from: 128, to: 34, length: 0.62, gain });
  drum(rig, { at, from: 240, to: 60, length: 0.16, gain: gain * 0.6 });
  air(rig, { at, type: 'lowpass', from: 3600, to: 180, length: 0.36, gain: gain * 0.6, focus: 0.3 });
  air(rig, { at, from: 1900, to: 620, length: 0.16, gain: gain * 0.95, focus: 0.7 });
};

export const SOUNDS = {
  /** A button in a control: small and exact. */
  button: (rig) => {
    air(rig, { from: 3200, to: 2000, length: 0.03, gain: 0.75, focus: 1.1 });
    strike(rig, { pitch: 1650, length: 0.07, gain: 0.13 });
  },
  draw: (rig) => {
    slide(rig);
    air(rig, { at: 0.09, from: 5200, to: 3000, length: 0.035, gain: 0.6, focus: 0.7 });
  },
  shuffle: (rig) => {
    for (let i = 0; i < 7; i++)
      air(rig, { at: i * 0.034, from: 1900 + i * 180, to: 3600, length: 0.04, gain: 0.5, focus: 0.8 });
  },
  /** A card turning over. */
  turn: (rig) => air(rig, { from: 1700, to: 4600, length: 0.09, gain: 0.85, focus: 0.7, attack: 0.02 }),
  call: (rig) => {
    slide(rig, 0, 0.5);
    snap(rig, 0.11);
  },
  retire: (rig) => air(rig, { from: 3400, to: 600, length: 0.24, gain: 0.8, focus: 0.7, attack: 0.02 }),
  ability: (rig) => {
    strike(rig, { pitch: D5, of: 'glass', length: 0.5, gain: 0.12 });
    strike(rig, { at: 0.07, pitch: A5, of: 'glass', length: 0.6, gain: 0.1 });
  },
  energy: (rig) => strike(rig, { pitch: D6, of: 'glass', length: 0.34, gain: 0.2 }),

  /** Two decks face each other. */
  clash: (rig) => {
    air(rig, { from: 380, to: 5200, length: 0.16, gain: 0.4, focus: 1, attack: 0.12 });
    slam(rig, 0.12, 0.9);
    strike(rig, { at: 0.12, pitch: 247, length: 1.7, gain: 0.22 });
    strike(rig, { at: 0.13, pitch: 370, length: 1.2, gain: 0.12 });
    swell(rig, {
      at: 0.14,
      notes: [D2, A2, D3],
      length: 1.5,
      gain: 0.34,
      rise: 0.03,
      type: 'sawtooth',
      bright: 1100,
    });
  },
  /** Two beats for the words, and then both vanguards stand. */
  standUp: (rig) => {
    drum(rig, { from: 130, to: 52, length: 0.34, gain: 0.7 });
    drum(rig, { at: 0.4, from: 130, to: 52, length: 0.34, gain: 0.8 });
    air(rig, { at: 0.45, from: 300, to: 4800, length: 0.38, gain: 0.3, focus: 1.4, attack: 0.34 });
    slam(rig, 0.82, 0.8);
    swell(rig, { at: 0.82, notes: [D3, A3, D4, FS4], length: 1.5, gain: 0.4, rise: 0.03, bright: 2600 });
    for (const [i, pitch] of [D5, A5, D6].entries())
      strike(rig, { at: 0.84 + i * 0.09, pitch, length: 1, gain: 0.08 });
  },
  /** The table is handed over. */
  handover: (rig) => {
    air(rig, { from: 260, to: 2600, length: 0.34, gain: 0.36, focus: 0.9, attack: 0.14 });
    drum(rig, { at: 0.2, from: 120, to: 48, length: 0.42, gain: 0.55 });
    swell(rig, { at: 0.16, notes: [D3, A3], length: 0.75, gain: 0.2, rise: 0.05 });
  },
  /** The new vanguard is held up. */
  raise: (rig) => {
    air(rig, { from: 320, to: 5200, length: 0.95, gain: 0.26, focus: 1.6, attack: 0.7 });
    swell(rig, { notes: [D3, A3, D4], length: 1.05, gain: 0.26, rise: 0.75, bright: 3000 });
    for (const [i, pitch] of [D5, FS5, A5, D6].entries())
      strike(rig, { at: 0.18 + i * 0.13, pitch, of: 'glass', length: 0.6, gain: 0.06 });
  },
  /** And comes down on its circle. */
  ride: (rig) => {
    air(rig, { from: 900, to: 3800, length: 0.2, gain: 0.34, focus: 1.1, attack: 0.15 });
    slam(rig, 0.21);
    strike(rig, { at: 0.21, pitch: 185, length: 1.5, gain: 0.2 });
    swell(rig, {
      at: 0.21,
      notes: [D2, A2, D3, FS4],
      length: 1.3,
      gain: 0.42,
      rise: 0.02,
      type: 'sawtooth',
      bright: 1300,
    });
  },
  persona: (rig) => {
    slam(rig, 0, 0.7);
    swell(rig, { notes: [D3, FS4, A4, D5], length: 1.5, gain: 0.4, rise: 0.06, bright: 3200 });
    for (const [i, pitch] of [A4, D5, FS5, A5].entries())
      strike(rig, { at: 0.16 + i * 0.1, pitch, length: 0.8, gain: 0.09 });
  },

  attack: (rig) => {
    air(rig, { from: 700, to: 4600, length: 0.2, gain: 0.5, focus: 1.3, attack: 0.09 });
    strike(rig, { at: 0.13, pitch: 1240, length: 0.42, gain: 0.1 });
    drum(rig, { at: 0.16, from: 170, to: 62, length: 0.22, gain: 0.5 });
  },
  guard: (rig) => {
    snap(rig, 0.12, 0.4);
    strike(rig, { at: 0.12, pitch: 415, length: 0.36, gain: 0.16 });
  },
  hit: (rig) => {
    slam(rig, 0, 0.95);
    air(rig, { from: 5200, to: 900, length: 0.24, gain: 0.34, focus: 0.5 });
  },
  blocked: (rig) => {
    strike(rig, { pitch: 311, length: 0.9, gain: 0.28 });
    strike(rig, { pitch: 466, length: 0.6, gain: 0.14 });
    drum(rig, { from: 210, to: 80, length: 0.2, gain: 0.5 });
  },
  damage: (rig) => {
    drum(rig, { from: 170, to: 52, length: 0.34, gain: 0.7 });
    air(rig, { from: 2400, to: 700, length: 0.12, gain: 0.9, focus: 0.7 });
    strike(rig, { pitch: 466, of: 'glass', length: 0.34, gain: 0.2 });
  },

  /** A check about to be turned over: held breath. */
  suspense: (rig) => {
    slide(rig, 0, 0.6);
    swell(rig, {
      at: 0.05,
      notes: [D2, D3, A3],
      length: 0.7,
      gain: 0.34,
      rise: 0.4,
      type: 'sawtooth',
      bright: 900,
    });
  },
  /** The same when everything depends on it: a heart beats twice, and nothing else can be heard. */
  heartbeat: (rig) => {
    for (const at of [0.06, 0.56]) {
      drum(rig, { at, from: 84, to: 40, length: 0.22, gain: 1 });
      drum(rig, { at: at + 0.17, from: 70, to: 36, length: 0.26, gain: 0.7 });
    }
    swell(rig, {
      at: 0.1,
      notes: [D2, A2],
      length: 1.1,
      gain: 0.22,
      rise: 0.8,
      type: 'sawtooth',
      bright: 420,
    });
  },
  /** Hexagons lock into a wall that nothing gets through. */
  wall: (rig) => {
    for (let i = 0; i < 7; i++)
      strike(rig, { at: i * 0.035, pitch: 620 + i * 70, of: 'glass', length: 0.16, gain: 0.08 });
    slam(rig, 0.42, 0.6);
    strike(rig, { at: 0.42, pitch: 311, length: 1.5, gain: 0.26 });
    strike(rig, { at: 0.42, pitch: 622, length: 1.1, gain: 0.12 });
  },
  /** A unit is put on over another one. */
  dress: (rig) => {
    air(rig, { from: 700, to: 5200, length: 0.34, gain: 0.3, focus: 1.4, attack: 0.2 });
    snap(rig, 0.24, 0.7);
    for (const [i, pitch] of [A4, D5, A5].entries())
      strike(rig, { at: 0.26 + i * 0.07, pitch, of: 'glass', length: 0.7, gain: 0.1 });
  },
  critical: (rig) => {
    slam(rig, 0, 0.75);
    for (const [i, pitch] of [A4, E5, A5].entries())
      strike(rig, { at: i * 0.06, pitch, length: 1.1, gain: 0.16 });
  },
  drawTrigger: (rig) => {
    slide(rig, 0, 0.8);
    slide(rig, 0.1, 0.8);
    swell(rig, { notes: [D4, A4], length: 0.8, gain: 0.22, rise: 0.03 });
    for (const [i, pitch] of [D5, A5].entries())
      strike(rig, { at: 0.08 + i * 0.11, pitch, of: 'glass', length: 0.8, gain: 0.14 });
  },
  front: (rig) => {
    drum(rig, { from: 140, to: 46, length: 0.32, gain: 0.8 });
    drum(rig, { at: 0.15, from: 160, to: 52, length: 0.4, gain: 0.9 });
    swell(rig, {
      at: 0.14,
      notes: [D3, A3, D4],
      length: 0.9,
      gain: 0.36,
      rise: 0.05,
      type: 'sawtooth',
      bright: 1700,
    });
  },
  heal: (rig) => {
    swell(rig, { notes: [D4, FS4, A4, E5], length: 1.4, gain: 0.32, rise: 0.12, bright: 2600 });
    for (const [i, pitch] of [FS5, A5, D6].entries())
      strike(rig, { at: 0.1 + i * 0.12, pitch, of: 'glass', length: 0.9, gain: 0.08 });
  },
  over: (rig) => {
    slam(rig);
    slam(rig, 0.42, 0.7);
    swell(rig, {
      notes: [D2, A2, D3, A3, D4, FS4],
      length: 2.6,
      gain: 0.6,
      rise: 0.2,
      type: 'sawtooth',
      bright: 2300,
    });
    for (let i = 0; i < 12; i++)
      strike(rig, {
        at: 0.1 + i * 0.075,
        pitch: [D5, FS5, A5, D6][i % 4]! * (i > 7 ? 1.5 : 1),
        of: 'glass',
        length: 1.1,
        gain: 0.08,
      });
  },

  /** The hit that ends the match. */
  final: (rig) => {
    slam(rig, 0, 1);
    slam(rig, 0.26, 0.8);
    slam(rig, 0.56, 1);
    air(rig, { at: 0.56, type: 'lowpass', from: 6000, to: 120, length: 1.3, gain: 0.6, focus: 0.3 });
    swell(rig, {
      at: 0.56,
      notes: [D2, A2],
      length: 1.6,
      gain: 0.5,
      rise: 0.02,
      type: 'sawtooth',
      bright: 900,
    });
  },
  win: (rig) => {
    for (const [i, notes] of [
      [D3, A3, D4],
      [A3, D4, FS4],
      [D4, FS4, A4, D5],
    ].entries())
      swell(rig, {
        at: i * 0.24,
        notes,
        length: i === 2 ? 2.2 : 0.5,
        gain: 0.42,
        rise: 0.02,
        type: 'sawtooth',
        bright: 2100,
      });
    drum(rig, { at: 0.48, from: 130, to: 40, length: 0.6, gain: 0.8 });
    for (const [i, pitch] of [D5, FS5, A5, D6].entries())
      strike(rig, { at: 0.5 + i * 0.09, pitch, length: 1.4, gain: 0.08 });
  },
  lose: (rig) => {
    swell(rig, { notes: [D3, F3, A3], length: 1.1, gain: 0.34, rise: 0.05, bright: 1100 });
    swell(rig, { at: 0.55, notes: [D2, A2, F3], length: 2, gain: 0.4, rise: 0.1, bright: 800 });
    drum(rig, { at: 0.55, from: 90, to: 32, length: 0.9, gain: 0.6 });
  },
} satisfies Record<string, (rig: Rig) => void>;

export type SoundName = keyof typeof SOUNDS;
