import { beforeEach, describe, expect, test } from 'vitest';
import type { Moment } from '#app/match/core/pace.ts';
import { Playback } from '#app/match/core/playback.ts';
import type { Beat, Decision, PlayerView } from '#engine';
import type { Step, Update } from '#match/protocol.ts';
import { scenario } from '../../support/scenario.ts';

const base = scenario({ me: { hand: 3 } }).match.view(0);
/** Views that can be told apart by their turn. */
const at = (turn: number): PlayerView => ({ ...base, turn });
const energy = (turn: number): Step => ({ beat: { t: 'energy', side: 0, delta: 1 }, view: at(turn) });
const decision = (id: number): Decision => ({ kind: 'battle', attackers: [], id, side: 0, source: null });
const update = (turn: number, steps: Step[] = [], change: Partial<Update> = {}): Update => ({
  steps,
  view: at(turn),
  decision: decision(turn),
  waiting: false,
  ...change,
});

/** Time that only passes when told to. */
class Clock {
  now = 0;
  private timers: { at: number; run: () => void }[] = [];
  after = (ms: number, run: () => void): (() => void) => {
    const timer = { at: this.now + ms, run };
    this.timers.push(timer);
    return () => {
      this.timers = this.timers.filter((t) => t !== timer);
    };
  };
  pass(ms: number): void {
    const end = this.now + ms;
    for (;;) {
      const next = this.timers.filter((t) => t.at <= end).toSorted((a, b) => a.at - b.at)[0];
      if (!next) break;
      this.now = next.at;
      this.timers = this.timers.filter((t) => t !== next);
      next.run();
    }
    this.now = end;
  }
}

let clock: Clock;
let speed: number;
let recorded: Step[];
let shown: Moment[];
let settled: Update[];
let haste: number;
let playback: Playback;

beforeEach(() => {
  clock = new Clock();
  speed = 1;
  recorded = [];
  shown = [];
  settled = [];
  playback = new Playback({
    record: (step) => recorded.push(step),
    show: (moment, fast) => {
      shown.push(moment);
      haste = fast;
    },
    hasten: (fast) => {
      haste = fast;
    },
    settle: (u) => settled.push(u),
    after: clock.after,
    now: () => clock.now,
    speed: () => speed,
  });
});

const turns = (list: { view: PlayerView }[]): number[] => list.map((x) => x.view.turn);

describe('playback', () => {
  test('shows the present at once when nothing has happened', () => {
    playback.push(update(1));
    expect(turns(settled)).toEqual([1]);
    expect(playback.busy).toBe(false);
  });

  test('plays steps one at a time and only then shows the question', () => {
    playback.push(update(4, [energy(1), energy(2), energy(3)]));
    expect(turns(shown)).toEqual([1]);
    expect(settled).toEqual([]);
    clock.pass(250);
    expect(turns(shown)).toEqual([1, 2]);
    clock.pass(10_000);
    expect(turns(shown)).toEqual([1, 2, 3]);
    expect(turns(settled)).toEqual([4]);
    expect(playback.busy).toBe(false);
  });

  test('plays faster at a higher speed', () => {
    const length = (at: number): number => {
      speed = at;
      const start = clock.now;
      playback.push(update(9, [energy(1), energy(2), energy(3)]));
      while (playback.busy) clock.pass(5);
      return clock.now - start;
    };
    const [slow, fast] = [length(1), length(2.5)];
    expect(slow / fast).toBeGreaterThan(2);
  });

  test('gives an ability of the opponent the same time to be read at every speed, but only once', () => {
    const ability: Beat = { t: 'ability', side: 1, uid: 9, def: 'D-BT05/005', text: 1 };
    const length = (fast: number): number => {
      speed = fast;
      const start = clock.now;
      playback.push(update(9, [{ beat: ability, view: at(8) }]));
      while (playback.busy) clock.pass(5);
      return clock.now - start;
    };
    expect(length(2.5)).toBeGreaterThan(1400);
    expect(length(1)).toBeLessThan(600);
  });

  test('continues with updates that arrive while it is busy, and skips questions that are out of date', () => {
    playback.push(update(2, [energy(1)]));
    playback.push(update(4, [energy(3)]));
    clock.pass(10_000);
    expect(turns(shown)).toEqual([1, 3]);
    expect(turns(settled)).toEqual([4]);
  });

  test('runs through the rest of one thing for somebody who has seen enough of it, and no further', () => {
    playback.push(update(4, [energy(1), energy(2), energy(3)]));
    clock.pass(40);
    playback.next();
    expect(haste).toBe(4);
    clock.pass(49);
    expect(turns(shown)).toEqual([1]);
    clock.pass(1);
    expect(turns(shown)).toEqual([1, 2]);
    expect(haste).toBe(1);
    clock.pass(200);
    expect(turns(shown)).toEqual([1, 2]);
  });

  test('does without the rest when asked twice', () => {
    playback.push(update(4, [energy(1), energy(2), energy(3)]));
    playback.next();
    playback.next();
    clock.pass(0);
    expect(turns(shown)).toEqual([1, 2]);
  });

  test('never lets a trigger pass unseen, however great the hurry', () => {
    const check: Beat = {
      t: 'check',
      side: 0,
      uid: 1,
      def: '',
      drive: true,
      trigger: 'heal',
      power: 10_000,
      index: 0,
      of: 1,
    };
    playback.push(update(3, [{ beat: check, view: at(1) }, energy(2)]));
    playback.rush(true);
    playback.next();
    playback.next();
    clock.pass(470);
    expect(turns(shown)).toEqual([1]);
    clock.pass(20);
    expect(turns(shown)).toEqual([1, 2]);
  });

  test('runs while a key is held down, even through what arrives meanwhile, and no longer than that', () => {
    playback.push(update(5, [energy(1), energy(2), energy(3), energy(4)]));
    playback.rush(true);
    expect(haste).toBeGreaterThan(5);
    clock.pass(250);
    expect(turns(settled)).toEqual([5]);
    playback.push(update(7, [energy(6)]));
    clock.pass(60);
    expect(turns(settled)).toEqual([5, 7]);
    playback.rush(false);
    playback.push(update(9, [energy(8)]));
    clock.pass(200);
    expect(turns(settled)).toEqual([5, 7]);
    clock.pass(100);
    expect(turns(settled)).toEqual([5, 7, 9]);
  });

  test('jumps to the present without losing anything from the record', () => {
    playback.push(update(4, [energy(1), energy(2), energy(3)]));
    playback.flush();
    expect(turns(recorded)).toEqual([1, 2, 3]);
    expect(turns(settled)).toEqual([4]);
    expect(playback.busy).toBe(false);
    clock.pass(10_000);
    expect(turns(settled)).toEqual([4]);
  });

  test('knows what it is leading up to', () => {
    playback.push(update(4, [energy(1), energy(2)]));
    expect(playback.ahead?.decision?.id).toBe(4);
    clock.pass(10_000);
    expect(playback.ahead).toBeNull();
  });

  test('falls silent once it is disposed of', () => {
    playback.push(update(4, [energy(1), energy(2)]));
    playback.dispose();
    clock.pass(10_000);
    expect(turns(shown)).toEqual([1]);
    expect(settled).toEqual([]);
  });

  test('records every step exactly once, in order, with what was there before', () => {
    const before: (number | undefined)[] = [];
    playback = new Playback({
      record: (_, view) => before.push(view?.turn),
      show: () => {},
      hasten: () => {},
      settle: () => {},
      after: clock.after,
      now: () => clock.now,
      speed: () => 1,
    });
    playback.push(update(3, [energy(1), energy(2)]));
    clock.pass(10_000);
    playback.push(update(5, [energy(4)]));
    clock.pass(10_000);
    expect(before).toEqual([undefined, 1, 3]);
  });
});

describe('moments', () => {
  const spot = (zone: 'hand' | 'circle' | 'deck' | 'trigger' | 'drop') => ({
    zone,
    side: 0 as const,
    circle: zone === 'circle' ? ('V' as const) : null,
  });
  const uid = base.sides[0].hand[0]!;

  test('holds a new vanguard up before it takes its place', () => {
    const beat: Beat = { t: 'move', why: 'ride', cards: [{ uid, from: spot('hand'), to: spot('circle') }] };
    playback.push(update(1));
    playback.push(update(3, [{ beat, view: at(2) }]));
    expect(shown[0]).toMatchObject({ view: { turn: 1 }, feature: [{ uid }] });
    clock.pass(1100);
    expect(shown[1]).toMatchObject({ view: { turn: 2 }, feature: [] });
  });

  test('keeps the card that was chosen for a ride in view while its price is paid', () => {
    const [ridden, price] = base.sides[0].hand as [number, number];
    const pay: Beat = {
      t: 'move',
      why: 'discard',
      cards: [{ uid: price, from: spot('hand'), to: spot('drop') }],
    };
    const ride: Beat = {
      t: 'move',
      why: 'ride',
      cards: [{ uid: ridden, from: spot('hand'), to: spot('circle') }],
    };
    playback.push(update(1));
    playback.push(
      update(4, [
        { beat: pay, view: at(2) },
        { beat: ride, view: at(3) },
      ]),
    );
    clock.pass(5000);
    expect(shown.map((m) => m.feature.map((card) => card.uid))).toEqual([[ridden], [ridden], []]);
    // Without a ride to follow, nothing is held up.
    playback.push(update(6, [{ beat: pay, view: at(5) }]));
    expect(shown.at(-1)?.feature).toEqual([]);
  });

  test('lets both vanguards stand up before the first turn, and only then', () => {
    const turn = (n: number): Step => ({ beat: { t: 'turn', side: 0, turn: n }, view: at(n) });
    playback.push(update(1, [turn(1)]));
    playback.push(update(2, [turn(2)]));
    clock.pass(10_000);
    expect(shown.map((m) => m.beat.t)).toEqual(['standUp', 'turn', 'turn']);
  });

  test('keeps a check face down first and turns it over after that', () => {
    const def = base.cards[uid]!.def!;
    const check: Beat = {
      t: 'check',
      side: 0,
      uid,
      def,
      drive: true,
      trigger: null,
      power: 0,
      index: 0,
      of: 1,
    };
    const move: Beat = { t: 'move', why: 'check', cards: [{ uid, from: spot('deck'), to: spot('trigger') }] };
    playback.push(
      update(3, [
        { beat: move, view: at(1) },
        { beat: check, view: at(2) },
      ]),
    );
    clock.pass(5000);
    expect(shown.map((m) => m.concealed)).toEqual([uid, null]);
    expect(shown.every((m) => m.feature[0]?.uid === uid)).toBe(true);
  });
});
