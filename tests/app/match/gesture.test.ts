import { beforeEach, describe, expect, test } from 'vitest';
import { Gesture, type GestureTable, type Landing } from '#app/match/input/gesture.ts';

/** A table with a hand of cards 1 to 5, each 40 wide, along its lower edge at 500, and one unit, 9, above it. */
let playing: boolean;
/** Cards that could go somewhere. */
let movable: number[];
let done: string[];
let wait: (() => void) | null;
let gesture: Gesture;

beforeEach(() => {
  playing = false;
  movable = [1, 2, 3, 4, 5];
  done = [];
  wait = null;
  const table: GestureTable = {
    handCardAt: ({ x }) => Math.floor(x / 40) + 1,
    isAboveHand: ({ y }) => y < 480,
    isPlaying: () => playing,
    lift: (uid) => {
      if (movable.includes(uid)) done.push(`lift ${uid}`);
      return movable.includes(uid);
    },
    carry: ({ x, y }) => done.push(`carry ${x},${y}`),
    put: (where) => done.push(`put ${where}`),
    point: (uid) => done.push(`point ${uid}`),
    tap: ({ uid, pile }) => {
      done.push(`tap ${uid ?? pile ?? 'ground'}`);
      return uid === 9;
    },
    pick: (uid) => done.push(`pick ${uid}`),
    read: (uid) => done.push(`read ${uid}`),
    rush: (on) => done.push(on ? 'rush' : 'calm'),
    after: (_, run) => {
      wait = run;
      return () => {
        wait = null;
      };
    },
  };
  gesture = new Gesture(table);
});

const NOTHING = { uid: null, goal: null, pile: null };
const inHand = (uid: number, touch: boolean): Landing => ({
  at: { x: uid * 40 - 20, y: 520 },
  touch,
  thing: { ...NOTHING, uid },
  inHand: true,
});
const unit: Landing = { at: { x: 300, y: 200 }, touch: true, thing: { ...NOTHING, uid: 9 }, inHand: false };
const ground = (touch: boolean): Landing => ({
  at: { x: 300, y: 300 },
  touch,
  thing: NOTHING,
  inHand: false,
});

describe('a press', () => {
  test('is a tap if it hardly moves', () => {
    gesture.down(unit);
    gesture.move({ x: 305, y: 206 });
    gesture.up(0);
    expect(done).toEqual(['point null', 'tap 9']);
  });

  test('drags a card once it goes further, and puts it where it is let go of', () => {
    gesture.down(inHand(2, false));
    gesture.move({ x: 62, y: 521 });
    gesture.move({ x: 70, y: 400 });
    gesture.move({ x: 90, y: 300 });
    gesture.up(0);
    expect(done).toEqual(['lift 2', 'carry 70,400', 'carry 90,300', 'put here']);
  });

  test('means nothing if it goes further without a card that could be dragged', () => {
    movable = [];
    gesture.down(unit);
    gesture.move({ x: 300, y: 260 });
    gesture.up(0);
    expect(done).toEqual(['point null']);
  });

  test('puts the card back when it is called off, whatever the finger does after that', () => {
    gesture.down(inHand(2, false));
    gesture.move({ x: 70, y: 400 });
    gesture.cancel();
    gesture.move({ x: 90, y: 300 });
    gesture.up(0);
    expect(done).toEqual(['lift 2', 'carry 70,400', 'point null', 'put back']);
  });
});

describe('a finger on the hand', () => {
  test('slides along it, and picks the card it is let go of over', () => {
    gesture.down(inHand(1, true));
    gesture.move({ x: 60, y: 522 });
    gesture.move({ x: 100, y: 524 });
    gesture.up(0);
    expect(done).toEqual(['point 1', 'point 2', 'point 3', 'point null', 'pick 3']);
  });

  test('takes the card it has slid to when it goes up', () => {
    gesture.down(inHand(1, true));
    gesture.move({ x: 100, y: 520 });
    gesture.move({ x: 104, y: 470 });
    gesture.up(0);
    expect(done).toEqual([
      'point 1',
      'point 3',
      'point 3',
      'lift 3',
      'carry 104,470',
      'point null',
      'put here',
    ]);
  });

  test('only slides over cards that cannot go anywhere', () => {
    movable = [];
    gesture.down(inHand(1, true));
    gesture.move({ x: 24, y: 470 });
    gesture.up(0);
    expect(done).toEqual(['point 1', 'point 1', 'point null', 'pick 1']);
  });
});

describe('a press that lasts', () => {
  test('reads the card under a finger, and is no tap any more', () => {
    gesture.down(unit);
    wait?.();
    gesture.up(500);
    expect(done).toEqual(['read 9', 'point null']);
  });

  test('is still a tap for a mouse, which reads by resting on a card', () => {
    gesture.down({ ...unit, touch: false });
    wait?.();
    gesture.up(500);
    expect(done).toEqual(['tap 9']);
  });

  test('makes everything pass quickly while something is being shown, for as long as it lasts', () => {
    playing = true;
    gesture.down(ground(true));
    wait?.();
    expect(done).toEqual(['rush']);
    gesture.up(2000);
    expect(done).toEqual(['rush', 'point null', 'calm']);
    // A system message may take the finger away.
    gesture.down({ ...unit, touch: false });
    wait?.();
    gesture.cancel();
    expect(done.slice(3)).toEqual(['rush', 'point null', 'calm']);
  });

  test('does not wait any longer once it has moved', () => {
    gesture.down(unit);
    gesture.move({ x: 300, y: 260 });
    expect(wait).toBeNull();
  });
});

describe('a double click', () => {
  const click = (landing: Landing, now: number): void => {
    gesture.down({ ...landing, touch: false });
    gesture.up(now);
  };

  test('does not touch what has come to lie there after the first half was an answer', () => {
    click(unit, 0);
    click(unit, 200);
    expect(done).toEqual(['tap 9']);
    click(unit, 700);
    expect(done).toEqual(['tap 9', 'tap 9']);
  });

  test('counts twice on a card that was only chosen, because that confirms it', () => {
    click(inHand(2, false), 0);
    click(inHand(2, false), 200);
    expect(done).toEqual(['tap 2', 'tap 2']);
  });
});
