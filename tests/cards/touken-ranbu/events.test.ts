/** The set orders called Events. Only copies of a single one may lie in the order zone. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const REGIMENT_BATTLE = 'DZ-TB02/172';
const FORGE = 'D-TB04/091';
/** The others, each with its vanguard. */
const EVENTS = [
  ['DZ-TB02/164', 'DZ-TB02/018'],
  ['DZ-TB02/165', 'DZ-TB02/002'],
  ['DZ-TB02/166', 'DZ-TB02/007'],
  ['DZ-TB02/167', 'DZ-TB02/005'],
  ['DZ-TB02/168', 'DZ-TB02/006'],
  ['DZ-TB02/169', 'DZ-TB02/008'],
  ['DZ-TB02/170', 'DZ-TB02/004'],
  ['DZ-TB02/171', 'DZ-TB02/011'],
] as const;

describe('an Event', () => {
  const playable = (event: string, V: string, order: string[] = []): boolean =>
    scenario({ me: { V, hand: [event], order } }).expect('main').order.length > 0;

  test.each(EVENTS)('%s is played with its vanguard, and next to no other Event', (event, V) => {
    expect([playable(event, V), playable(event, V, [event, FORGE])]).toEqual([true, true]);
    expect([playable(event, G3), playable(event, V, [REGIMENT_BATTLE])]).toEqual([false, false]);
  });

  test('has no abilities with another vanguard', () => {
    const GAKKIHEI = 'DZ-TB02/162';
    const acts = (event: string, V: string): boolean =>
      scenario({ me: { V, FL: G2, order: [event, event], drop: [GAKKIHEI] } }).canAct(event);
    expect(EVENTS.filter(([event, V]) => acts(event, V))).toHaveLength(5);
    expect(EVENTS.filter(([event]) => acts(event, G3))).toEqual([]);
  });
});

describe('Regiment Battle', () => {
  const ICHIGO = 'D-TB01/012';

  test('is played with any vanguard, and draws for Training or a Kiwame crest', () => {
    const play = (me: SideSetup, order: string[] = []): number =>
      scenario({ me: { ...me, hand: [REGIMENT_BATTLE], order } })
        .play(REGIMENT_BATTLE)
        .me.count('hand');
    expect(play({ V: G3 })).toBe(0);
    expect(play({ V: G3, crest: ['D-TB04/095'] })).toBe(1);
    expect(play({ V: G2, training: [ICHIGO] })).toBe(1);
    expect(() => play({ V: G3 }, [EVENTS[0][0]])).toThrow();
  });

  describe('looks at one card more than there are copies, and calls one', () => {
    const use = (copies: number, me: SideSetup = {}): Scenario =>
      scenario({
        me: { V: G2, order: Array(copies).fill(REGIMENT_BATTLE), soul: 1, deck: [G3, G2, G1, G0], ...me },
      }).act(REGIMENT_BATTLE);
    const offered = (t: Scenario): string[] => t.ids(t.expect('cards').from);

    test('up to the grade of your vanguard', () => {
      const t = use(1);
      expect([offered(t), offered(use(2))]).toEqual([[G2], [G2, G1]]);
      t.pick(G2).to('FL');
      expect([t.me.at('FL'), t.me.count('soul'), t.canAct(REGIMENT_BATTLE)]).toEqual([G2, 0, false]);
    });

    test('or that of a card conducting Training', () => {
      const offers = (me: SideSetup): string[] => offered(use(1, { V: G1, ...me }));
      expect([offers({}), offers({ training: [ICHIGO] })]).toEqual([[], [G2]]);
    });
  });

  test('allows the ability of a single set order in a turn, and that of Training Equipment besides', () => {
    const EQUIPMENT = 'D-TB04/035';
    const begin = (): Scenario => {
      const order = [REGIMENT_BATTLE, FORGE, EQUIPMENT];
      return scenario({ me: { V: G2, order, training: [ICHIGO], soul: 2, drop: 1 } });
    };
    const usable = (t: Scenario): boolean[] => [REGIMENT_BATTLE, FORGE, EQUIPMENT].map((id) => t.canAct(id));
    expect(usable(begin())).toEqual([true, true, true]);
    for (const first of [REGIMENT_BATTLE, FORGE])
      expect(usable(begin().act(first).until('main')), first).toEqual([false, false, true]);
    expect(begin().act(EQUIPMENT).until('main').canAct(FORGE)).toBe(true);
  });
});
