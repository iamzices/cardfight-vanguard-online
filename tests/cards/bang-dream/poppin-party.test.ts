import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KASUMI = 'DZ-TBP01/001';
const TAE = 'DZ-TBP01/002';
const RIMI = 'DZ-TBP01/003';
const SAYA = 'DZ-TBP01/004';
const ARISA = 'DZ-TBP01/005';
const LIVE_BEYOND = 'DZ-TBP01/043';
const ULTIMATE_SONG = 'DZ-TBP01/044';
const DRIVE_YOUR_HEART = 'DZ-TBP01/045';
const KASUMI_2 = 'DZ-TBP01/067';
const KASUMI_1 = 'DZ-TBP01/068';
const KASUMI_0 = 'DZ-TBP01/069';
const TRIGGER = 'D-LTD01/011';

const BAND = { FL: TAE, FR: RIMI, BL: SAYA, BR: ARISA };
const leading = (t: Scenario): number[] => [t.me.power('V'), t.me.critical('V'), t.me.drive()];

describe('Kasumi Toyama [Our CiRCLE]', () => {
  test('is at her best with the whole band, a rear-guard for each name, in her own turn', () => {
    expect(leading(scenario({ me: { V: KASUMI, ...BAND } }))).toEqual([18_000, 2, 2]);
    expect(leading(scenario({ me: { V: KASUMI, ...BAND, BR: G1 } }))).toEqual([13_000, 1, 2]);
    expect(leading(scenario({ me: { V: KASUMI, ...BAND }, active: 'opp' }))).toEqual([13_000, 1, 2]);
  });
  test('checks one card more after a persona ride, whoever is with her', () => {
    const t = scenario({ phase: 'ride', me: { V: KASUMI, hand: [KASUMI] } }).ride(KASUMI);
    expect(leading(t)).toEqual([23_000, 1, 3]);
  });
  test('plays Music of her band from the drop zone or the deck, if no order has been played yet', () => {
    const me: SideSetup = { V: KASUMI, damage: 2, drop: [DRIVE_YOUR_HEART], deck: [ULTIMATE_SONG, TAE, G1] };
    const t = scenario({ me }).act('V');
    expect(t.me.faceUpDamage).toBe(1);
    expect(t.expect('option').options).toEqual(['Your drop', 'Your deck']);
    t.choose('drop').pick(DRIVE_YOUR_HEART);
    expect(t.me.at('BC')).toBe(DRIVE_YOUR_HEART);
    // Music is a card of the band as well.
    expect(t.ids(t.expect('cards').from)).toEqual([ULTIMATE_SONG, TAE]);
    t.pick(TAE);
    expect(t.me.zone('hand')).toEqual([TAE]);
    expect(t.canAct('V')).toBe(false);

    const other = scenario({ me }).act('V').choose('deck');
    expect(other.ids(other.expect('cards').from)).toEqual([ULTIMATE_SONG]);
    const late = scenario({ me: { ...me, hand: [DRIVE_YOUR_HEART] } })
      .play(DRIVE_YOUR_HEART)
      .pick();
    expect(late.canAct('V')).toBe(false);
  });
});

test('Tae Hanazono [Better Sound] does something else for each time she is paid for in a turn', () => {
  const me = { V: KASUMI, FL: TAE, hand: [KASUMI], soul: 5, deck: [G1, TRIGGER, TRIGGER, TRIGGER, G1] };
  const t = scenario({ phase: 'ride', me, opp: { hand: 5 } }).ride(KASUMI);
  const pay = (): Scenario => t.yes().pick(G1);
  t.battle().attack('V', 'V').noGuard().trigger('V');
  pay();
  expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([30_000, 1]);
  t.trigger('V');
  pay();
  t.trigger('V');
  pay();
  expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([30_000, 2]);
  expect(t.me.count('soul')).toBe(3);
  // The second time was about how many cards guard.
  expect(() => t.attack('FL', 'V').guard(G1)).toThrow();
  expect(t.guard(G1, G1).defending).toBe(23_000);
});
test('Tae Hanazono [Better Sound] asks for nothing after the trigger of a rear-guard, or without Kasumi', () => {
  const t = scenario({ me: { V: G3, FL: TAE, soul: 2, deck: [TRIGGER, G1] } });
  expect(t.battle().attack('V', 'V').noGuard().trigger('V').expect('battle')).toBeDefined();
});

describe('Rimi Ushigome [Toy Friends]', () => {
  test('costs damage or a card of the band, and strengthens herself and one of the band', () => {
    const me = { V: KASUMI, FL: TAE, FR: RIMI, BL: G1, damage: 1, hand: [SAYA, G1] };
    const t = scenario({ me }).act('FR');
    expect(t.expect('option').options).toEqual(['Counter-Blast 1', 'Put a card from hand into soul']);
    t.choose('soul');
    expect([t.me.zone('soul'), t.me.faceUpDamage, t.me.count('hand')]).toEqual([[SAYA], 1, 2]);
    expect(t.ids(t.expect('cards').from)).toEqual([TAE, RIMI]);
    t.pick('FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 25_000]);
    expect(t.canAct('FR')).toBe(false);
  });
  test('only lets its player draw against a vanguard below grade 3', () => {
    const t = scenario({ me: { V: KASUMI, FR: RIMI, damage: 1 }, opp: { V: G2 } }).act('FR');
    expect([t.me.count('hand'), t.me.power('FR')]).toEqual([1, 10_000]);
  });
});

test('Saya Yamabuki [Poster Girl] can be paid for with energy beside a grade 3 Kasumi', () => {
  const me = { BL: SAYA, damage: 1, energy: 3, drop: [TAE, G1] };
  const t = scenario({ me: { ...me, V: KASUMI } })
    .act('BL')
    .choose('Energy-Blast 3')
    .to('FL');
  expect([t.me.at('FL'), t.me.energy, t.me.faceUpDamage]).toEqual([TAE, 0, 1]);
  const early = scenario({ me: { ...me, V: KASUMI_2 } })
    .act('BL')
    .to('FL');
  expect([early.me.energy, early.me.faceUpDamage]).toEqual([3, 0]);
});

test('Arisa Ichigaya [Unstoppable Force!] leaves for the soul only after boosting one of the band', () => {
  const t = scenario({ me: { FL: TAE, FR: G2, BL: ARISA, BR: ARISA } }).battle();
  t.attack('FR', 'V', true).noGuard().attack('FL', 'V', true).noGuard().yes();
  expect([t.me.at('BL'), t.me.at('BR'), t.me.zone('soul'), t.me.count('hand')]).toEqual([
    null,
    ARISA,
    [ARISA],
    1,
  ]);
});

describe('Live Beyond!!', () => {
  test('keeps units from its circle and calls one of the band that is not there yet', () => {
    const me = { V: KASUMI, FL: TAE, BC: G1, hand: [LIVE_BEYOND, G1], drop: [TAE, RIMI], soul: [SAYA] };
    const t = scenario({ me }).play(LIVE_BEYOND);
    expect(t.ids(t.expect('cards').from)).toEqual([SAYA, RIMI]);
    expect(t.pick(SAYA).expect('circle').circles).toEqual(['FL', 'FR', 'BL', 'BR']);
    t.to('FR');
    expect(() => t.call(G1, 'BC')).toThrow();
    expect(t.call(G1, 'BL').me.at('BL')).toBe(G1);
  });
  test('gives Kasumi Triple Drive for a card, and against grade 3 she stands one of the band', () => {
    const me = { V: KASUMI, FL: TAE, BC: LIVE_BEYOND, hand: [G1] };
    const t = scenario({ me }).battle().yes();
    expect([t.me.drive(), t.me.zone('soul')]).toEqual([3, [G1]]);
    t.attack('FL', 'V').noGuard().attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    const early = scenario({ me, opp: { V: G2 } })
      .battle()
      .yes();
    expect(early.attack('V', 'V').expect('battle')).toBeDefined();
    expect(early.me.drive()).toBe(3);
  });
});

describe('Ultimate☆Song', () => {
  const me: SideSetup = {
    V: KASUMI,
    FL: TAE,
    hand: [ULTIMATE_SONG],
    drop: [ARISA, LIVE_BEYOND],
    deck: [RIMI],
  };
  test('calls a unit of the band that the other player can neither choose nor retire until his next turn ends', () => {
    const t = scenario({ me }).play(ULTIMATE_SONG).choose('deck').pick(RIMI).to('FR');
    const isSafe = (): boolean => t.me.has('FR', 'resist') && t.me.has('FR', 'cannotBeRetired');
    expect(isSafe()).toBe(true);
    t.endTurn().until('main');
    expect([t.active, isSafe()]).toEqual(['opp', true]);
    t.endTurn().until('main');
    expect([t.active, isSafe()]).toEqual(['me', false]);
  });
  test('calls two after a persona ride, even from both places', () => {
    const t = scenario({ phase: 'ride', me: { ...me, hand: [KASUMI, ULTIMATE_SONG], deck: [G1, RIMI] } });
    t.ride(KASUMI).play(ULTIMATE_SONG).choose('drop and deck').pick(ARISA, RIMI);
    t.to('FR').to('BR');
    expect([t.me.at('FR'), t.me.at('BR')]).toEqual([ARISA, RIMI]);
  });
  test('does nothing for other vanguards', () => {
    expect(
      scenario({ me: { ...me, V: G3 } })
        .play(ULTIMATE_SONG)
        .expect('main').order,
    ).toEqual([]);
  });
});

test('Kasumi Toyama brings her band along as she rides', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: KASUMI_0, ride: [KASUMI_1, KASUMI_2, KASUMI], hand: 1, deck: [G1, G1, ARISA, TAE] },
  });
  t.ride(KASUMI_1);
  // The one that went second draws a card.
  expect(t.first(KASUMI_0).ids(t.expect('cards').from)).toEqual([ARISA]);
  t.pick(ARISA);
  expect(t.me.zone('hand')).toEqual([G1, ARISA]);
  const next = scenario({
    phase: 'ride',
    me: { V: KASUMI_1, ride: [KASUMI_2, KASUMI], hand: 1, deck: [G1, G1, TAE, G1, G1, G1, G1, SAYA] },
  });
  next.ride(KASUMI_2);
  expect(next.ids(next.expect('cards').from)).toEqual([TAE]);
  expect(next.pick(TAE).me.zone('hand')).toEqual([TAE]);
});
