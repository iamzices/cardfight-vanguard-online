import { describe, expect, test } from 'vitest';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { type Answer, type DeckList, NATIONS } from '#engine';
import { nextInt, seedRng } from '#engine/rng.ts';
import { randomDeck } from '../../support/randomDeck.ts';
import { G1, G3, type Scenario, scenario } from '../../support/scenario.ts';
import { canGive, playByTouch, questionOf } from '../../support/touches.ts';

// `node tools/fuzz.ts --touch` goes on with this for as long as you like.
test.each(NATIONS)(
  'all that the table offers is allowed, all that is allowed can be done, and attacks end as the meter says: %s',
  (nation) => {
    const rng = seedRng(`touch/${nation}`);
    const ready = STARTER_DECKS.filter((deck) => deck.nation === nation);
    const pick = (random: boolean): DeckList =>
      random || !ready.length ? randomDeck(nation, rng) : ready[nextInt(rng, ready.length)]!;
    let compared = 0;
    for (const random of [false, true, false, true]) {
      const decks: [DeckList, DeckList] = [pick(random), pick(random)];
      compared += playByTouch(decks, `touch/${decks[0].name}/${decks[1].name}`);
    }
    expect(compared).toBeGreaterThan(20);
  },
);

describe('an answer can be given by touch', () => {
  const canBeGiven = (t: Scenario, answer: Answer): boolean => {
    const d = t.asking;
    return canGive(questionOf(d, t.match.view(d.side)), answer);
  };
  test('when it moves a unit within its row, whichever of the two circles is named first', () => {
    // Maiden of Deep Impression, Urjula
    const urjula = scenario({ me: { V: G3, BL: 'D-BT02/023', FL: G1 } });
    const usual = scenario({ me: { V: G3, FL: G1 } });
    for (const [from, to] of [
      ['FL', 'FR'],
      ['FR', 'FL'],
    ] as const) {
      expect(canBeGiven(urjula, { kind: 'main', do: 'move', from, to })).toBe(true);
      expect(canBeGiven(usual, { kind: 'main', do: 'move', from, to })).toBe(false);
    }
  });
  test('when a critical trigger gives no power, whoever is named for the power', () => {
    // Demonic Lord Dragon, Gabwelius "Fantôme" nullifies the power.
    const [GABWELIUS, CRIMSON_MOONLIGHT, CRITICAL] = ['DZ-BT14/005', 'DZ-BT13/055', 'D-SD01/011'];
    const t = scenario({
      me: { V: GABWELIUS, hand: [CRIMSON_MOONLIGHT] },
      opp: { FL: G1, deck: Array(20).fill(CRITICAL) },
    });
    t.act('V').endTurn().until('battle').attack('V', 'V').noGuard().choose(0);
    const [vanguard, rear] = [t.opp.uid('V'), t.opp.uid('FL')];
    expect(t.expect('trigger', 'opp').power).toBe(0);
    for (const power of [vanguard, rear])
      expect(canBeGiven(t, { kind: 'trigger', power, critical: rear })).toBe(true);
  });
});
