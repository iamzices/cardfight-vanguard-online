import { describe, expect, test } from 'vitest';
import { cardDb } from '#cards';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const OVER = 'DZ-TB01/020';
const NICE_ONE = 'DZ-TB01/011';
const SOLOMONS_SHIELD = 'DZ-TB01/060';
const BUDDY_CHARGE = 'DZ-TB01/046';
const BUDDY_HELP = 'DZ-TB01/076';
const DAMAGE_CONTROL = 'DZ-TB01/077';
const ULTIMATE_BUDDY = 'DZ-TB01/078';
const DRUM = 'DZ-TB01/007';
const YAMIGEDO = 'DZ-TB01/018';
const BYAKUYA = 'DZ-TB01/038';
const ONIMARU = 'DZ-TB01/068';
const COCYTUS_GREED = 'DZ-TB01/070';
const DRAGOENERGY = 'DZ-TB01/091';
const DRAGON_TRUST = 'DZ-TB01/092';
const DRAGON_BARRIER = 'DZ-TB01/094';
const GREEN_DRAGON_SHIELD = 'DZ-TB01/095';
const RAIGA = 'DZ-TB01/098';
const TRIO = 'DZ-TB01/108';
const BASTIN_CAPS = 'DZ-TB01/109';
const SOLOMON_TWO = 'DZ-TB01/110';
const SOLOMON_ONE = 'DZ-TB01/111';
const PATHETIC = 'DZ-TB01/112';
const CHILLAX = 'DZ-TB01/113';
const GUARDIAN_SWORDS = 'DZ-TB01/117';
const STEEL_BALL = 'DZ-TB01/118';
const TOME_OF_JUDGEMENT = 'DZ-TB01/119';
const MINAWAGAKUSHI = 'DZ-TB01/120';
const GEPPAKUGIRI = 'DZ-TB01/121';
const BLOOD_SUCKING_BIRD = 'DZ-TB01/122';
const RYUZENSHAKUMA = 'DZ-TB01/123';
const RINERYUSHO = 'DZ-TB01/124';

const gauge = (n: number): SideSetup => ({ gauges: { gauge: n }, crest: [GAUGE_ZONE] });
/** The vanguard of the opponent attacks this side, and it guards with one card. */
const guarded = (id: string, me: SideSetup = {}): Scenario =>
  scenario({ active: 'opp', me: { V: G3, hand: [id, G1], ...me }, opp: { V: G3, FL: G2 } })
    .battle()
    .attack('V', 'V')
    .guard(id);

describe('the trigger orders of the first Buddyfight set', () => {
  const all = Array.from({ length: 131 }, (_, i) => `DZ-TB01/${String(i + 1).padStart(3, '0')}`)
    .map((id) => cardDb.def(id))
    .filter((def) => def.order === 'trigger');

  test('guard as units of grade 0 with the shield that is printed on them', () => {
    expect(all).toHaveLength(24);
    for (const { id, shield } of all) {
      const t = guarded(id);
      const more = id === BUDDY_HELP || id === DAMAGE_CONTROL ? 5000 : 0;
      if (t.asking.kind === 'option') t.no();
      expect([id, t.defending]).toEqual([id, 13_000 + shield! + more]);
      const [guardian] = t.match.game.s.players[0].gc;
      expect(t.match.game.grade(guardian!)).toBe(0);
    }
  });
});

test('Buddy Charge goes to the soul after it has guarded', () => {
  const t = guarded(BUDDY_CHARGE).noGuard();
  t.until('option').yes();
  expect([t.me.zone('soul'), t.me.zone('drop')]).toEqual([[BUDDY_CHARGE], []]);
});

test('Buddy Help and Damage Control guard with less against a vanguard that is not of grade 3', () => {
  const shield = (id: string): number =>
    scenario({ active: 'opp', me: { V: G3, hand: [id, G1] }, opp: { V: G2 } })
      .battle()
      .attack('V', 'V')
      .guard(id).defending - 13_000;
  expect([shield(BUDDY_HELP), shield(DAMAGE_CONTROL)]).toEqual([5000, 15_000]);
});

test('Ultimate Buddy! goes beneath a rear-guard and gives it [Soulguard]', () => {
  const t = scenario({ me: { V: G3, FL: G2, hand: [ULTIMATE_BUDDY] } }).play(ULTIMATE_BUDDY);
  const { game } = t.match;
  expect([t.me.zone('gauge'), game.values(t.me.uid('FL')).stays.length]).toEqual([[ULTIMATE_BUDDY], 1]);
});

describe('a trigger order with an effect of its own', () => {
  const played = (id: string, me: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({ me: { V: G3, hand: [id], ...me }, opp: { V: G3, ...opp } }).play(id);
  const canPlay = (id: string, me: SideSetup): boolean =>
    scenario({ me: { V: G3, hand: [id], ...me } }).expect('main').order.length > 0;

  test('strengthens a unit of some race', () => {
    const powers = ([id, unit]: [string, string]) => played(id, { FL: unit, FR: G2 }).me.power('FL');
    expect(powers([DRAGOENERGY, DRUM])).toBe(13_000);
    expect(powers([STEEL_BALL, BYAKUYA])).toBe(13_000);
    expect(powers([RYUZENSHAKUMA, COCYTUS_GREED])).toBe(13_000);
  });

  test('goes beneath a unit of grade 2 or less for a gauge', () => {
    const t = played(DRAGON_TRUST, { ...gauge(1), FL: G2, FR: YAMIGEDO });
    expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[DRAGON_TRUST], [G1]]);
  });

  test('becomes a gauge, or brings some', () => {
    const gauges = (id: string, me: SideSetup = {}): string[] =>
      played(id, { ...gauge(0), deck: [G1, G2], ...me }).me.zone('gauge');
    expect(gauges(DRAGON_BARRIER)).toEqual([DRAGON_BARRIER]);
    expect(gauges(BLOOD_SUCKING_BIRD)).toEqual([BLOOD_SUCKING_BIRD, G1]);
    expect(gauges(SOLOMON_ONE)).toEqual([G1, G2]);
    expect(gauges(RINERYUSHO, { FL: G2 })).toEqual([G1]);
    expect(gauges(RINERYUSHO)).toEqual([]);
  });

  test('retires units of the opponent', () => {
    const opp: SideSetup = { FL: G2, FR: G1, BL: G1 };
    const left = (t: Scenario): (string | null)[] => (['FL', 'FR', 'BL'] as const).map((c) => t.opp.at(c));
    expect(left(played(BASTIN_CAPS, gauge(2), opp))).toEqual([null, G1, G1]);
    expect(left(played(GEPPAKUGIRI, { damage: 1 }, opp).pick('BL'))).toEqual([G2, G1, null]);
    const armed: SideSetup = { ...gauge(4), arms: [ONIMARU] };
    expect(left(played(GUARDIAN_SWORDS, armed, opp))).toEqual([null, null, G1]);
    expect([canPlay(GUARDIAN_SWORDS, armed), canPlay(GUARDIAN_SWORDS, gauge(4))]).toEqual([true, false]);
  });

  test('weakens all rear-guards of the opponent', () => {
    const t = played(PATHETIC, {}, { FL: G2, BL: G1 });
    expect([t.opp.power('FL'), t.opp.power('BL'), t.opp.power('V')]).toEqual([5000, 3000, 13_000]);
  });

  test('returns a unit of either player to hand', () => {
    const t = played(MINAWAGAKUSHI, { FL: G2 }, { FR: G1 });
    expect(t.expect('cards').from.toSorted()).toEqual([t.me.uid('FL'), t.opp.uid('FR')].toSorted());
    t.answer({ kind: 'cards', cards: [t.opp.uid('FR')] });
    expect([t.opp.zone('hand'), t.me.count('hand')]).toEqual([[G1], 0]);
  });

  test('calls a unit from the drop zone', () => {
    const t = played(TRIO, { damage: 1, drop: [BYAKUYA, 'DZ-TB01/050'] }).to('BC');
    expect([t.me.at('BC'), t.me.count('drop')]).toEqual([BYAKUYA, 2]);
  });

  test('turns damage face up', () => {
    const t = played(RAIGA, { FL: G2, spent: 2 });
    const up = (s: Scenario): number =>
      s.match.game.s.players[0].damage.filter((uid) => s.match.game.card(uid).up).length;
    expect([t.me.at('FL'), up(t)]).toEqual([null, 1]);
    expect(up(played(RAIGA, { spent: 2 }))).toBe(0);
  });

  test('draws two cards for the whole hand when there is much damage', () => {
    const me: SideSetup = { hand: [TOME_OF_JUDGEMENT, G1, G2], damage: 4, deck: [G3, G3] };
    const t = played(TOME_OF_JUDGEMENT, me);
    expect([t.me.zone('hand'), t.me.count('drop')]).toEqual([[G3, G3], 3]);
    expect(canPlay(TOME_OF_JUDGEMENT, { ...me, damage: 3 })).toBe(false);
  });

  test('can ask for another order that was played before it', () => {
    // The Second Volume needs the First, and a turn has room for both only with the help of another card.
    expect(canPlay(SOLOMON_TWO, {})).toBe(false);
    const me: SideSetup = { ...gauge(0), V: 'DZ-TB01/009', hand: [SOLOMON_ONE, SOLOMON_TWO], spent: 1 };
    const t = scenario({ me }).play(SOLOMON_ONE);
    t.play(SOLOMON_TWO);
    expect(t.match.game.card(t.match.game.s.players[0].damage[0]!).up).toBe(true);
  });
});

test('Green Dragon Shield turns damage face up for a card from hand if there is none left', () => {
  const t = guarded(GREEN_DRAGON_SHIELD, { spent: 1 }).yes();
  const { game } = t.match;
  expect([game.card(game.s.players[0].damage[0]!).up, t.me.count('hand')]).toEqual([true, 0]);
  const other = guarded(GREEN_DRAGON_SHIELD, { damage: 1 });
  expect(other.asking.kind).toBe('guard');
});

test('Chillax! strengthens the next unit that is attacked in the turn, and only that one', () => {
  const t = scenario({
    active: 'opp',
    me: { ...gauge(1), V: G3, hand: [CHILLAX, G1] },
    opp: { V: G3, FL: G2, FR: G2 },
  });
  t.battle().attack('V', 'V').guard(CHILLAX).yes().noGuard().until('battle');
  expect(t.me.power('V')).toBe(13_000);
  t.attack('FL', 'V');
  expect(t.me.power('V')).toBe(18_000);
  t.noGuard().until('battle').attack('FR', 'V');
  expect(t.me.power('V')).toBe(13_000);
});

test('Future Card Buddyfight takes back a normal order and gives [Critical] to the vanguard and a Buddy Monster', () => {
  const buddyfighter = card([act('RC', {}, (c) => c.rule('me', { buddies: ['Blank Grade 2'] }, 'fight'))]);
  const t = scenario({
    me: { V: G3, FL: buddyfighter, FR: G2, deck: [OVER], drop: [SOLOMONS_SHIELD, NICE_ONE] },
    opp: { V: G3, hand: [G1] },
  });
  t.act('FL').battle().attack('V', 'V').noGuard().trigger('V').until('battle', 'trigger');
  expect(t.me.zone('removed')).toEqual([OVER]);
  expect(t.me.zone('hand')).toContain(NICE_ONE);
  expect([t.me.critical('V'), t.me.critical('FR'), t.me.critical('FL')]).toEqual([2, 2, 1]);
  expect(t.me.power('V')).toBe(100_013_000);
});
