import { describe, expect, test } from 'vitest';
import { cardDb, findCard } from '#cards';
import { type CardDef, checkDeck, type DeckList, IllegalAnswer, Match, other, type Side } from '#engine';
import { act, auto, cont, stride, when } from '#engine/abilities.ts';
import type { DigOptions } from '#engine/ctx.ts';
import { nextInt, seedRng } from '#engine/rng.ts';
import { cloneState } from '#engine/state.ts';
import { card } from '../support/card.ts';
import { randomDeck } from '../support/randomDeck.ts';
import { randomAnswer } from '../support/randomPlayer.ts';
import { extraCards, G0, G1, G2, G3, scenario } from '../support/scenario.ts';

const deck = (seed: string): DeckList => randomDeck('dragon-empire', seedRng(seed), 'overlord');
const setup = (seed: string) => ({
  seed,
  decks: [deck(`${seed}a`), deck(`${seed}b`)] as [DeckList, DeckList],
});

/** Plays on with random answers for a while, or until the match ends. */
function playOn(
  match: Match,
  seed: string,
  answers = Number.POSITIVE_INFINITY,
  each?: (m: Match) => void,
): Match {
  const rng = seedRng(seed);
  for (let i = 0; i < answers && match.winner === null; i++) {
    const d = match.decisions[0]!;
    match.answer(
      d.side,
      randomAnswer(d, rng, (a) => match.whyIllegal(d.side, a) === null),
    );
    each?.(match);
  }
  return match;
}
const stateOf = (m: Match): string => JSON.stringify(m.game.s);

test('random decks are legal', () => {
  for (let i = 0; i < 20; i++) expect(checkDeck(deck(`legal${i}`), findCard)).toEqual([]);
});

test('the same setup and answers always give the same match', () => {
  const a = playOn(Match.create(setup('same'), cardDb), 'choices');
  const b = playOn(Match.create(setup('same'), cardDb), 'choices');
  expect(stateOf(a)).toBe(stateOf(b));
});

test('a player drawn by lot decides who goes first, before anybody has seen a card (8.2.1.6)', () => {
  const lots = Array.from({ length: 40 }, (_, i) => {
    const match = Match.create(setup(`lot${i}`), cardDb);
    const [d, ...others] = match.decisions;
    expect([d!.kind, others.length, match.game.s.players[0].hand.length]).toEqual(['first', 0, 0]);
    match.answer(d!.side, { kind: 'first', first: i % 2 === 0 });
    expect(match.game.s.first).toBe(i % 2 === 0 ? d!.side : other(d!.side));
    expect(match.decisions.map((x) => x.kind)).toEqual(['mulligan', 'mulligan']);
    return d!.side;
  });
  expect(new Set(lots)).toEqual(new Set([0, 1]));
});

test('both vanguards stand up before the first turn, which triggers abilities of either player (9.2.1)', () => {
  const draws = auto(
    when.event('stoodUp', 'VC', (e, c) => e.side === c.me),
    (c) => void c.draw(),
  );
  const starter = card([draws], { grade: 0, power: 6000 });
  const db = {
    ...cardDb,
    def: (id: string) => extraCards.get(id)?.def ?? cardDb.def(id),
    script: (id: string) => extraCards.get(id)?.script ?? cardDb.script(id),
  };
  const standing = ({ ride: [, ...ride], ...deck }: DeckList): DeckList => ({
    ...deck,
    ride: [starter, ...ride],
  });
  const { decks, seed } = setup('stand up');
  const match = Match.create({ seed, first: 1, decks: [standing(decks[0]), standing(decks[1])] }, db);
  const hands = (): number[] => match.game.s.players.map(({ hand }) => hand.length);
  for (const side of [0, 1] as const) {
    expect(hands()).toEqual([5, 5]);
    match.answer(side, { kind: 'mulligan', cards: [] });
  }
  // The player who goes first has already drawn the card of the turn as well.
  expect([match.game.s.turn, ...hands()]).toEqual([1, 6, 7]);
});

test('beside Zerith "Mirazh", the grade 3 Fantômes of the main deck have no text and no icons', () => {
  const [ALPHARD, TRANSITORY, MIRAZH] = ['DZ-BT13/001', 'DZ-BT14/016', 'DZ-BT17/015'];
  const ride = ['DZ-BT14/113', 'DZ-BT14/112', 'DZ-BT14/110'];
  const mainOf = (...ride: string[]): CardDef[] => {
    const main = { [ALPHARD]: 1, [TRANSITORY]: 1, [MIRAZH]: 1 };
    const zerith: DeckList = { name: '', nation: 'stoicheia', ride, main };
    const { s } = Match.create({ seed: 'zerith', decks: [zerith, deck('other')] }, cardDb).game;
    const { deck: rest, hand } = s.players[0];
    const cards = [...rest, ...hand].map((uid) => cardDb.def(s.cards[uid]!.def));
    return [ALPHARD, TRANSITORY, MIRAZH].map((id) => cards.find((c) => c.name === findCard(id)!.name)!);
  };
  const [alphard, transitory, mirazh] = mainOf(...ride, MIRAZH);
  for (const [card, id] of [
    [alphard!, ALPHARD],
    [transitory!, TRANSITORY],
  ] as const) {
    const { name, grade, power, race } = findCard(id)!;
    expect(card).toMatchObject({ name, grade, power, race, printed: id, text: [], drive: 1 });
    expect(card.persona).toBeUndefined();
    expect(cardDb.script(card.id).abilities).toEqual([]);
  }
  expect(mirazh).toBe(findCard(MIRAZH));
  expect(mainOf(...ride, TRANSITORY)).toEqual([ALPHARD, TRANSITORY, MIRAZH].map(findCard));
});

test('watching a match does not change it', () => {
  const unseen = playOn(Match.create(setup('watched'), cardDb), 'choices');
  const seen = playOn(Match.create(setup('watched'), cardDb, [true, true]), 'choices');
  expect(stateOf(seen)).toBe(stateOf(unseen));
});

test('a fork continues exactly like the original, and leaves it alone', () => {
  const rng = seedRng('forks');
  for (let i = 0; i < 6; i++) {
    const match = playOn(Match.create(setup(`fork${i}`), cardDb), `before${i}`, 5 + nextInt(rng, 90));
    if (match.winner !== null) continue;
    const before = stateOf(match);
    const fork = match.fork();
    expect(fork.decisions.map(({ id: _, ...d }) => d)).toEqual(match.decisions.map(({ id: _, ...d }) => d));
    playOn(fork, `after${i}`);
    expect(stateOf(match)).toBe(before);
    playOn(match, `after${i}`);
    expect(stateOf(fork)).toBe(stateOf(match));
  }
});

test('a copy of the state shares no zone with the original', () => {
  const { s } = playOn(Match.create(setup('zones'), cardDb), 'choices', 40).game;
  const copy = cloneState(s);
  for (const side of [0, 1] as const)
    for (const [key, value] of Object.entries(s.players[side]))
      if (value !== null && typeof value === 'object')
        expect(copy.players[side][key as 'deck'], key).not.toBe(value);
});

describe('the record of a match', () => {
  /** Chooses two cards, spoils the list it was given, and asks once more. */
  const careless = card([
    act('RC', {}, function* (c) {
      const picked = yield* c.choose(c.drop(), { n: 2, intent: 'gain' });
      c.toHand(picked);
      picked.push(c.self);
      const order = yield* c.arrange('Any order', c.top(2));
      order.pop();
      yield* c.confirm('Go on?');
    }),
  ]);
  const board = () => scenario({ me: { FL: careless, drop: 3 } }).act('FL');

  test('goes on with the stride step after an attack that a ride has ordered', () => {
    const rider = card([auto(when.placed('VC'), {}, (c) => c.dominate(c.oppRears()[0]!, 'vanguard'))], {
      grade: 3,
    });
    const strider = card([stride()], { grade: 4, stride: true });
    const crest = card([cont('crest', (c) => c.rule('me', { strides: true }))], { kind: 'crest' });
    const me = { V: G3, hand: [rider, G1], gzone: [strider], crest: [crest] };
    const t = scenario({ phase: 'ride', me, opp: { V: G3, FL: G2, hand: 1 } }).ride(rider);
    t.expect('guard');
    const again = Match.resume(t.match.save(), t.match.game.db);
    for (const match of [t.match, again]) {
      for (let i = 0; i < 3 && match.decisions[0]!.kind !== 'stride'; i++)
        match.answer(match.decisions[0]!.side, { kind: 'guard', do: 'done' });
      expect(match.decisions[0]!.kind).toBe('stride');
    }
  });
  test('is not touched by a script that changes the list it was given', () => {
    const t = board().pick('BLANK/1', 'BLANK/1');
    t.answer({ kind: 'arrange', cards: t.expect('arrange').cards });
    expect(stateOf(t.match.fork())).toBe(stateOf(t.match));
    const saved = t.match.save();
    expect(saved.since.map(([a]) => a!.kind)).toEqual(['main', 'cards', 'arrange']);
    expect(saved.since[1]![0]).toMatchObject({ cards: { length: 2 } });
    expect(saved.since[2]![0]).toMatchObject({ cards: { length: 2 } });
    expect(stateOf(Match.resume(saved, t.match.game.db))).toBe(stateOf(t.match));
  });
  test('nor by whoever gave the answer', () => {
    const t = board();
    const cards = t.expect('cards').from.slice(0, 2);
    t.answer({ kind: 'cards', cards });
    cards.pop();
    expect(stateOf(t.match.fork())).toBe(stateOf(t.match));
  });
  test('can be continued more than once, and survives being written down', () => {
    const match = playOn(Match.create(setup('saved'), cardDb), 'choices', 60);
    const saved = match.save();
    const written = JSON.parse(JSON.stringify(saved)) as typeof saved;
    const continued = [saved, saved, written].map((from) => {
      const again = Match.resume(from, cardDb);
      expect(stateOf(again)).toBe(stateOf(match));
      return stateOf(playOn(again, 'after'));
    });
    expect(new Set(continued).size).toBe(1);
  });
  test('copies who has already answered while both players are asked', () => {
    const match = Match.create({ ...setup('both'), first: 0 }, cardDb);
    match.answer(1, { kind: 'mulligan', cards: [] });
    for (const copy of [match.fork(), Match.resume(match.save(), cardDb)])
      expect(copy.decisions.map((d) => d.side)).toEqual([0]);
  });
  test('says who has conceded, so that the match stays over', () => {
    const match = playOn(Match.create(setup('conceded'), cardDb), 'choices', 60);
    match.concede(1);
    expect([match.winner, match.game.s.reason]).toEqual([0, 'concede']);
    const written = JSON.parse(JSON.stringify(match.save())) as ReturnType<Match['save']>;
    for (const copy of [match.fork(), Match.resume(written, cardDb)]) {
      expect(stateOf(copy)).toBe(stateOf(match));
      expect(copy.decisions).toEqual([]);
    }
  });
});

test('illegal and malformed answers are refused and change nothing', () => {
  const match = playOn(Match.create(setup('illegal'), cardDb), 'choices', 6);
  const d = match.decisions[0]!;
  const other = d.side === 0 ? 1 : 0;
  const before = stateOf(match);
  const attempts: [Side, unknown][] = [
    [other, { kind: d.kind }],
    [d.side, null],
    [d.side, { kind: 'nonsense' }],
    [d.side, { kind: d.kind }],
    [d.side, { kind: 'main', do: 'call', uid: 9999, circle: 'FL' }],
    [d.side, { kind: 'cards', cards: [1, 1, 1] }],
  ];
  for (const [side, answer] of attempts)
    expect(() => match.answer(side, answer as never)).toThrow(IllegalAnswer);
  expect(stateOf(match)).toBe(before);
});

test('nothing a tampered client could send gets past any kind of question', () => {
  const junk = (kind: string): unknown[] => [
    ...['cards', 'picks', 'onto'].flatMap((list) =>
      [null, 'abc', {}, [null], [0.5], ['0'], [-1], Array(1)].map((x) => ({ kind, [list]: x })),
    ),
    ...['uid', 'attacker', 'power', 'pick'].flatMap((n) =>
      ['1', 1.5, -1, 'length', {}, 999_999].map((x) => ({ kind, [n]: x })),
    ),
    ...['toString', 'call', 'guard', 'blitz', 'act', 'dress', 'move'].map((x) => ({ kind, do: x })),
    { kind, circle: 'constructor' },
    { kind: 'constructor' },
    [],
    'x',
    4,
  ];
  const met = new Set<string>();
  for (let i = 0; i < 12; i++)
    playOn(Match.create(setup(`junk${i}`), cardDb), 'junk', 400, (match) => {
      const d = match.decisions[0];
      if (!d || met.has(d.kind)) return;
      met.add(d.kind);
      for (const answer of junk(d.kind))
        expect(() => match.fork().answer(d.side, answer as never), JSON.stringify(answer)).toThrow(
          IllegalAnswer,
        );
    });
  for (const kind of ['mulligan', 'ride', 'main', 'battle', 'guard', 'cards', 'option', 'trigger'])
    expect(met, kind).toContain(kind);
});

describe('hidden information', () => {
  test('a view never names a card its owner has not shown', () => {
    playOn(Match.create(setup('hidden'), cardDb), 'choices', 400, (m) => {
      for (const you of [0, 1] as const) {
        const view = m.view(you);
        const them = you === 0 ? 1 : 0;
        const faceDown = view.sides[them].ride.filter((uid) => !view.cards[uid]!.up);
        for (const uid of [...view.sides[them].hand, ...faceDown])
          expect(view.cards[uid]!.def).toBeUndefined();
        const shown = new Set(Object.keys(view.cards).map(Number));
        const asked = m.decisionFor(you);
        const looking =
          asked?.kind === 'cards'
            ? [...asked.from, ...asked.among]
            : asked?.kind === 'arrange'
              ? asked.cards
              : [];
        for (const side of [0, 1] as const)
          for (const uid of m.game.s.players[side].deck)
            expect(shown.has(uid) && !looking.includes(uid)).toBe(false);
      }
    });
  });

  test('a face-down card can be chosen from the opponent’s bind zone, but not looked at', () => {
    const JAKUMETSU = 'D-BT08/017';
    const [HIDDEN, OPEN] = ['DZ-BT02/004', 'DZ-BT02/005'];
    const opp = { hand: 1, bind: [OPEN], boundFaceDown: [HIDDEN] };
    const t = scenario({ me: { FL: JAKUMETSU, soul: 1 }, opp })
      .battle()
      .attack('FL', 'V')
      .yes();
    const seen = (who: 0 | 1) => t.expect('cards').from.map((uid) => t.match.view(who).cards[uid]!.def);
    expect([seen(0), seen(1)]).toEqual([
      [OPEN, undefined],
      [OPEN, HIDDEN],
    ]);
  });

  /** Looks at the top cards, takes one, and says what everybody was told about it. */
  const looking = (options: Omit<DigOptions, 'look' | 'into'>) => {
    const looker = card([act('RC', {}, (c) => c.dig({ look: 4, into: 'hand', ...options }))]);
    const t = scenario({ me: { FL: looker, deck: [G0, G1, G2, G3] } }).act('FL');
    const match = Match.resume(t.match.save(), t.match.game.db, [true, true]);
    const seen = match.decisions[0]!;
    if (seen.kind !== 'cards') throw new Error('nothing to choose');
    const shown = [...seen.from, ...seen.among].toSorted((a, b) => a - b);
    match.answer(0, { kind: 'cards', cards: seen.from.slice(0, 1) });
    return { match, shown, beats: match.takeFrames().map(({ beat }) => beat) };
  };
  test('cards put on the bottom in a random order do not betray that order to whoever has seen them', () => {
    const { match, shown, beats } = looking({ others: 'bottomShuffled' });
    const sunk = beats.flatMap((b) => (b.t === 'move' ? b.cards : [])).filter(({ to }) => to.zone === 'deck');
    // They sink in the order in which they were seen. What they are is dealt out again afterwards.
    expect(sunk.map(({ uid }) => uid)).toEqual(shown.slice(1));
    expect(beats.at(-1)!.t).toBe('shuffle');
    const bottom = match.game.s.players[0].deck.slice(-3).map((u) => match.game.card(u).def);
    expect(bottom.toSorted()).toEqual([G1, G2, G3]);
  });
  test('a card found by its description is shown to both, any other one is not (6.2.3.1.1, 7.10)', () => {
    const told = (options: Parameters<typeof looking>[0]) =>
      looking(options).beats.filter((b) => b.t === 'reveal').length;
    expect(told({ filter: { grade: 0 }, others: 'shuffle' })).toBe(1);
    expect(told({ others: 'shuffle' })).toBe(0);
  });

  test('decisions are only visible to the player who makes them', () => {
    playOn(Match.create(setup('asked'), cardDb), 'choices', 200, (m) => {
      for (const d of m.decisions) expect(m.decisionFor(d.side === 0 ? 1 : 0)?.id).not.toBe(d.id);
    });
  });

  test('a card’s number says nothing about what it is', () => {
    // The same deck list, so with a careless shuffle the same numbers would mean the same cards.
    const list = deck('list');
    const seen = [1, 2, 3].map((i) => {
      const m = Match.create({ seed: `numbers${i}`, decks: [list, list], first: 0 }, cardDb);
      return m.game.s.players[0].hand.map((u) => `${u}:${m.game.card(u).def}`).join();
    });
    expect(new Set(seen).size).toBe(3);
  });
});
