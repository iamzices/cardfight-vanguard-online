import { describe, expect, test } from 'vitest';
import { G0, G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const CROZARD = 'DZ-BT08/007';
const DIANOS = 'D-BT06/007';
const TEICHOS = 'DZ-BT05/028';
const LEVIN = 'DZ-BT08/027';
const YERAKI = 'DZ-BT05/087';
const NYCHIA = 'DZ-BT11/028';
const FARIS = 'DZ-BT02/029';
const QUON = 'DZ-BT08/087';
const SALOS = 'D-BT09/027';
const FORIEL = 'D-BT06/009';
const AEGIS = 'D-SS12/068';
const AIAS = 'DZ-SS15/Re22';
const DAIBASE = 'DZ-BT03/073';

/** Declares the heroes in your order zone to be scouted. */
function scouting(t: Scenario): Scenario {
  const { game } = t.match;
  for (const uid of game.s.players[0].order)
    if (game.def(uid).kind === 'unit') game.setMark(uid, 'scouted', 1);
  return t;
}
/** Your opponent's battle phase, with a card in your hand so that you are asked to guard. */
const defend = (me: SideSetup) => scouting(scenario({ active: 'opp', me: { hand: 1, ...me } })).battle();

describe('Galactic Base "A.E.G.I.S."', () => {
  test('fills your hand and your Bases, then calls scouted heroes', () => {
    const t = scenario({
      me: { V: CROZARD, hand: [AEGIS, G1], deck: [DIANOS, G1, NYCHIA, YERAKI, G2, FARIS, G1, QUON], soul: 2 },
    });
    t.play(AEGIS);
    expect(t.expect('cards').from).toHaveLength(4);
    t.pick(DIANOS).pick(NYCHIA, YERAKI);
    expect(t.me.zone('hand')).toEqual([G1, DIANOS]);
    expect(t.me.zone('order')).toEqual([AEGIS, NYCHIA, YERAKI]);
    t.act(AEGIS).pick(G1).pick(NYCHIA).to('FL').yes();
    expect(t.me.at('FL')).toBe(NYCHIA);
    // Nychia arrives from the order zone and draws for two cards of soul.
    expect(t.me.count('soul')).toBe(0);
    expect(t.me.count('hand')).toBe(2);
  });

  test('sends a scouted hero to guard, for the unit you choose', () => {
    const t = defend({ V: CROZARD, order: [AEGIS, NYCHIA], soul: 1 });
    t.attack('V', 'V').yes();
    expect(t.me.zone('gc')).toEqual([NYCHIA]);
    // 13,000, and 5,000 + 5,000 [Shield] thanks to the Base.
    expect(t.defending).toBe(23_000);
  });
});

test('Unite Dianos strengthens heroes in front, and hits twice as hard with three Bases', () => {
  const attackWith = (order: string[]) => {
    const t = scenario({
      me: { V: DIANOS, FL: LEVIN, FR: G2, BL: LEVIN, order, damage: 1 },
      opp: { hand: 1 },
    });
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([15_000, 10_000, 10_000]);
    t.battle().attack('V', 'V').yes().expect('guard');
    return [t.me.power('V'), t.me.critical('V')];
  };
  expect(attackWith([AEGIS])).toEqual([28_000, 1]);
  expect(attackWith([AEGIS, AEGIS, DAIBASE])).toEqual([28_000, 2]);
});

describe('Galactic B-Hero, Stately Crozard', () => {
  test('hands over to a scouted grade 3 for a second attack and comes back at the end of the turn', () => {
    const t = scouting(
      scenario({
        me: { V: CROZARD, FL: LEVIN, FR: FARIS, order: [AEGIS, DIANOS, NYCHIA], damage: 1 },
        opp: { hand: 0 },
      }),
    );
    t.battle().attack('V', 'V').until('option').yes();
    expect(t.me.at('V')).toBe(DIANOS);
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 1]);
    expect(t.me.zone('soul').toSorted()).toEqual([LEVIN, FARIS].toSorted());
    expect(t.me.zone('order')).toEqual([AEGIS, NYCHIA, CROZARD]);
    t.attack('V', 'V').until('ride', 'main');
    expect(t.me.at('V')).toBe(CROZARD);
    expect(t.me.rested('V')).toBe(true);
    expect(t.me.zone('soul')).toContain(DIANOS);
  });

  test('stays when no other grade 3 is scouted', () => {
    const t = scouting(
      scenario({
        me: { V: CROZARD, FL: LEVIN, FR: FARIS, order: [AEGIS, NYCHIA, CROZARD], damage: 1 },
        opp: { hand: 0 },
      }),
    );
    t.battle().attack('V', 'V').until('option');
    expect(t.expect('option').idle).toBe(true);
  });
});

test('Levin Vrontia trades a hero for a Base, once a turn, and attacks harder for each different one', () => {
  const t = scenario({
    me: { V: CROZARD, hand: [LEVIN, LEVIN, QUON], order: [AEGIS], drop: [AIAS] },
    opp: { hand: 1 },
  });
  t.call(LEVIN, 'FL').yes().pick(QUON).choose(0).pick(AIAS);
  expect(t.me.zone('order')).toEqual([AEGIS, QUON, AIAS]);
  t.call(LEVIN, 'FR');
  expect(t.asking.kind).toBe('main');
  t.battle().attack('FL', 'V').expect('guard');
  expect(t.me.power('FL')).toBe(20_000);
});

test('Bold Salos answers when he is discarded for a Base', () => {
  const t = scenario({
    me: { V: CROZARD, hand: [SALOS, G1], order: [AEGIS, DAIBASE], drop: [QUON, G1], damage: 1 },
  });
  t.act(AEGIS).pick(SALOS).yes().to('FR');
  expect(t.me.at('FR')).toBe(SALOS);
  expect(t.me.power('FR')).toBe(20_000);
  expect(t.me.zone('order')).toEqual([AEGIS, DAIBASE, QUON]);
});

test('a discard is no waste for a Base, if the discarded card makes something of it', () => {
  const cerro = 'DZ-BT14/011';
  const t = scenario({ me: { V: CROZARD, hand: [cerro, G1], order: [AEGIS] } });
  expect(t.acts(AEGIS)[0]!.idle).toBeUndefined();
  t.act(AEGIS).pick(cerro).endTurn().until('main');
  // From the drop zone it protects the vanguard once.
  t.battle().attack('V', 'V').yes().expect('guard', 'me');
  expect(t.me.power('V')).toBe(23_000);
  const pointless = scenario({ me: { V: CROZARD, hand: [G1], order: [AEGIS] } });
  expect(pointless.acts(AEGIS)[0]!.idle).toBe(true);
});

test('Icy Teichos comes to hand when scouted, and is a wall when called to guard', () => {
  const t = scenario({
    me: { V: CROZARD, hand: [LEVIN, TEICHOS], order: [AEGIS], drop: [AIAS], energy: 3 },
  });
  t.call(LEVIN, 'FL').yes().choose(0).pick(AIAS);
  t.yes().yes();
  expect(t.me.zone('hand')).toEqual([TEICHOS]);
  expect(t.me.count('soul')).toBe(1);
  const wall = defend({ V: CROZARD, order: [AEGIS, AEGIS, AIAS, TEICHOS], soul: 1 });
  wall.attack('V', 'V').yes();
  expect(wall.defending).toBe(23_000);
});

test('Nimble Yeraki calls herself from the Base, to attack or to guard', () => {
  const attack = scouting(scenario({ me: { V: CROZARD, hand: [G1], order: [AIAS, YERAKI] } }));
  attack.call(G1, 'BL').act(YERAKI).to('FL');
  expect(attack.me.power('FL')).toBe(15_000);
  expect(attack.expect('main').act).toHaveLength(0);
  const guard = defend({ V: CROZARD, order: [AIAS, YERAKI] });
  guard.attack('V', 'V').yes();
  expect(guard.me.zone('gc')).toEqual([YERAKI]);
});

test('Sleek Quon brings another hero along when scouted', () => {
  const t = scenario({
    me: { V: CROZARD, hand: [LEVIN, QUON], order: [AEGIS], drop: [NYCHIA, QUON, AIAS], soul: 1 },
  });
  t.call(LEVIN, 'FL').yes().choose(0).pick(AIAS).yes();
  // Not the other Quon: the name has to be a different one.
  expect(t.me.zone('order')).toEqual([AEGIS, QUON, AIAS, NYCHIA]);
});

test('Galactic Base "A.I.A.S." scouts new names only, and can be given up to make an ability cheaper', () => {
  const t = scouting(
    scenario({
      me: {
        V: DIANOS,
        order: [AIAS, AIAS, AEGIS, AEGIS, FARIS],
        drop: [FARIS, NYCHIA, G1],
      },
      opp: { hand: 1 },
    }),
  );
  t.act(AIAS, '1');
  expect(t.me.zone('order')).toEqual([AIAS, AIAS, AEGIS, AEGIS, FARIS, NYCHIA]);
  // The rested one cannot be put into soul; the other one can.
  t.act(AIAS, '2');
  expect(t.me.zone('soul')).toEqual([AIAS]);
  expect(t.me.zone('hand')).toEqual([FARIS]);
  // Dianos attacks at full strength without any damage to pay with.
  t.battle().attack('V', 'V').yes().expect('guard');
  expect(t.me.power('V')).toBe(28_000);
});

test('Comet Elkys fetches a Base, and scouts a hero if there already is one', () => {
  const elkys = 'DZ-BT11/053';
  const ride = (order: string[]) => {
    const t = scenario({
      me: { V: elkys, ride: [CROZARD], hand: [G1], order, deck: [AEGIS, DIANOS, FARIS] },
    });
    t.act('V');
    expect(() => t.pick(DIANOS, FARIS)).toThrow();
    return t.pick(AEGIS, DIANOS);
  };
  const first = ride([]);
  expect(first.me.zone('hand')).toEqual([AEGIS]);
  expect(first.me.count('order')).toBe(0);
  const second = ride([AIAS]);
  expect(second.me.zone('order')).toEqual([AIAS, DIANOS]);
});

test('Direct Foriel swaps a rested front row unit for the one behind it', () => {
  const t = scenario({
    me: { V: CROZARD, BC: FORIEL, FL: G2, BL: G0, FR: G2, soul: 1 },
    opp: { hand: 0 },
  });
  t.battle().attack('FL', 'V').attack('V', 'V').until('option').yes();
  // Only the left column has two rear-guards, so there is nothing to choose.
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([G0, G2]);
  expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, true]);
});

test('Viary Capus retreats to the Base at the end of the turn, draws and stands a Base', () => {
  const capus = 'D-BT13/045';
  const t = scenario({ me: { V: CROZARD, BL: capus, hand: [FARIS, G1], order: [AIAS], drop: [NYCHIA] } });
  t.act(AIAS).endTurn().yes();
  expect(t.me.zone('order')).toEqual([AIAS, NYCHIA, capus, FARIS]);
  expect(t.me.count('hand')).toBe(2);
  const { game } = t.match;
  expect(game.card(game.s.players[0].order[0]!).rest).toBe(false);
});

test('Amass Darngia finds the first Base, and later makes way for a scouted hero in battle', () => {
  const darngia = 'D-BT13/025';
  const first = scenario({
    me: { V: CROZARD, hand: [darngia, darngia, G1], soul: 2, deck: [G2, AIAS] },
  });
  first.call(darngia, 'FL').yes().pick(G1).pick(G1).pick(AIAS);
  expect(first.me.zone('order')).toEqual([AIAS]);
  // A Base has been put into the order zone this turn, so the second one has nothing to do.
  first.call(darngia, 'FR');
  expect(first.asking.kind).toBe('main');

  const later = scouting(
    scenario({
      me: { V: CROZARD, FL: darngia, order: [AIAS, AEGIS, AEGIS, TEICHOS], damage: 1 },
      opp: { hand: 0 },
    }),
  );
  later.battle().attack('FL', 'V').yes().to('FL');
  expect(later.me.at('FL')).toBe(TEICHOS);
  expect([later.me.power('FL'), later.me.rested('FL')]).toEqual([18_000, false]);
});

test('Broad Felvis takes a scouted card along and leaves a rested Base behind', () => {
  const felvis = 'D-PR/284';
  const t = scouting(
    scenario({
      me: { V: CROZARD, FL: felvis, order: [AIAS, DIANOS], drop: [AEGIS], soul: 1 },
      opp: { hand: 0 },
    }),
  );
  t.battle().attack('FL', 'V').yes().pick(AEGIS);
  expect(t.me.zone('hand')).toContain(DIANOS);
  expect(t.me.zone('order')).toEqual([AIAS, AEGIS]);
  const { game } = t.match;
  expect(game.s.players[0].order.map((u) => game.card(u).rest)).toEqual([false, true]);
});

test('Able Matyz stands Bases again and charges the soul for each', () => {
  const matyz = 'DZ-BT02/051';
  const t = scenario({
    me: { V: CROZARD, FL: matyz, order: [AIAS, AIAS, AEGIS], drop: [FARIS, NYCHIA], energy: 3 },
    opp: { hand: 1 },
  });
  t.act(AIAS).pick(FARIS).act(AIAS).battle().attack('FL', 'V').yes().pick(AIAS, AIAS).expect('guard');
  expect(t.me.count('soul')).toBe(2);
  const { game } = t.match;
  expect(game.s.players[0].order.filter((u) => game.card(u).rest)).toHaveLength(0);
  expect(t.me.power('FL')).toBe(15_000);
});

test('Bedash Bersten reports back into the soul, and Prompt Tachys grows with three Bases', () => {
  const [bersten, tachys] = ['DZ-SS08/Re16', 'DZ-BT06/059'];
  const t = scenario({
    me: { V: CROZARD, FL: G2, BL: bersten, BR: tachys, order: [AIAS, AEGIS, DAIBASE], spent: 1 },
    opp: { hand: 1 },
  });
  expect(t.me.power('BR')).toBe(10_000);
  t.battle().attack('FL', 'V', true);
  expect(t.attacking).toBe(20_000);
  t.noGuard().yes();
  expect(t.me.zone('soul')).toEqual([bersten]);
  expect(t.me.faceUpDamage).toBe(1);
});

test('Sender Faris calls a scouted hero up to the grade of the vanguard, for energy and a Base', () => {
  const t = scouting(
    scenario({
      me: { V: 'DZ-BT11/053', BL: FARIS, hand: [G1], order: [AIAS, AEGIS, DIANOS, LEVIN], energy: 3 },
    }),
  );
  expect(t.me.power('BL')).toBe(13_000);
  // Dianos is grade 3, one more than the vanguard, so Levin comes without a question.
  t.call(G1, 'BR').act('BL').pick(AIAS).to('FL');
  expect(t.me.at('FL')).toBe(LEVIN);
  expect(t.me.energy).toBe(0);
  expect(t.canAct('BL')).toBe(false);
});
