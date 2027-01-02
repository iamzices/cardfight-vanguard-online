/** The Forge, as a card and as a token: reveals normal units from the deck, and calls one of them. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const FORGE = 'D-TB04/091';
const TOKEN = 'DZ-TB02/T01';
const INVESTIGATION = 'DZ-TB02/166';
const [HEAL, OVER, FRONT] = ['D-TB01/057', 'D-TB01/SP13', 'D-TB01/056'];

describe('the Forge', () => {
  const me: SideSetup = {
    V: G2,
    order: [FORGE, TOKEN],
    drop: [G0, G0],
    deck: [G3, FRONT, INVESTIGATION, G1, G0],
  };

  test('is played into the order zone', () => {
    const t = scenario({ me: { V: G2, hand: [FORGE], drop: [G0] } }).play(FORGE);
    expect([t.me.zone('order'), t.canAct(FORGE)]).toEqual([[FORGE], true]);
  });

  test('reveals as many normal units as there are Forges', () => {
    const t = scenario({ me }).act(TOKEN).pick(G0);
    // Neither the trigger unit nor the order between them is a normal unit.
    expect(t.ids(t.expect('cards').from)).toEqual([G3, G1]);
    const one = scenario({ me: { ...me, order: [FORGE] } });
    one.act(FORGE).pick(G0).to('FL').expect('main');
    expect(one.me.at('FL')).toBe(G3);
  });

  test('has a unit up to the grade of your vanguard stand, with power for each other unit revealed', () => {
    const t = scenario({ me }).act(FORGE).pick(G0).pick(G1).to('FL');
    expect([t.me.at('FL'), t.me.rested('FL'), t.me.power('FL')]).toEqual([G1, false, 13_000]);
    expect(t.me.zone('drop')).toEqual([G0]);
    expect(t.me.zone('deck')).toEqual(expect.arrayContaining([G3, FRONT, INVESTIGATION, G0, G0]));
  });

  test('leaves a unit of a higher grade rested', () => {
    const t = scenario({ me }).act(FORGE).pick(G0).pick(G3).to('FL');
    expect([t.me.rested('FL'), t.me.power('FL')]).toEqual([true, 13_000]);
  });

  test('works once a turn, whatever the number of them', () => {
    const t = scenario({ me });
    expect([t.canAct(FORGE), t.canAct(TOKEN)]).toEqual([true, true]);
    t.act(FORGE).pick(G0).pick(G1).to('FL').expect('main');
    expect([t.canAct(FORGE), t.canAct(TOKEN)]).toEqual([false, false]);
  });

  test('is not paid for with a Heal Trigger or an Over Trigger', () => {
    const payable = (drop: string[]): boolean => scenario({ me: { ...me, drop } }).canAct(FORGE);
    expect([HEAL, OVER, FRONT, INVESTIGATION].map((id) => payable([id]))).toEqual([false, false, true, true]);
  });
});
