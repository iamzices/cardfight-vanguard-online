import { expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const DAIYUSHA = 'DZ-BT03/011';
const DIANOS = 'D-BT06/007';
const SNOW = 'D-SD05/001';
const ETERNAL = 'DZ-BT11/093';
const DAIBASE = 'DZ-BT03/073';
const AEGIS = 'D-SS12/068';
const FREISCHUTZ = 'D-BT07/073';
const CERRO = 'DZ-BT14/011';
const LILA = 'DZ-BT11/008';

test('Star Dragon Deity of Infinitude, Eldobreath doubles the whole front row', () => {
  const t = scenario({
    me: { V: DIANOS, FL: G2, BL: G1, deck: ['D-BT01/019', G1], order: [DAIBASE], damage: 1 },
    opp: { hand: 0, deck: 30 },
  });
  t.battle().attack('V', 'V').yes().trigger('FL');
  // 28,000 at that moment, of which 15,000 ended with the battle; as much again lasts for the turn.
  expect([t.me.power('V'), t.me.power('BL')]).toEqual([41_000, 8000]);
  expect(t.me.power('FL')).toBe(2 * 100_010_000);
  expect(t.me.critical('V')).toBe(2);
});

test('Sporadic Cerro Dragon finds a set order when discarded for the ride, and protects you once a turn', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: G2, ride: [DAIYUSHA], hand: [CERRO], deck: [G1, DAIBASE] },
  });
  t.ride(DAIYUSHA, CERRO).pick(DAIBASE);
  expect(t.me.zone('hand')).toEqual([DAIBASE]);

  const guard = scenario({
    active: 'opp',
    me: { V: DAIYUSHA, FL: CERRO, drop: [CERRO, CERRO], hand: 1 },
    opp: { FL: G3 },
  });
  guard.battle().attack('V', 'V').yes();
  expect(guard.defending).toBe(23_000);
  expect(guard.me.count('removed')).toBe(1);
  guard.noGuard().attack('FL', 'V').expect('guard', 'me');
});

test('Combine Rusher and Baldareid count set orders', () => {
  const [rusher, baldareid] = ['D-BT06/008', 'DZ-BT02/009'];
  const attackWith = (order: string[]) =>
    scenario({ me: { FL: rusher, BL: baldareid, order }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true).attacking;
  expect(attackWith([DAIBASE])).toBe(18_000);
  expect(attackWith([DAIBASE, FREISCHUTZ])).toBe(33_000);
});

test('Combine Rusher comes from drop when you play a set order', () => {
  const rusher = 'D-BT06/008';
  const t = scenario({ me: { V: DAIYUSHA, hand: [DAIBASE], drop: [rusher], damage: 1 } });
  t.play(DAIBASE).yes().to('FR');
  expect(t.me.at('FR')).toBe(rusher);
});

test('Great Sickle of White Flash, Baldareid leaves for a card from the top of the deck', () => {
  const baldareid = 'DZ-BT02/009';
  const t = scenario({
    me: { FL: G2, BL: baldareid, order: [DAIBASE], deck: [G1, G2, AEGIS, G0] },
    opp: { hand: 0 },
  });
  t.battle().attack('FL', 'V', true).yes();
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(AEGIS);
  expect(t.me.zone('soul')).toEqual([baldareid]);
  expect(t.me.zone('hand')).toEqual([AEGIS]);
});

test('Bullet of Creation, Pansmermia replaces itself for damage or energy, and searches after a persona ride', () => {
  const pansmermia = 'DZ-BT01/008';
  const ride = scenario({
    phase: 'ride',
    me: { V: G2, ride: [DAIYUSHA], hand: [pansmermia], damage: 1, energy: 3 },
  });
  ride.ride(DAIYUSHA, pansmermia).yes().choose(1);
  expect(ride.me.count('hand')).toBe(1);
  expect([ride.me.energy, ride.me.faceUpDamage]).toEqual([0, 1]);

  const persona = scenario({
    phase: 'ride',
    me: { V: DAIYUSHA, hand: [DAIYUSHA, pansmermia], deck: [G1, DAIYUSHA, DIANOS, DAIBASE], damage: 1 },
  });
  persona.ride(DAIYUSHA).call(pansmermia, 'FL').yes();
  // A grade 3 with another name than the vanguard, or a set order.
  expect(persona.expect('cards').from).toHaveLength(2);
  persona.pick(DIANOS).pick(G1);
  expect(persona.me.zone('hand')).toEqual([DIANOS]);
});

test('Aurora Battle Princess, Flawless Lila imprisons, draws and guards better the fuller the Prison is', () => {
  const t = scenario({
    me: { V: SNOW, order: [ETERNAL], hand: [LILA, LILA], damage: 1 },
    opp: { drop: [G1, G2] },
  });
  t.call(LILA, 'FL').pick(G1);
  expect(t.asking.kind).toBe('main');
  t.call(LILA, 'FR').yes();
  expect(t.me.count('hand')).toBe(1);
  expect(t.me.count('order')).toBe(3);
});

test('Blitz Staff, Muna hides behind a full order zone and draws when a unit comes out of it', () => {
  const muna = 'DZ-SS01/FFR06';
  const few = scenario({ me: { V: DAIYUSHA, BC: muna, order: [DAIBASE, AEGIS] } });
  const many = scenario({ me: { V: DAIYUSHA, BC: muna, order: [DAIBASE, AEGIS, FREISCHUTZ] } });
  expect([few.me.power('BC'), many.me.power('BC')]).toEqual([8000, 13_000]);
  const safe = (t: typeof few) => t.me.has('BC', 'resist');
  expect([safe(few), safe(many)]).toEqual([false, true]);

  const t = scenario({
    me: { V: SNOW, BC: muna, order: [ETERNAL], damage: 1, soul: 1 },
    opp: { FL: G1, soul: 1 },
  });
  t.act('V').endTurn().until('main').act(ETERNAL).to('FL').first(muna).yes();
  expect(t.me.count('hand')).toBe(1);
});

test('Blitz Assistant, Sortien recovers damage when a big Product arrives', () => {
  const sortien = 'D-BT13/028';
  const t = scenario({ me: { BC: sortien, hand: [FREISCHUTZ], spent: 1 } });
  t.play(FREISCHUTZ).yes();
  expect(t.me.zone('soul')).toEqual([sortien]);
  expect(t.me.faceUpDamage).toBe(1);
});

test('Detonation Monster, Bobalmine retreats into the soul after boosting, to recover damage', () => {
  const bobalmine = 'D-BT09/Re03';
  const t = scenario({ me: { FR: G2, BR: bobalmine, order: [DAIBASE], spent: 1 }, opp: { hand: 0 } });
  t.battle().attack('FR', 'V', true).yes();
  expect([t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[bobalmine], 1]);
});

test('Craggy Monster, Girgrand stops any attack for another card', () => {
  const girgrand = 'DZ-TD03/013';
  const t = scenario({ active: 'opp', me: { V: G3, hand: [girgrand, G1, G2] } });
  t.battle().attack('V', 'V').guard(girgrand).yes().pick(G1);
  expect(t.expect('guard', 'me').targets[0]!.cannotBeHit).toBe(true);
  expect(t.me.zone('hand')).toEqual([G2]);
});
