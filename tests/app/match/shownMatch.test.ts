import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Target } from '#app/match/modes/types.ts';
import { ShownMatch } from '#app/match/state/shownMatch.ts';
import { useSettings } from '#app/state/settings.ts';
import type { Answer, Circle } from '#engine';
import type { Flag } from '#engine/state.ts';
import type { ConnectionStatus, MatchClient, PlayerInfo, RoomRules, Step, Update } from '#match/protocol.ts';
import { type Scenario, type Setup, scenario } from '../../support/scenario.ts';

const RINO = 'D-SD01/003';
const BERSERK = 'D-BT02/028';
const OVERLORD = 'D-BT02/001';
const NEHALEM = 'D-BT02/027';
const CRITICAL = 'D-SD01/011'; // 15,000 shield

/** A client that answers when it is told to, like a friend who is far away. */
class SlowMatch implements MatchClient {
  readonly mode = 'friend';
  readonly you = 0;
  readonly status: ConnectionStatus = 'live';
  readonly players: [PlayerInfo, PlayerInfo] = [
    { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
    { name: 'Kai', nation: 'keter-sanctuary', deckName: '', cover: '' },
  ];
  readonly answers: Answer[] = [];
  rules?: RoomRules;
  undo?: () => void;
  readonly scene: Scenario;
  private listener: (update: Update) => void = () => {};

  constructor(setup: Setup) {
    this.scene = scenario(setup);
  }
  subscribe(listener: (update: Update) => void): () => void {
    this.listener = listener;
    this.send();
    return () => {};
  }
  onStatus(): () => void {
    return () => {};
  }
  answer(answer: Answer): void {
    this.answers.push(answer);
  }
  concede(): void {}

  update(steps: Step[] = [], change: Partial<Update> = {}): Update {
    const { match } = this.scene;
    const decision = match.decisionFor(0);
    return { steps, view: match.view(0), decision, waiting: !decision, ...change };
  }
  send(steps: Step[] = [], change: Partial<Update> = {}): void {
    this.listener(this.update(steps, change));
  }
  /** Carries out the oldest open answer and reports back, with something to look at on the way. */
  reply(busy = false): void {
    this.scene.match.answer(0, this.answers.at(-1)!);
    const view = this.scene.match.view(0);
    this.send(busy ? [{ beat: { t: 'energy', side: 0, delta: 1 }, view }] : []);
  }
}

const circle = (name: 'FL' | 'FR' | 'BL' | 'BR'): Target => ({ on: 'circle', side: 0, circle: name });
let client: SlowMatch;
let match: ShownMatch;
const state = () => match.store.getState();
function begin(setup: Setup): void {
  client = new SlowMatch(setup);
  match = new ShownMatch(client);
  match.start();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  useSettings.setState({ speed: 1, autoPay: false, autoOrder: false, guardHelp: true });
});
afterEach(() => vi.useRealTimers());

const MAIN: Setup = { me: { V: OVERLORD, hand: [RINO, BERSERK, RINO] } };

describe('answering', () => {
  test('sends one answer per question, however often things are pressed', () => {
    begin(MAIN);
    const [uid] = state().view!.sides[0].hand;
    expect(match.drop(uid!, circle('FL'))).toBe(true);
    match.pressMain();
    match.drop(uid!, circle('FR'));
    expect(client.answers).toEqual([{ kind: 'main', do: 'call', uid, circle: 'FL' }]);
    expect(state().sent).toBe(true);
  });

  test('takes a double click on an option or a waiting ability for one press as well', () => {
    begin({ phase: 'battle', me: { V: OVERLORD } });
    const move = { answer: { kind: 'battle', attacker: null } } as const;
    match.press({ move });
    client.send();
    expect(match.question()).not.toBeNull();
    match.press({ move });
    expect(client.answers).toHaveLength(1);
    vi.advanceTimersByTime(400);
    match.press({ move });
    expect(client.answers).toHaveLength(2);
  });

  test('takes a double click for one press, even if a new question appears in between', () => {
    begin({ phase: 'main', me: { V: OVERLORD } });
    match.pressMain();
    client.reply();
    expect(state().decision?.kind).toBe('battle');
    match.pressMain();
    expect(state().draft.aim).toBeNull();
    vi.advanceTimersByTime(500);
    match.pressMain();
    expect(state().draft.aim).toBe('end');
  });

  test('asks once more before a turn ends with a unit that could still hit, and waits for a calm answer', () => {
    begin({ phase: 'battle', me: { V: OVERLORD } });
    for (let i = 0; i < 6; i++) {
      match.pressMain();
      vi.advanceTimersByTime(200);
    }
    expect(client.answers).toHaveLength(0);
    // Anything else takes that back.
    match.cancel();
    expect(state().draft.aim).toBeNull();
    vi.advanceTimersByTime(500);
    match.pressMain();
    vi.advanceTimersByTime(500);
    match.pressMain();
    expect(client.answers).toEqual([{ kind: 'battle', attacker: null }]);
  });

  test('does not take impatience with what is being shown for an answer to what comes after it', () => {
    begin({ phase: 'main', me: { V: OVERLORD } });
    match.pressMain();
    client.reply(true);
    // Somebody hammers on a key until the show is over, and a little longer.
    for (let i = 0; i < 8; i++) {
      if (!match.pressMain()) match.next();
      vi.advanceTimersByTime(150);
    }
    expect(state()).toMatchObject({ decision: { kind: 'battle' }, draft: { aim: null } });
    vi.advanceTimersByTime(400);
    match.pressMain();
    expect(state().draft.aim).toBe('end');
  });

  test('keeps what was prepared when an answer is refused, and says why', () => {
    begin(MAIN);
    const [uid] = state().view!.sides[0].hand;
    match.tap(uid!);
    match.tapPlace(circle('BL'));
    client.send([], { refused: 'You cannot call that card.' });
    expect(state()).toMatchObject({
      sent: false,
      problem: 'You cannot call that card.',
      draft: { held: uid },
    });
    match.cancel();
    expect(state()).toMatchObject({ problem: null, draft: { held: null } });
  });
});

test('takes back whatever has been prepared, and says when there is nothing', () => {
  begin(MAIN);
  const open = { id: 90, side: 0, source: null } as const;
  const options = ['Draw a card', 'Counter-Charge 1', 'Soul-Charge 1'];
  client.send([], { decision: { ...open, kind: 'option', prompt: '', options, min: 1, max: 2 } });
  match.move({ draft: { picks: [1] } });
  expect(match.cancel()).toBe(true);
  expect(state().draft.picks).toEqual([]);
  expect(match.cancel()).toBe(false);
  const units = [state().view!.sides[0].circles.V!];
  const trigger = { kind: 'trigger', trigger: 'critical', power: 10_000, units, critical: true } as const;
  client.send([], { decision: { ...open, ...trigger } });
  match.move({ draft: { target: units[0]! } });
  expect(match.cancel()).toBe(true);
  expect(state().draft.target).toBeNull();
  expect(match.cancel()).toBe(false);
});

describe('a card that is picked up', () => {
  const BATTLE: Setup = { phase: 'battle', me: { V: 'BLANK/2', BC: RINO }, opp: { V: 'BLANK/3' } };
  const mine = (name: Circle): number => state().view!.sides[0].circles[name]!;

  test('attacks on its own, even if it could have boosted', () => {
    begin({ ...BATTLE, phase: 'main' });
    const flags: Flag[] = ['attacksFromCenterBack'];
    client.scene.match.game.modify({ on: [mine('BC')], flags }, 'turn', 0);
    match.pressMain();
    client.reply();
    match.tap(mine('V'));
    expect(match.pickUp(mine('BC'))).toBe(true);
    expect(state().draft).toMatchObject({ held: mine('BC') });
  });

  test('leaves everything as it was if it can go nowhere', () => {
    begin(BATTLE);
    match.tap(mine('V'));
    const before = state().draft;
    expect(match.pickUp(mine('BC'))).toBe(false);
    expect(state().draft).toEqual(before);
  });

  test('attacks without the boost that has been switched off, also after a target was looked at', () => {
    begin(BATTLE);
    match.tap(mine('V'));
    match.tap(mine('BC'));
    match.tap(state().view!.sides[1].circles.V!);
    expect(state().draft).toMatchObject({ held: mine('V'), boost: false, aim: '1:V' });
    expect(match.pickUp(mine('V'))).toBe(true);
    expect(state().draft).toMatchObject({ held: mine('V'), boost: false, aim: null });
  });

  test('joins those that have already been chosen to guard', () => {
    begin({
      active: 'opp',
      phase: 'battle',
      me: { V: OVERLORD, hand: [CRITICAL, RINO] },
      opp: { V: OVERLORD },
    });
    client.scene.attack('V', 'V');
    client.send();
    const [critical, rino] = state().view!.sides[0].hand;
    match.tap(critical!);
    expect(match.pickUp(rino!)).toBe(true);
    expect(state().draft.cards).toEqual([critical]);
  });
});

describe('input while things are moving', () => {
  test('is carried out at once when the next question is already known', () => {
    begin(MAIN);
    const [a, , b] = state().view!.sides[0].hand;
    match.drop(a!, circle('FL'));
    client.reply(true);
    expect(state().moment).not.toBeNull();
    expect(match.goalsFor(b!)).toHaveLength(5);
    expect(match.drop(b!, circle('FR'))).toBe(true);
    expect(state().moment).toBeNull();
    expect(client.answers.at(-1)).toEqual({ kind: 'main', do: 'call', uid: b, circle: 'FR' });
  });

  test('waits for the next question when that is still on its way', () => {
    begin(MAIN);
    const [a, , b] = state().view!.sides[0].hand;
    match.drop(a!, circle('FL'));
    expect(match.goalsFor(b!)).toHaveLength(5);
    expect(match.drop(b!, circle('FR'))).toBe(true);
    expect(client.answers).toHaveLength(1);
    client.reply();
    expect(client.answers.at(-1)).toEqual({ kind: 'main', do: 'call', uid: b, circle: 'FR' });
  });

  test('waits just as long for a question that comes after one the settings answer', () => {
    useSettings.setState({ autoPay: true });
    const setup: Setup = { me: { V: OVERLORD, FL: NEHALEM, soul: 3, hand: [RINO] } };
    const isCalledWhenDropped = (during: () => void): void => {
      begin(setup);
      const { circles, hand } = state().view!.sides[0];
      match.tap(circles.FL!);
      match.pressMain();
      client.reply(true);
      during();
      expect(match.goalsFor(hand[0]!)).toHaveLength(5);
      expect(match.drop(hand[0]!, circle('FR'))).toBe(true);
      vi.advanceTimersByTime(1000);
      expect(client.answers.at(-1)).toMatchObject({ kind: 'cards' });
      client.reply();
      expect(client.answers.at(-1)).toEqual({ kind: 'main', do: 'call', uid: hand[0], circle: 'FR' });
    };
    // While the use of the ability is still being shown, and while its cost is being paid.
    isCalledWhenDropped(() => expect(state().moment).not.toBeNull());
    isCalledWhenDropped(() => {
      vi.advanceTimersByTime(1000);
      expect(state()).toMatchObject({ moment: null, decision: null, sent: true });
    });
  });

  test('is dropped when it no longer makes sense', () => {
    begin({ me: { V: OVERLORD, FL: NEHALEM, hand: [RINO], soul: 1 } });
    const [uid] = state().view!.sides[0].hand;
    // Ending the main phase leads to the match phase, where nothing can be called.
    match.pressMain();
    expect(match.drop(uid!, circle('FR'))).toBe(true);
    client.reply();
    expect(state().decision?.kind).toBe('battle');
    expect(client.answers).toHaveLength(1);
  });

  test('is forgotten after a while', () => {
    begin(MAIN);
    const [a, , b] = state().view!.sides[0].hand;
    match.drop(a!, circle('FL'));
    match.drop(b!, circle('FR'));
    vi.advanceTimersByTime(5000);
    client.reply();
    expect(client.answers).toHaveLength(1);
  });

  test('means nothing during the opponent’s turn, when a tap only looks at a card', () => {
    begin({ active: 'opp', turn: 7, me: { V: OVERLORD, hand: [RINO] } });
    expect(state().decision).toBeNull();
    const [uid] = state().view!.sides[0].hand;
    expect(match.tap(uid!)).toBe(false);
    expect(match.goalsFor(uid!)).toEqual([]);
  });
});

describe('taking back a decision', () => {
  const lines = (): string[] => state().log.map(({ text }) => text);
  const energy = (delta: number) => ({
    beat: { t: 'energy' as const, side: 0 as const, delta },
    view: state().view!,
  });

  test('leads to where it was made, and the log says no more than it did then', () => {
    begin(MAIN);
    client.undo = vi.fn();
    client.send([energy(1)], { past: 0 });
    vi.runAllTimers();
    expect(lines()).toEqual(['You gain 1 energy']);
    match.undo();
    // There is nothing to take back yet.
    expect(client.undo).not.toHaveBeenCalled();

    match.pressMain();
    client.send([energy(2)], { past: 1 });
    vi.runAllTimers();
    match.pressMain();
    client.send([energy(3), energy(4)], { past: 2 });
    vi.advanceTimersByTime(1);
    // Not even in the middle of what came of it.
    expect(match.playing).toBe(true);
    match.undo();
    match.undo();
    expect(client.undo).toHaveBeenCalledTimes(1);
    expect(match.question()).toBeNull();
    // This was already on its way.
    client.send([energy(5)], { past: 2 });
    expect(match.question()).toBeNull();
    client.send([], { past: 1, undone: true, practice: true });
    expect(lines()).toEqual(['You gain 1 energy', 'You gain 2 energy']);
    expect(state()).toMatchObject({ past: 1, practice: true, moment: null });
    expect(match.question()).not.toBeNull();

    match.undo();
    client.send([], { past: 0, undone: true, practice: true });
    expect(lines()).toEqual(['You gain 1 energy']);
  });

  test('lets the player make it, even if the settings would by now', () => {
    begin({ me: { V: OVERLORD, FL: NEHALEM, damage: 2, soul: 3 } });
    client.scene.act('FL');
    useSettings.setState({ autoPay: true });
    client.send([], { past: 0, undone: true });
    const isPaying = state().decision?.kind === 'cards';
    expect([isPaying, client.answers]).toEqual([true, []]);
  });

  test('is over with the match', () => {
    begin(MAIN);
    client.undo = vi.fn();
    client.scene.match.concede(1);
    client.send([], { past: 3 });
    match.undo();
    expect(client.undo).not.toHaveBeenCalled();
  });
});

describe('settings', () => {
  test('pay with the suggested cards without asking', () => {
    useSettings.setState({ autoPay: true });
    begin({ me: { V: OVERLORD, FL: NEHALEM, soul: 3 } });
    const uid = state().view!.sides[0].circles.FL!;
    match.tap(uid);
    match.pressMain();
    client.reply();
    expect(client.answers.at(-1)).toMatchObject({ kind: 'cards', cards: [expect.any(Number)] });
    expect(state().decision).toBeNull();
  });
});

describe('guarding', () => {
  const attacked = (hand: string[], { damage = 0, boost = false } = {}): void => {
    begin({
      active: 'opp',
      turn: 7,
      phase: 'battle',
      me: { V: 'BLANK/3', hand, damage },
      opp: { V: 'BLANK/3', BC: 'BLANK/1' },
    });
    client.scene.attack('V', 'V', boost);
    client.send();
  };

  test('is over once the attack has been stopped', () => {
    attacked([CRITICAL, RINO]);
    match.tap(state().view!.sides[0].hand[0]!);
    match.pressMain();
    client.reply();
    expect(client.answers.at(-1)).toEqual({ kind: 'guard', do: 'done' });
    expect(state().decision).toBeNull();
  });

  test('goes on without guard help, whether it is the player or the room that has turned it off', () => {
    for (const [own, inRoom] of [
      [true, true],
      [false, true],
      [true, false],
    ] as const) {
      useSettings.setState({ guardHelp: own });
      attacked([CRITICAL, RINO]);
      client.rules = { guardHelp: inRoom, banList: true };
      match.tap(state().view!.sides[0].hand[0]!);
      match.pressMain();
      client.reply();
      expect(client.answers).toHaveLength(own && inRoom ? 2 : 1);
      expect(state().decision?.kind).toBe(own && inRoom ? undefined : 'guard');
    }
  });

  test('goes on while the attack still gets through, which takes a second press', () => {
    attacked([RINO, CRITICAL], { boost: true });
    match.tap(state().view!.sides[0].hand[0]!);
    match.pressMain();
    expect(client.answers).toHaveLength(0);
    vi.advanceTimersByTime(500);
    match.pressMain();
    client.reply();
    expect(client.answers).toHaveLength(1);
    expect(state().decision?.kind).toBe('guard');
  });

  test('is not given up by a single press when that loses the match', () => {
    attacked([CRITICAL], { damage: 5 });
    match.pressMain();
    vi.advanceTimersByTime(500);
    expect(client.answers).toHaveLength(0);
    match.pressMain();
    expect(client.answers).toEqual([{ kind: 'guard', do: 'done' }]);
  });

  test('asks only once about losing if there is nothing to guard with', () => {
    attacked(['D-BT09/040'], { damage: 5 }); // a normal order
    match.pressMain();
    expect(client.answers).toHaveLength(1);
  });
});

describe('notes in a tutorial', () => {
  const read = [
    { id: 'a', title: 'One', text: '' },
    { id: 'b', title: 'Two', text: '' },
  ];
  const task = { id: 'c', title: 'Three', text: '', task: {} };

  test('have to be read before anything can be done', () => {
    begin(MAIN);
    client.send([], { notes: read });
    const [uid] = state().view!.sides[0].hand;
    expect(match.pressMain()).toBe(false);
    expect(match.tap(uid!)).toBe(false);
    expect(match.goalsFor(uid!)).toEqual([]);
    match.nextNote();
    match.nextNote();
    expect(state().notes).toEqual([]);
    vi.advanceTimersByTime(400);
    expect(match.pressMain()).toBe(true);
    expect(client.answers).toHaveLength(1);
  });

  test('get in nobody’s way if they ask for something, and stay until the client has moved on', () => {
    begin(MAIN);
    client.send([], { notes: [task] });
    const [uid] = state().view!.sides[0].hand;
    expect(match.goalsFor(uid!)).toHaveLength(5);
    expect(match.tap(uid!)).toBe(true);
    expect(state()).toMatchObject({ draft: { held: uid }, notes: [task] });
    match.tapPlace(circle('FL'));
    client.send([], { refused: 'Not there.' });
    expect(state().notes).toEqual([task]);
    client.reply();
    expect(state().notes).toEqual([]);
  });

  test('do not let the tap that closes them press what lies beneath', () => {
    begin(MAIN);
    client.send([], { notes: [read[0]!] });
    match.nextNote();
    match.pressMain();
    expect(client.answers).toEqual([]);
    vi.advanceTimersByTime(400);
    match.pressMain();
    expect(client.answers).toHaveLength(1);
  });
});

describe('what an ability does', () => {
  const spot = (circle: 'FL' | 'FR' | null, zone: 'circle' | 'drop' | 'hand' = 'circle') => ({
    zone,
    side: 0 as const,
    circle,
  });
  const cause = (): number | null => state().cause?.uid ?? null;

  test('is known to come from the unit that used it, until the client goes on', () => {
    begin({ me: { V: OVERLORD, FL: NEHALEM }, opp: { FR: 'D-BT05/005' } });
    const view = client.scene.match.view(0);
    const unit = view.sides[0].circles.FL!;
    const blade = view.sides[1].circles.FR!;
    client.send([
      { beat: { t: 'ability', side: 1, uid: blade, def: 'D-BT05/005', text: 1 }, view },
      {
        beat: { t: 'move', why: 'retire', cards: [{ uid: unit, from: spot('FL'), to: spot(null, 'drop') }] },
        view,
      },
      { beat: { t: 'phase', side: 1, phase: 'battle' }, view },
    ]);
    const causes = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const beat = state().moment?.beat.t;
      if (beat) causes.add(`${beat} ${cause() === blade}`);
      vi.advanceTimersByTime(100);
    }
    expect([...causes]).toEqual(['ability true', 'move true', 'phase false']);
    expect(cause()).toBeNull();
  });

  test('is not what makes a unit go when another one is called to its circle', () => {
    begin({ me: { V: OVERLORD, FL: NEHALEM, hand: [RINO] }, opp: { FR: 'D-BT05/005' } });
    const view = client.scene.match.view(0);
    const unit = view.sides[0].circles.FL!;
    client.send([
      { beat: { t: 'ability', side: 0, uid: unit, def: NEHALEM, text: 1 }, view },
      {
        beat: { t: 'move', why: 'retire', cards: [{ uid: unit, from: spot('FL'), to: spot(null, 'drop') }] },
        view,
      },
      {
        beat: {
          t: 'move',
          why: 'normal',
          cards: [{ uid: view.sides[0].hand[0]!, from: spot(null, 'hand'), to: spot('FL') }],
        },
        view,
      },
    ]);
    expect(cause()).toBe(unit);
    vi.advanceTimersByTime(430);
    expect(state().moment?.beat).toMatchObject({ t: 'move', why: 'retire' });
    expect(cause()).toBeNull();
  });
});
