import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const IMPAULDIO = 'DZ-BT04/008';
const FANTOME = 'DZ-BT14/019';
const SYSTEM = 'DZ-BT14/T02';
const FORWATT = 'DZ-BT14/021';
const TISPLE = 'DZ-BT14/068';
const ERRAS = 'DZ-BT14/067';
const EVOLIA = 'DZ-BT14/119';
const VINDSCHTAR = 'DZ-BT16/017';
const MOON = 'DZ-BT13/055';
const NET = { BC: ['X-ceed NET'] };

test('Destined One of Exceedance, Impauldio keeps a card of the drop and calls one of the top five', () => {
  const me = { V: IMPAULDIO, damage: 1, drop: [G1], gauges: { AutoMOD: 3 }, FL: G2, deck: [G2] };
  const t = scenario({ me }).act(IMPAULDIO).pick(G2).to('FR');
  expect([t.me.count('gauge'), t.me.at('FR'), t.me.power('FL')]).toEqual([4, G2, 20_000]);
});

describe('the SYSTEM CODE: X-ceed token', () => {
  const hit = (gauges: number, check: string) => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: IMPAULDIO, order: [SYSTEM], drop: [G1], gauges: { AutoMOD: gauges }, deck: [check] },
      opp: { FL: G3 },
    });
    return t.attack('FL', 'V').noGuard().until('battle');
  };
  test('makes a gauge of every damage, and power if no trigger was checked', () => {
    const t = hit(0, G1);
    expect([t.me.zone('gauge'), t.me.power('V')]).toEqual([[G1], 18_000]);
  });
  test('gives power anyway from four gauges on', () => {
    expect(hit(3, G1).me.power('V')).toBe(18_000);
  });
});

describe('X-CeeDaNCe, Impauldio "Fantôme"', () => {
  test('puts markers that grow with the gauges', () => {
    const me = { V: FANTOME, FR: G2, damage: 1, drop: [G1], gauges: { AutoMOD: 3 } };
    const t = scenario({ me }).act(FANTOME, '1').to('FR');
    expect([t.me.markers, t.me.power('FR')]).toEqual([{ FR: ['X-ceed NET'] }, 20_000]);
  });
  test('performs one thing for each Crimson Moon card that is bound', () => {
    const me = { V: FANTOME, BC: G2, markers: NET, drop: [MOON, MOON], bind: [MOON] };
    const t = scenario({ me }).act(FANTOME, '2').pick(MOON, MOON);
    expect([t.me.drive('V'), t.me.critical('V'), t.me.has('BC', 'attacksFromBack')]).toEqual([3, 2, true]);
  });
  test('its markers send dancers home at the end of the turn', () => {
    const me = { V: FANTOME, BC: FORWATT, markers: NET, energy: 2 };
    const t = scenario({ me }).endTurn().yes();
    expect([t.me.at('BC'), t.me.zone('hand')]).toEqual([null, [FORWATT]]);
  });
});

test('X-CeeDaNCe, Precee Forwatt changes places with another dancer', () => {
  const t = scenario({ me: { V: FANTOME, FL: FORWATT, soul: 2, gauges: { AutoMOD: [TISPLE] } } });
  t.act(FORWATT);
  while (t.asking.kind !== 'main') {
    if (t.asking.kind === 'cards') t.pick(TISPLE);
    else if (t.asking.kind === 'circle') t.to('FL');
    else t.yes();
  }
  expect([t.me.at('FL'), t.me.zone('gauge'), t.me.count('hand')]).toEqual([TISPLE, [FORWATT], 1]);
});

test('X-CeeDaNCe, Neui Erras does both from four gauges on', () => {
  const me = { V: FANTOME, damage: 1, spent: 1, drop: [ERRAS, FORWATT], gauges: { AutoMOD: 3 } };
  const t = scenario({ me }).act(FANTOME, '1').pick(ERRAS);
  while (t.asking.kind !== 'main') t.asking.kind === 'circle' ? t.to('FL') : t.choose(0, 1);
  expect([t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[FORWATT], 1]);
});

test('X-CeeDaNCe, Dras Evolia sorts the top seven cards', () => {
  const me = { V: EVOLIA, ride: [FANTOME], hand: [G1], deck: [G2, MOON] };
  const t = scenario({ phase: 'ride', me }).ride(FANTOME, G1).to('BC').pick(G2).pick(MOON).pick();
  expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[G2], [G1, MOON]]);
  expect(t.me.markers).toEqual(NET);
});

test('X-CeeDaNCe, Vindschtar drives from the back with enough Crimson Moon cards', () => {
  const me = { V: FANTOME, BC: VINDSCHTAR, hand: [G1], bind: [MOON, MOON, MOON, MOON] };
  const t = scenario({ me, opp: { hand: 1 } })
    .battle()
    .attack('BC', 'V')
    .yes();
  expect([t.me.power('V'), t.me.drive('BC')]).toEqual([23_000, 2]);
  t.noGuard().until('battle');
  expect([t.me.at('BC'), t.me.count('hand')]).toEqual([null, 2]);
});
