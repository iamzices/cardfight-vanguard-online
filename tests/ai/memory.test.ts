import { describe, expect, test } from 'vitest';
import { think } from '#ai';
import { hiddenFrom, imagine } from '#ai/imagine.ts';
import { mindOf } from '#ai/mind.ts';
import { cardDb } from '#cards';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';
import { Match, other, type Side } from '#engine';
import { seedRng } from '#engine/rng.ts';
import { sees, viewFor } from '#engine/view.ts';
import { G1, scenario } from '../support/scenario.ts';

const CRITICAL = 'D-SD01/011';
/** Decks that put cards face down where only their owner knows them, as a gauge or locked. */
const SECRETIVE = ['shinemon', 'undercover', 'messiah', 'starvader'].map((id) => starterDeck(id)!);

/** Keeps a list of what each player has been shown, with nothing but the views they get. */
class Witness {
  readonly seen: [Map<number, string>, Map<number, string>] = [new Map(), new Map()];
  private readonly match: Match;

  constructor(match: Match) {
    this.match = match;
    const { game } = match;
    const shuffle = game.shuffle.bind(game);
    game.shuffle = (side, cards = game.s.players[side].deck) => {
      for (const seen of this.seen) for (const u of cards) seen.delete(u);
      shuffle(side, cards);
    };
    let shown: number[] = [];
    game.watch((beat) => {
      for (const side of [0, 1] as const) this.look(side);
      if (beat.t === 'reveal') {
        shown = beat.cards.map(({ uid }) => uid);
        for (const seen of this.seen) for (const { uid, def } of beat.cards) seen.set(uid, def);
      }
      if (beat.t !== 'move') return;
      // Whichever card has left the other hand unseen, it may be one of those that were known.
      for (const { uid, from } of beat.cards)
        if (from.zone === 'hand' && !shown.includes(uid) && !sees(game, other(from.side), uid))
          for (const u of [uid, ...game.s.players[from.side].hand]) this.seen[other(from.side)].delete(u);
    });
  }
  look(side: Side): void {
    const { cards } = viewFor(this.match.game, side, this.match.decisionFor(side));
    for (const { uid, def } of Object.values(cards)) if (def) this.seen[side].set(uid, def);
  }
}

describe('what the computer has seen', () => {
  test('it remembers all of that, and nothing else', () => {
    let [remembered, unknown] = [0, 0];
    const unseen = new Set<string>();
    for (let i = 0; i < 24; i++) {
      const decks = [STARTER_DECKS[(i * 3) % 37]!, SECRETIVE[i] ?? STARTER_DECKS[(i * 5 + 1) % 37]!] as const;
      const match = Match.create({ seed: `memory-${i}`, decks: [...decks] }, cardDb);
      const witness = new Witness(match);
      while (match.winner === null) {
        const d = match.decisions[0]!;
        witness.look(d.side);
        const answer = think(match, d.side, 'habit');
        const known = mindOf(match, d.side).face(match, d, '');
        for (const u of hiddenFrom(match.game, d.side)) {
          expect(known.has(u), `card ${u} in memory-${i}, turn ${match.game.s.turn}`).toBe(
            witness.seen[d.side].has(u),
          );
          if (known.has(u)) remembered++;
          else {
            unknown++;
            unseen.add(match.game.card(u).zone);
          }
        }
        match.answer(d.side, answer);
      }
    }
    expect(remembered).toBeGreaterThan(1000);
    expect(unknown).toBeGreaterThan(1000);
    expect([...unseen]).toEqual(expect.arrayContaining(['hand', 'deck', 'gauge', 'circle']));
  }, 60_000);

  test('a card from the drive check stays in the other hand in every guess', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { FL: G1, deck: [CRITICAL], hand: 4 },
      me: { hand: 1 },
    });
    const mind = mindOf(t.match, 0);
    t.attack('V', 'V').noGuard().until('battle').attack('FL', 'V');
    const checked = t.match.game.s.players[1].hand.at(-2)!;
    expect(t.ids([checked])).toEqual([CRITICAL]);
    const guesses = Array.from({ length: 10 }, (_, i) =>
      imagine(t.match, 0, seedRng(`${i}`), mind.face(t.match, t.expect('guard'), '')),
    );
    for (const { game } of guesses) expect(game.card(checked).def).toBe(CRITICAL);
    const forgetful = Array.from({ length: 10 }, (_, i) => imagine(t.match, 0, seedRng(`${i}`)));
    expect(forgetful.map(({ game }) => game.card(checked).def)).toContain(G1);
  });

  test('whatever the opponent has face down is a guess, wherever it lies', () => {
    const t = scenario({ opp: { hand: [CRITICAL, CRITICAL, CRITICAL, CRITICAL] } });
    const { game } = t.match;
    const [held, bound, gauge, locked] = game.s.players[1].hand as [number, number, number, number];
    game.move([bound], 'bind', { up: false });
    game.move([gauge], 'gauge', { up: false, gauge: { name: 'Undercover' } });
    game.placeLocked(locked, 'FL');
    const view = t.battle().match.view(0);
    for (const uid of [held, bound, gauge, locked]) {
      expect(view.cards[uid]!.def).toBeUndefined();
      const guesses = Array.from({ length: 10 }, (_, i) => imagine(t.match, 0, seedRng(`${i}`)));
      expect(guesses.map((world) => world.game.card(uid).def)).toContain(G1);
    }
  });
});
