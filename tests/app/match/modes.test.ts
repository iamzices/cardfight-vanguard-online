import { describe, expect, test } from 'vitest';
import { Board } from '#app/match/core/board.ts';
import { automatic } from '#app/match/modes/automatic.ts';
import { modeFor, readingFor, stagingFor, startDraft, trayFor } from '#app/match/modes/index.ts';
import { tapCard } from '#app/match/modes/touch.ts';
import type { Draft, Goal, Move, Q, Target } from '#app/match/modes/types.ts';
import { targetKey } from '#app/match/modes/types.ts';
import type { DecisionKind, DecisionOf, PlayerView } from '#engine';
import type { PlayerInfo } from '#match/protocol.ts';
import { type Scenario, type Setup, scenario } from '../../support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
  { name: 'Kai', nation: 'keter-sanctuary', deckName: '', cover: '' },
];
const RINO = 'D-SD01/003'; // grade 1, boosts
const NEHALEM = 'D-BT02/027'; // grade 2, has an [ACT]
const BERSERK = 'D-BT02/028'; // grade 2
const OVERLORD = 'D-BT02/001'; // grade 3, persona ride
const ARCS = 'D-BT01/011'; // overDress onto Trickstar
const TRICKSTAR = 'D-SD01/009';
const PERFECT = 'D-BT01/031';
const WIND = 'D-SD01/015'; // an order
const DAYLIGHT = 'DZ-BT01/EX36'; // Music
/** History's Strongest Loser, Kojiro Sasaki, and a unit with [Völundr] that he can hold. */
const [KOJIRO, HRIST] = ['D-TB02/006', 'D-TB02/019'];
const SEED = 'DZ-SS05/089'; // grade 0, a growth factor for the next one
const BABY = 'DZ-SS05/019'; // Explosive Growth

const view = scenario().match.view(0);
function ask<K extends DecisionKind>(
  d: Omit<DecisionOf<K>, 'id' | 'side' | 'source'>,
  of: PlayerView = view,
): Q<K> {
  const decision = { id: 1, side: 0, source: null, ...d } as unknown as DecisionOf<K>;
  const board = new Board(of, PLAYERS);
  return { d: decision, board, draft: startDraft(decision, board) };
}
/** The question a prepared match is asking you. */
function asked<K extends DecisionKind>(t: Scenario, kind: K): Q<K> {
  const d = t.expect(kind, 'me');
  const board = new Board(t.match.view(0), PLAYERS);
  return { d, board, draft: startDraft(d, board) };
}
const main = (me: Setup['me'], setup: Setup = {}): Q<'main'> => asked(scenario({ me, ...setup }), 'main');

const tap = <K extends DecisionKind>(q: Q<K>, uid: number): Move => tapCard(q, uid);
const drop = <K extends DecisionKind>(q: Q<K>, uid: number | null, at: Target, tapped = false): Move =>
  modeFor(q).drop(uid, at, tapped);
const goals = <K extends DecisionKind>(q: Q<K>, uid: number): Goal[] => modeFor(q).goals(uid);
const labels = <K extends DecisionKind>(q: Q<K>): string[] =>
  modeFor(q)
    .actions()
    .map((a) => a.label);
const press = <K extends DecisionKind>(q: Q<K>, label: string): Move =>
  modeFor(q)
    .actions()
    .find((a) => a.label === label)?.move ?? null;
const apply = <K extends DecisionKind>(q: Q<K>, move: Move): Q<K> => {
  if (!move || !('draft' in move)) throw new Error(`expected a changed draft, got ${JSON.stringify(move)}`);
  return { ...q, draft: { ...q.draft, ...(move.draft as Partial<Draft>) } };
};
const mine = (circle: 'V' | 'FL' | 'FR' | 'BL' | 'BC' | 'BR'): Target => ({ on: 'circle', side: 0, circle });
const theirs = (circle: 'V' | 'FL' | 'FR'): Target => ({ on: 'circle', side: 1, circle });

describe('who goes first', () => {
  const q = ask<'first'>({ kind: 'first' }, scenario({ me: { V: RINO }, opp: { V: RINO } }).match.view(0));

  test('is settled by a button or by tapping the vanguard that shall begin', () => {
    expect(labels(q)).toEqual(['Go first', 'Go second']);
    expect(press(q, 'Go second')).toEqual({ answer: { kind: 'first', first: false } });
    const spots = modeFor(q).spots();
    expect(spots.map((s) => [targetKey(s.at), s.say])).toEqual([
      ['0:V', 'Go first'],
      ['1:V', 'Go second'],
    ]);
    expect(drop(q, null, mine('V'), true)).toEqual({ answer: { kind: 'first', first: true } });
    expect(drop(q, null, theirs('V'), true)).toEqual({ answer: { kind: 'first', first: false } });
  });
});

describe('the opening hand', () => {
  test('is kept unless cards are tapped, which can be undone', () => {
    const hand = scenario({ me: { hand: 5 } }).match.view(0).sides[0].hand;
    const q = ask<'mulligan'>({ kind: 'mulligan', hand }, scenario({ me: { hand: 5 } }).match.view(0));
    expect(press(q, 'Keep')).toEqual({ answer: { kind: 'mulligan', cards: [] } });
    const chosen = apply(q, tap(q, hand[1]!));
    expect(press(chosen, 'Redraw 1')).toEqual({ answer: { kind: 'mulligan', cards: [hand[1]] } });
    expect(apply(chosen, tap(chosen, hand[1]!)).draft.cards).toEqual([]);
  });
});

describe('riding', () => {
  const next = (hand: string[]): Q<'ride'> =>
    asked(scenario({ phase: 'ride', me: { V: RINO, ride: [NEHALEM], hand } }), 'ride');

  test('is ready to go at once: the next vanguard with a card to discard', () => {
    const q = next([BERSERK, OVERLORD]);
    expect(q.draft.held).toBe(q.d.deck[0]);
    expect(q.d.discard).toContain(q.draft.cards[0]);
    expect(press(q, 'Ride')).toEqual({
      answer: { kind: 'ride', uid: q.d.deck[0], discard: q.draft.cards[0] },
    });
    expect(stagingFor(q).stage).toEqual(q.d.deck);
  });

  test('lets another card be discarded, and a second tap on it confirms', () => {
    const q = next([BERSERK, OVERLORD]);
    const other = q.d.discard.find((uid) => uid !== q.draft.cards[0])!;
    const changed = apply(q, tap(q, other));
    expect(changed.draft.cards).toEqual([other]);
    expect(tap(changed, other)).toEqual({ answer: { kind: 'ride', uid: q.d.deck[0], discard: other } });
  });

  test('neither prefers nor suggests a unit that would leave the vanguard where it is', () => {
    const of = scenario({ me: { V: NEHALEM, hand: [BERSERK, OVERLORD] } }).match.view(0);
    const [same, higher] = of.sides[0].hand as [number, number];
    const q = ask<'ride'>(
      { kind: 'ride', deck: [], discard: [], suggest: [], hand: [same, higher], persona: [] },
      of,
    );
    expect(q.draft.held).toBeNull();
    expect(labels(q)).toEqual(['Skip']);
    const marks = modeFor(q).marks();
    expect(marks.get(same)).toMatchObject({ look: 'ready', weak: true });
    expect(marks.get(higher)?.weak).toBeUndefined();
    // Unless it is a persona ride, which the match knows and the names alone may not show.
    const persona = ask<'ride'>(
      { kind: 'ride', deck: [], discard: [], suggest: [], hand: [same], persona: [same] },
      of,
    );
    expect(persona.draft.held).toBe(same);
    expect(labels(persona)).toEqual(['Persona ride', 'Skip']);
    expect(modeFor(persona).marks().get(same)).toMatchObject({ sign: 'persona' });
  });

  // Yumi Sawamura has no [Power], and Yuya has some.
  test.each(['DZ-BT16/EX25', 'DZ-BT16/EX24'])(
    'does not suggest a unit that the vanguard is going to take from the ride deck by itself: %s',
    (id) => {
      const DRAGON = 'DZ-BT16/EX37';
      const q = asked(scenario({ phase: 'ride', me: { V: DRAGON, ride: [id], hand: [RINO] } }), 'ride');
      expect([q.draft.held, labels(q), modeFor(q).say()]).toEqual([null, ['Skip'], 'Ride phase.']);
      expect(modeFor(q).marks().get(q.d.deck[0]!)).toEqual({ look: 'ready', weak: true });
      // Whoever wants to ride it all the same still can.
      const chosen = apply(q, tap(q, q.d.deck[0]!));
      expect([labels(chosen), modeFor(chosen).say()]).toEqual([
        ['Ride', 'Skip'],
        'Ride phase. Choose a card to discard for the ride.',
      ]);
    },
  );

  test('never discards the very card that is dragged onto the vanguard', () => {
    const q = next([BERSERK, OVERLORD]);
    const [ridable] = q.d.hand;
    const move = drop(q, ridable!, mine('V'));
    expect(move).toEqual({ answer: { kind: 'ride', uid: ridable } });
  });

  test('calls a persona ride by its name and offers it first', () => {
    const q = asked(scenario({ phase: 'ride', me: { V: OVERLORD, hand: [OVERLORD, RINO] } }), 'ride');
    expect(labels(q)).toEqual(['Persona ride', 'Skip']);
    expect(press(q, 'Persona ride')).toEqual({ answer: { kind: 'ride', uid: q.draft.held } });
  });
});

describe('the main phase', () => {
  test('puts a hand card on an empty circle with a tap or a drag', () => {
    const q = main({ V: OVERLORD, hand: [RINO] });
    const [uid] = q.d.call as [number];
    const held = apply(q, tap(q, uid));
    expect(goals(held, uid).map((g) => targetKey(g.at))).toEqual(['0:FL', '0:FR', '0:BL', '0:BC', '0:BR']);
    const answer = { answer: { kind: 'main', do: 'call', uid, circle: 'BL' } };
    expect(drop(held, uid, mine('BL'), true)).toEqual(answer);
    expect(drop(q, uid, mine('BL'))).toEqual(answer);
  });

  test('asks for a second tap before a unit is lost, but trusts a drag', () => {
    const q = main({ V: OVERLORD, FL: BERSERK, hand: [RINO] });
    const [uid] = q.d.call as [number];
    const held = apply(q, tap(q, uid));
    expect(goals(held, uid).find((g) => targetKey(g.at) === '0:FL')).toMatchObject({
      sign: 'drop',
      tone: 'bad',
    });
    const aimed = apply(held, drop(held, uid, mine('FL'), true));
    expect(labels(aimed)).toEqual(['Call', 'Cancel']);
    const answer = { answer: { kind: 'main', do: 'call', uid, circle: 'FL' } };
    expect(drop(aimed, uid, mine('FL'), true)).toEqual(answer);
    expect(drop(q, uid, mine('FL'))).toEqual(answer);
  });

  test('says that Music is replaced, as it is no unit that could be retired', () => {
    const q = main({ V: OVERLORD, FL: BERSERK, BC: DAYLIGHT, hand: [RINO] });
    const [uid] = q.d.call as [number];
    const held = apply(q, tap(q, uid));
    const said = new Map(goals(held, uid).map((g) => [targetKey(g.at), g.say]));
    expect([said.get('0:FL'), said.get('0:BC')]).toEqual(['Call here and retire', 'Call here and replace']);
    const aimed = apply(held, drop(held, uid, mine('BC'), true));
    expect(modeFor(aimed).actions()[0]!.say).toBe('Call, replacing Daylight');
  });

  test('needs no second tap for a unit that stays beneath the card with Explosive Growth', () => {
    const q = main({ V: OVERLORD, FL: SEED, FR: BERSERK, hand: [BABY] });
    const [uid] = q.d.call as [number];
    const held = apply(q, tap(q, uid));
    const all = new Map(goals(held, uid).map((g) => [targetKey(g.at), g]));
    expect(all.get('0:FL')).toMatchObject({ sign: 'stack', say: 'Place over Bebebebe' });
    expect(all.get('0:FR')).toMatchObject({ sign: 'drop', tone: 'bad' });
    const answer = { answer: { kind: 'main', do: 'call', uid, circle: 'FL' } };
    expect(drop(held, uid, mine('FL'), true)).toEqual(answer);
  });

  test('ends with a battle on the first turn only if a unit can attack even then', () => {
    const t = scenario({ turn: 1, me: { V: 'DZ-SS05/030', hand: ['DZ-SS05/031'] } });
    expect(labels(asked(t, 'main'))).toEqual(['End turn']);
    expect(labels(asked(t.act('V'), 'main'))).toEqual(['Battle']);
  });

  test('offers both ways when a card can be stacked on the unit or called over it', () => {
    const q = main({ V: OVERLORD, FR: TRICKSTAR, hand: [ARCS] });
    const [uid] = q.d.call as [number];
    const open = apply(q, drop(q, uid, mine('FR')));
    expect(labels(open)).toEqual(['overDress', 'Call', 'Cancel']);
    expect(press(open, 'overDress')).toMatchObject({ answer: { do: 'dress', uid } });
  });

  test('calls a unit with [Völundr], or arms the vanguard with it', () => {
    const q = main({ V: KOJIRO, hand: [HRIST] });
    const [uid] = q.d.order as [number];
    const held = apply(q, tap(q, uid));
    expect(goals(held, uid).map((g) => targetKey(g.at))).toEqual([
      ...['0:FL', '0:FR', '0:BL', '0:BC', '0:BR'],
      '0:V',
    ]);
    expect(stagingFor(held)).toMatchObject({ stage: [], raised: [uid] });
    expect(drop(held, uid, mine('BC'), true)).toEqual({
      answer: { kind: 'main', do: 'call', uid, circle: 'BC' },
    });
    const armed = { answer: { kind: 'main', do: 'order', uid } };
    expect(labels(held)).toEqual(['Arm', 'Cancel']);
    expect([press(held, 'Arm'), drop(held, uid, mine('V'), true)]).toEqual([armed, armed]);
  });

  test('asks for a second tap before it arms a vanguard that has something to use itself', () => {
    const q = main({ V: KOJIRO, FL: RINO, hand: [HRIST], damage: 1 }, { opp: { drop: 1 } });
    const [uid] = q.d.order as [number];
    const held = apply(q, tap(q, uid));
    const aimed = apply(held, drop(held, uid, mine('V'), true));
    expect(labels(aimed)).toEqual(['Arm', 'Cancel']);
    const armed = { answer: { kind: 'main', do: 'order', uid } };
    expect([drop(aimed, uid, mine('V'), true), drop(q, uid, mine('V'))]).toEqual([armed, armed]);
  });

  describe('an XoverDress', () => {
    const [PRAYER_A, PRAYER_B] = ['D-BT10/019', 'DZ-SS15/Re06'];
    const board = { V: OVERLORD, FL: TRICKSTAR, FR: PRAYER_A, BR: PRAYER_B, hand: ['D-BT06/002'] };
    const start = () => {
      const q = main({ ...board, BL: RINO });
      const at = (circle: 'FL' | 'FR' | 'BL' | 'BR'): number => q.board.unitAt(0, circle)!;
      return { q, uid: q.d.dress[0]!.uid, trick: at('FL'), a: at('FR'), b: at('BR'), rino: at('BL') };
    };
    const marked = (q: Q<'main'>) => modeFor(q).marks();

    test('can go to every circle, and tells where a unit would be lost', () => {
      const { q, uid } = start();
      const all = new Map(goals(q, uid).map((g) => [targetKey(g.at), g]));
      expect([...all.keys()]).toEqual(['0:FL', '0:FR', '0:BL', '0:BC', '0:BR']);
      expect(all.get('0:BL')).toMatchObject({ sign: 'drop', tone: 'bad' });
      for (const free of ['0:FL', '0:FR', '0:BR', '0:BC']) expect(all.get(free)!.sign).toBe('stack');
    });

    test('starts with units that nobody has to make room for, and exchanges them at a tap', () => {
      const { q, uid, trick, a, b } = start();
      const first = apply(q, drop(q, uid, mine('BR')));
      expect(first.draft.cards.toSorted()).toEqual([trick, b].toSorted());
      expect(marked(first).get(b)).toMatchObject({ look: 'chosen', sign: 'stack' });
      expect(marked(first).get(a)).toMatchObject({ look: 'ready' });
      const other = apply(first, tap(first, a));
      expect(other.draft.cards.toSorted()).toEqual([trick, a].toSorted());
      // Now the unit at the back would be lost.
      expect(goals(other, uid)).toMatchObject([{ sign: 'drop', tone: 'bad' }]);
      expect(press(other, 'XoverDress')).toMatchObject({
        answer: { do: 'dress', uid, circle: 'BR', onto: expect.arrayContaining([trick, a]) },
      });
      // There is only one Trickstar, so it stays.
      expect(apply(other, tap(other, trick)).draft).toEqual(other.draft);
    });

    test('is confirmed by tapping its circle again', () => {
      const { q, uid } = start();
      const open = apply(q, drop(q, uid, mine('BC'), true));
      expect(drop(open, uid, mine('BC'), true)).toMatchObject({ answer: { do: 'dress', circle: 'BC' } });
    });

    test('is taken back whole', () => {
      const { q, uid } = start();
      const open = apply(q, drop(q, uid, mine('BC')));
      expect(apply(open, press(open, 'Cancel')).draft).toEqual(q.draft);
      expect(apply(open, tap(open, uid)).draft).toEqual(q.draft);
    });
  });

  test('swaps the units of a column by dragging either one', () => {
    const q = main({ V: OVERLORD, FL: BERSERK, BL: RINO });
    const front = q.board.unitAt(0, 'FL')!;
    expect(goals(q, front).map((g) => targetKey(g.at))).toEqual(['0:BL']);
    expect(drop(q, front, mine('BL'))).toEqual({
      answer: { kind: 'main', do: 'move', from: 'FL', to: 'BL' },
    });
  });

  test('shows the text of an ability and a button that names its cost', () => {
    const q = main({ V: OVERLORD, FL: NEHALEM, soul: 2 });
    const uid = q.board.unitAt(0, 'FL')!;
    expect(modeFor(q).marks().get(uid)).toMatchObject({ look: 'ready', sign: 'ability' });
    const held = apply(q, tap(q, uid));
    expect(labels(held)[0]).toBe('Soul-Blast 1');
    expect(readingFor(held)[0]).toMatchObject({ def: NEHALEM });
    expect(press(held, 'Soul-Blast 1')).toMatchObject({ answer: { do: 'act', uid } });
  });

  test('does not point at an ability that would come to nothing, but lets it be used', () => {
    const [LETTUCE, FAILTE] = ['DZ-BT10/108', 'DZ-BT10/062'];
    const [useful, idle] = [[FAILTE], []].map((drop) => {
      const q = main({ V: OVERLORD, FL: LETTUCE, drop });
      const uid = q.board.unitAt(0, 'FL')!;
      const [use] = modeFor(apply(q, tap(q, uid))).actions();
      return [modeFor(q).marks().has(uid), use!.off ?? false, use!.weak ?? false];
    });
    expect(useful).toEqual([true, false, false]);
    expect(idle).toEqual([false, false, true]);
  });

  test('offers several abilities of one unit by their texts, since their costs can be the same', () => {
    const WILISTA = 'D-LBT01/004'; // Soul-Blasts one ruby for power, or one sapphire for company
    const q = main({ V: WILISTA, soul: ['D-LBT01/055', 'D-LBT01/116'] });
    const uid = q.board.unitAt(0, 'V')!;
    const held = apply(q, tap(q, uid));
    const texts = modeFor(held).abilities();
    expect(texts).toMatchObject([
      { def: WILISTA, text: 1, move: { answer: { do: 'act', uid } } },
      { def: WILISTA, text: 2, move: { answer: { do: 'act', uid } } },
    ]);
    expect(texts[0]!.move).not.toEqual(texts[1]!.move);
    // The list takes the place of the text and the button that a single ability has.
    expect([labels(held), readingFor(held)]).toEqual([['Cancel'], []]);
    expect(stagingFor(held).tucked).toBe(true);
  });

  test('ends the turn instead of going to battle on the very first turn', () => {
    expect(labels(main({ hand: 1 }))).toEqual(['Battle']);
    expect(labels(main({ hand: 1 }, { turn: 1 }))).toEqual(['End turn']);
  });
});

describe('attacking', () => {
  const fight = (setup: Setup = {}): Q<'battle'> =>
    asked(
      scenario({
        phase: 'battle',
        me: { V: OVERLORD, FL: BERSERK, BL: RINO },
        opp: { FL: 'BLANK/3', FR: 'BLANK/1' },
        ...setup,
      }),
      'battle',
    );

  test('aims at the vanguard and boosts unless told otherwise', () => {
    const q = fight();
    const uid = q.board.unitAt(0, 'FL')!;
    const held = apply(q, tap(q, uid));
    expect(held.draft).toMatchObject({ held: uid, target: q.board.vanguard(1), boost: true });
    const booster = q.board.unitAt(0, 'BL')!;
    expect(apply(held, tap(held, booster)).draft.boost).toBe(false);
    expect(press(held, 'Attack')).toEqual({
      answer: { kind: 'battle', attacker: uid, target: q.board.vanguard(1), boost: true },
    });
  });

  test('leaves out a booster that has fallen below zero, but does not forbid it', () => {
    const q = fight();
    const uid = q.board.unitAt(0, 'FL')!;
    const booster = q.board.unitAt(0, 'BL')!;
    q.board.view.cards[booster]!.power = -2000;
    const held = apply(q, tap(q, uid));
    expect(held.draft.boost).toBe(false);
    expect(drop(q, uid, theirs('V'))).toMatchObject({ answer: { attacker: uid, boost: false } });
    expect(apply(held, tap(held, booster)).draft.boost).toBe(true);
  });

  test('shows by how much every target would be hit or missed', () => {
    const q = fight();
    const uid = q.board.unitAt(0, 'FL')!;
    const notes = (of: Q<'battle'>) =>
      Object.fromEntries(goals(of, uid).map((g) => [targetKey(g.at), [g.note, g.tone]]));
    const boosted = apply(q, tap(q, uid));
    expect(notes(boosted)).toMatchObject({ '1:V': ['+5,000', 'good'], '1:FR': ['+10,000', 'good'] });
    const alone = apply(boosted, { draft: { boost: false } });
    expect(notes(alone)).toMatchObject({ '1:V': ['−3,000', 'bad'] });
  });

  test('attacks at the first tap if it would hit, and at the second if it would not', () => {
    const q = fight();
    const uid = q.board.unitAt(0, 'FL')!;
    const held = apply(q, tap(q, uid));
    expect(drop(held, uid, theirs('V'), true)).toMatchObject({ answer: { attacker: uid } });
    const weak = apply(held, { draft: { boost: false } });
    const aimed = apply(weak, drop(weak, uid, theirs('V'), true));
    expect(drop(aimed, uid, theirs('V'), true)).toMatchObject({ answer: { attacker: uid, boost: false } });
  });

  test('announces the damage it would do', () => {
    const q = fight();
    const held = apply(q, tap(q, q.board.unitAt(0, 'FL')!));
    expect(modeFor(held).threat()).toEqual({ side: 1, damage: 1 });
  });

  test('reads out a second question as well, for whoever does not see the button change', () => {
    const q = fight();
    expect(modeFor(q).say()).toBe('Battle phase. Choose a unit to attack with.');
    expect(modeFor(apply(q, press(q, 'End turn'))).say()).toBe('End turn? 2 units can still attack.');
  });
});

describe('guarding', () => {
  const attacked = (me: Setup['me']): Q<'guard'> => {
    const t = scenario({ active: 'opp', turn: 7, phase: 'battle', me: { V: OVERLORD, ...me } });
    t.attack('V', 'V');
    return asked(t, 'guard');
  };

  test('puts chosen cards on the guardian circle at once and counts them', () => {
    const q = attacked({ hand: ['D-SD01/011', RINO] });
    const [uid] = q.d.hand as [number];
    const chosen = apply(q, tap(q, uid));
    expect(stagingFor(chosen)).toMatchObject({ guards: [uid], tall: true });
    expect(modeFor(chosen).actions()[0]).toMatchObject({
      label: 'Guard',
      note: { sign: 'shield', text: '+15,000' },
    });
    expect(apply(q, drop(q, uid, { on: 'guard' })).draft.cards).toEqual([uid]);
  });

  test('says why the attack does no harm: it falls short by itself, or guardians have stopped it', () => {
    const weak = (me: Setup['me']) =>
      scenario({
        active: 'opp',
        turn: 7,
        phase: 'battle',
        me: { V: OVERLORD, ...me },
        opp: { FL: 'BLANK/1' },
      }).attack('FL', 'V');
    const said = (t: ReturnType<typeof weak>) => modeFor(asked(t, 'guard')).actions()[0]!.say;
    expect(said(weak({ hand: 1 }))).toBe('No guard: the attack falls short');
    const guarded = weak({ hand: ['D-SD01/011', RINO] }).guard('D-SD01/011');
    expect(said(guarded)).toBe('Done: the attack is stopped');
  });

  test('shows a unit that goes along to the guardian circle next to the one that takes it', () => {
    const q = attacked({ FL: 'DZ-SS05/016', BL: 'DZ-SS05/076' });
    const { FL, BL } = q.board.mine.circles;
    const looks = (of: Q<'guard'>) => [FL!, BL!].map((uid) => modeFor(of).marks().get(uid)?.look);
    expect(looks(q)).toEqual(['ready', undefined]);
    const chosen = apply(q, tap(q, FL!));
    expect(looks(chosen)).toEqual(['chosen', 'context']);
    expect(stagingFor(chosen).guards).toEqual([FL, BL]);
  });

  test('warns when not guarding would lose the match', () => {
    const [safe] = modeFor(attacked({ hand: 1, damage: 2 })).actions();
    expect(safe).toMatchObject({ label: 'No guard', note: { text: '3/6' }, warn: false });
    const lethal = attacked({ hand: 1, damage: 5 });
    expect(modeFor(lethal).actions()[0]).toMatchObject({ note: { text: '6/6' }, warn: true });
    expect(modeFor(lethal).threat()).toEqual({ side: 0, damage: 1 });
  });

  test('sets perfect guards apart and lets cards without a shield step back', () => {
    const q = attacked({ hand: [PERFECT, OVERLORD] });
    const marks = modeFor(q).marks();
    const of = (id: string) => marks.get(q.d.hand.find((uid) => q.board.def(uid)?.id === id)!);
    expect(of(PERFECT)).toMatchObject({ sign: 'perfect' });
    expect(of(OVERLORD)).toMatchObject({ weak: true });
    expect(stagingFor(q).lifted).toHaveLength(1);
  });

  test('demands enough cards at once when an ability says so', () => {
    const q = attacked({ hand: [RINO, RINO] });
    const strict = { ...q, d: { ...q.d, atLeast: 2 } };
    const one = apply(strict, tap(strict, q.d.hand[0]!));
    expect(modeFor(one).actions()[0]).toMatchObject({ off: true, note: { text: '1/2' } });
    const two = apply(one, tap(one, q.d.hand[1]!));
    expect(modeFor(two).actions()[0]!.off).toBeFalsy();
  });
});

describe('choosing cards', () => {
  const table = scenario({ me: { V: OVERLORD, FL: RINO, FR: BERSERK, hand: 3, soul: 3 } }).match.view(0);
  const { hand, soul, circles } = table.sides[0];
  const pick = (d: Partial<DecisionOf<'cards'>>): Q<'cards'> =>
    ask<'cards'>(
      {
        kind: 'cards',
        prompt: 'Discard a card',
        intent: 'lose',
        verb: 'Discard',
        from: hand,
        among: [],
        min: 1,
        max: 1,
        suggest: [],
        ...d,
      },
      table,
    );

  test('happens on the table for cards in sight and in a tray for all others', () => {
    expect(trayFor(pick({}))).toBeNull();
    expect(trayFor(pick({ from: [circles.FL!, circles.FR!] }))).toBeNull();
    expect(trayFor(pick({ from: soul }))).toEqual(soul);
    expect(trayFor(pick({ from: [hand[0]!, soul[0]!] }))).toEqual([hand[0], soul[0]]);
    expect(trayFor(pick({ from: [], among: soul, min: 0, max: 0 }))).toEqual(soul);
  });

  test('shows that an order chosen for a call would end up in the drop zone', () => {
    const view = scenario({ me: { V: OVERLORD, hand: [RINO, WIND] } }).match.view(0);
    const [unit, order] = view.sides[0].hand as [number, number];
    const q = ask<'cards'>(
      {
        kind: 'cards',
        prompt: 'Choose a card to call',
        intent: 'call',
        verb: 'Call',
        from: [unit, order],
        among: [],
        min: 1,
        max: 1,
        suggest: [],
      },
      view,
    );
    const marked = (of: Q<'cards'>) => modeFor(of).marks();
    expect(marked(q).get(unit)).toEqual({ look: 'ready' });
    expect(marked(q).get(order)).toMatchObject({ look: 'ready', sign: 'drop', weak: true });
    expect(marked(apply(q, tap(q, unit))).get(unit)).toMatchObject({ look: 'chosen', sign: 'check' });
    expect(marked(apply(q, tap(q, order))).get(order)).toMatchObject({ look: 'chosen', sign: 'drop' });
  });

  test('starts with what is suggested and confirms with the word of the question', () => {
    const q = pick({ suggest: [hand[2]!] });
    expect(press(q, 'Discard')).toEqual({ answer: { kind: 'cards', cards: [hand[2]] } });
  });

  test('expects help during an attack to be meant for the unit that is attacked', () => {
    const attack = (...targets: number[]): PlayerView => ({
      ...table,
      battle: {
        step: 'guard',
        side: 1,
        attacker: table.sides[1].circles.V!,
        boosters: [],
        attack: 20_000,
        targets: targets.map((uid) => ({ uid, defence: 13_000 })),
      },
    });
    const { V, FL, FR } = circles as Record<'V' | 'FL' | 'FR', number>;
    const { d } = pick({ intent: 'help', from: [V, FL, FR] });
    expect(ask<'cards'>(d, attack(V)).draft.cards).toEqual([V]);
    expect(ask<'cards'>(d, attack(V, FL)).draft.cards).toEqual([]);
    expect(ask<'cards'>({ ...d, intent: 'lose' }, attack(V)).draft.cards).toEqual([]);
    expect(ask<'cards'>(d, table).draft.cards).toEqual([]);
  });

  test('says on the button what happens to the cards', () => {
    const buttonFor = (d: Partial<DecisionOf<'cards'>>) =>
      modeFor(pick({ ...d, suggest: [hand[0]!] })).actions()[0];
    expect(buttonFor({})).toMatchObject({ label: 'Discard' });
    expect(buttonFor({ min: 0, max: 2 })).toMatchObject({ label: 'Discard', note: { sign: 'drop' } });
    expect(buttonFor({ verb: 'To soul', max: 2 })).toMatchObject({
      label: 'To soul',
      note: { sign: 'check' },
    });
  });

  test('is done for you where a cost is paid, but not where an effect asks', () => {
    const settings = { autoPay: true, autoOrder: false, guardHelp: true };
    const answered = (d: Partial<DecisionOf<'cards'>>) =>
      automatic(pick({ suggest: [hand[0]!], ...d }).d, new Board(table, PLAYERS), settings);
    expect(answered({ paying: true })).toEqual({ kind: 'cards', cards: [hand[0]] });
    expect(answered({})).toBeNull();
  });

  test('replaces a single choice, and a second tap confirms it', () => {
    const one = apply(pick({}), tap(pick({}), hand[0]!));
    const other = apply(one, tap(one, hand[1]!));
    expect(other.draft.cards).toEqual([hand[1]]);
    expect(tap(other, hand[1]!)).toEqual({ answer: { kind: 'cards', cards: [hand[1]] } });
  });

  test('stops at the largest number', () => {
    const q = pick({ from: [circles.V!, circles.FL!, circles.FR!], min: 0, max: 2 });
    const full = apply(q, tap(q, circles.V!));
    const both = apply(full, tap(full, circles.FL!));
    expect(tap(both, circles.FR!)).toBeNull();
  });

  test('knows that a card can go by the name of another when names have to differ', () => {
    // Tolmana takes two cards of different names from the soul. The second Mediell is regarded as the first one.
    const [TOLMANA, KRYSRAIN] = ['DZ-BT05/041', 'DZ-BT01/016'];
    const [MEDIELL, DRESSED_AS_HER] = ['D-LBT03/005', 'DZ-LBT01/003'];
    const t = scenario({ me: { V: KRYSRAIN, hand: [TOLMANA], soul: [MEDIELL, DRESSED_AS_HER, RINO] } });
    const q = asked(t.call(TOLMANA, 'FL').yes(), 'cards');
    const [a, b, c] = q.d.from as [number, number, number];
    const first = apply(q, tap(q, a));
    // It can still be read, but not be touched.
    expect(modeFor(first).marks().get(b)).toEqual({ look: 'context', weak: true });
    expect(tap(first, b)).toBeNull();
    expect(t.match.whyIllegal(0, { kind: 'cards', cards: [a, b] })).not.toBeNull();
    expect(t.match.whyIllegal(0, { kind: 'cards', cards: [a, c] })).toBeNull();
  });

  test('closes what does not go with the first choice, on the table and by dragging', () => {
    const [a, b, c] = hand as [number, number, number];
    const q = pick({ from: hand, min: 0, max: 2, apart: [[a, b]] });
    const first = apply(q, tap(q, a));
    const looks = [a, b, c].map((uid) => modeFor(first).marks().get(uid)?.look);
    expect(looks).toEqual(['chosen', 'context', 'ready']);
    expect(tap(first, b)).toBeNull();
    expect(modeFor(first).drop(b, { on: 'table' }, false)).toBeNull();
    expect(apply(first, tap(first, c)).draft.cards).toEqual([a, c]);
    // Taking the first one back opens everything again.
    expect(tap(apply(first, tap(first, a)), b)).toEqual({ draft: { cards: [b] } });
  });

  test('counts a card twice that stands for two, and is content with fewer cards then', () => {
    const [double, b, c] = hand as [number, number, number];
    const q = pick({ from: hand, min: 1, max: 2, worth: { of: { [double]: 2, [b]: 1, [c]: 1 }, need: 2 } });
    const button = (of: Q<'cards'>) => modeFor(of).actions()[0]!;
    const one = apply(q, tap(q, b));
    expect(button(one)).toMatchObject({ off: true, note: { text: '1/2' } });
    expect(button(apply(one, tap(one, c)))).toMatchObject({ off: false, note: { text: '2/2' } });
    const both = apply(q, tap(q, double));
    expect(button(both)).toMatchObject({ off: false, note: { text: '2/2' } });
    expect(tap(both, b)).toBeNull();
    expect(press(both, 'Discard')).toEqual({ answer: { kind: 'cards', cards: [double] } });
  });

  test('can be declined when nothing has to be chosen, but not by pressing the main button', () => {
    const q = pick({ min: 0 });
    expect(press(q, 'None')).toEqual({ answer: { kind: 'cards', cards: [] } });
    const [main, none] = modeFor(q).actions();
    expect(main).toMatchObject({ look: 'main', off: true, note: { text: '0/1' } });
    expect(none!.look).toBeUndefined();
    expect(labels(pick({}))).toEqual(['Discard']);
  });

  test('can still be declined where a second tap confirms a card instead of taking it back', () => {
    const one = pick({ min: 0 });
    expect(labels(apply(one, tap(one, hand[0]!)))).toEqual(['Discard', 'None']);
    const several = pick({ min: 0, max: 2 });
    expect(labels(apply(several, tap(several, hand[0]!)))).toEqual(['Discard']);
  });
});

describe('putting cards in order', () => {
  const table = scenario({ me: { V: OVERLORD, soul: 3 } }).match.view(0);
  const [a, b, c] = table.sides[0].soul as [number, number, number];
  const q = ask<'arrange'>(
    { kind: 'arrange', prompt: 'The first card ends up on top', cards: [a, b, c] },
    table,
  );

  test('moves the card that was tapped first to the place of the second', () => {
    const held = apply(q, tap(q, a));
    expect(modeFor(held).marks().get(a)).toEqual({ look: 'chosen' });
    const moved = apply(held, tap(held, c));
    expect(moved.draft).toMatchObject({ cards: [b, c, a], held: null });
    const back = apply(moved, tap(moved, a));
    expect(press(apply(back, tap(back, c)), 'Done')).toEqual({
      answer: { kind: 'arrange', cards: [b, a, c] },
    });
  });

  test('puts a card down again that is tapped twice, and leaves all others alone', () => {
    const held = apply(q, tap(q, b));
    expect(apply(held, tap(held, b)).draft).toMatchObject({ cards: [a, b, c], held: null });
    expect(tap(q, table.sides[0].circles.V!)).toBeNull();
  });
});

describe('triggers', () => {
  const table = scenario({ me: { V: OVERLORD, FL: RINO } }).match.view(0);
  const { V, FL } = table.sides[0].circles as { V: number; FL: number };
  const trigger = (change: Partial<DecisionOf<'trigger'>> = {}, of = table): Q<'trigger'> =>
    ask<'trigger'>(
      { kind: 'trigger', trigger: 'critical', power: 10_000, units: [V, FL], critical: true, ...change },
      of,
    );
  const q = trigger();

  test('give the critical first and the power after it, to one unit or to two', () => {
    const next = apply(q, tap(q, FL));
    expect(next.draft.target).toBe(FL);
    expect(tap(next, V)).toEqual({ answer: { kind: 'trigger', power: V, critical: FL } });
    expect(tap(next, FL)).toEqual({ answer: { kind: 'trigger', power: FL, critical: FL } });
  });

  test('show on the units what they would get', () => {
    const bonus = (of: Q<'trigger'>): unknown[] =>
      modeFor(of)
        .spots()
        .map(({ sign, note }) => [sign, note]);
    expect(bonus(q)).toEqual(Array(2).fill(['critical', '+1']));
    expect(bonus(apply(q, tap(q, FL)))).toEqual(Array(2).fill([undefined, '+10,000']));
  });

  test('take the critical back until the power has been given', () => {
    const next = apply(q, tap(q, FL));
    expect([labels(q), labels(next)]).toEqual([[], ['Cancel']]);
    expect(apply(next, press(next, 'Cancel')).draft).toEqual(q.draft);
  });

  test('take one tap when there is only one thing to give', () => {
    const draw = trigger({ trigger: 'draw', critical: false });
    expect(tap(draw, FL)).toEqual({ answer: { kind: 'trigger', power: FL } });
    // An ability can leave nothing of the power.
    const powerless = trigger({ power: 0 });
    expect(tap(powerless, FL)).toEqual({ answer: { kind: 'trigger', power: FL, critical: FL } });
  });

  test('are wasted on a unit that has attacked already, which steps back', () => {
    const t = scenario({ phase: 'battle', turn: 7, me: { V: OVERLORD, FL: RINO }, opp: { V: 'BLANK/3' } });
    t.attack('FL', 'V', false);
    const after = t.match.view(0);
    const units = Object.values(after.sides[0].circles).filter((uid) => uid !== null);
    const late = trigger({ units }, { ...after, battle: null });
    const marks = modeFor(late).marks();
    expect(units.map((uid) => marks.get(uid)!.weak ?? false)).toEqual(
      units.map((uid) => after.cards[uid]!.rest),
    );
    expect(units.some((uid) => after.cards[uid]!.rest)).toBe(true);
  });
});

describe('options', () => {
  test('turn a cost into the button that pays it', () => {
    const q = ask<'option'>({
      kind: 'option',
      prompt: 'Counter-Blast 1?',
      cost: 'Counter-Blast 1',
      options: ['Use', 'Skip'],
      min: 1,
      max: 1,
      confirm: true,
    });
    expect(labels(q)).toEqual(['Counter-Blast 1', 'Skip']);
    expect(press(q, 'Skip')).toEqual({ answer: { kind: 'option', picks: [1] } });
  });

  test('have a button that does not shine for paying for nothing', () => {
    const weak = [{}, { idle: true } as const].map((more) => {
      const options = ['Use', 'Skip'];
      const q = ask<'option'>({
        kind: 'option',
        prompt: null,
        options,
        min: 1,
        max: 1,
        confirm: true,
        ...more,
      });
      return modeFor(q)
        .actions()
        .map((action) => action.weak ?? false);
    });
    expect(weak).toEqual([
      [false, false],
      [true, false],
    ]);
  });

  test('point out the unit that is asking, because two on the field can look the same', () => {
    const table = scenario({ me: { V: OVERLORD, FL: RINO, FR: RINO } }).match.view(0);
    const uid = table.sides[0].circles.FR!;
    const body = { kind: 'option', prompt: 'Retire this unit?', options: ['Use', 'Skip'], min: 1, max: 1 };
    const q = ask<'option'>({ ...body, confirm: true, source: { uid, def: RINO, text: 1 } } as never, table);
    expect([...modeFor(q).marks()]).toEqual([
      [uid, expect.objectContaining({ look: 'context', sign: 'ability' })],
    ]);
  });

  test('are ticked when several may be chosen, and answered in order', () => {
    const q = ask<'option'>({ kind: 'option', prompt: '', options: ['a', 'b', 'c'], min: 1, max: 2 });
    expect(modeFor(q).actions()[0]).toMatchObject({ off: true });
    const ticked = apply(q, { draft: { picks: [2, 0] } });
    expect(press(ticked, 'Choose')).toEqual({ answer: { kind: 'option', picks: [0, 2] } });
  });
});
