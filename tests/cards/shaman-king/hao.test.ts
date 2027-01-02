/** Hao, the Spirit of Fire, and the followers he burns. */
import { describe, expect, test } from 'vitest';
import { type Circle, REAR_CIRCLES } from '#engine';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const HAO = 'D-TB03/127'; // Ambition for Shaman Kingdom, Hao
const MANA = 'D-TB03/126'; // Immeasurable Mana, Hao
const SMILE = 'D-TB03/125'; // Merciless Smile, Hao
const ONMYOJI = 'D-TB03/018'; // Great Onmyoji, Hao
const FUTURE_KING = 'D-TB03/019';
const STARS = 'D-TB03/068'; // Man of the Stars, Hao
const SPIRIT = 'D-TB03/046'; // Five Grand Elemental Spirits, Spirit of Fire
const HELLFIRE = 'D-TB03/069'; // Reign of Hellfire, Spirit of Fire
const SCORCHING = 'D-TB03/152'; // Scorching Reign, Spirit of Fire
const FOES = 'D-TB03/078'; // Strong Foes in the Way
const MATILDA = 'D-TB03/017';
const JACK = 'D-TB03/064';
const LUCHIST = 'D-TB03/043';
const OPACHO = 'D-TB03/044';
const KANNA = 'D-TB03/045';
const ASHCROFT = 'D-TB03/065';
const PANDA = 'D-TB03/062';
const TURBINE = 'D-TB03/063';
const MARION = 'D-TB03/066';
const CHUCK = 'D-TB03/113';
const PEYOTE = 'D-TB03/111';
const GRANDE = 'D-TB03/112';
const BILL = 'D-TB03/114';
const TEAM_MATES = 'D-TB03/115';
const BORIS = 'D-TB03/116';
const BLAUMRO = 'D-TB03/117';
const [ZEN, RYO] = ['D-TB03/118', 'D-TB03/119'];
const ORDER = 'D-TB03/165'; // No Matter What
const YOH = 'D-TTD03/001';

describe('the way to Hao', () => {
  test('looks for the Spirit of Fire among seven cards', () => {
    const deck = [G1, SCORCHING, G1, G1, SPIRIT, G1, G1, HELLFIRE];
    const t = scenario({ phase: 'ride', me: { V: MANA, ride: [SMILE], hand: [G1], deck } }).ride(SMILE);
    expect(t.ids(t.expect('cards').from)).toEqual([SCORCHING, SPIRIT]);
    expect(t.pick(SPIRIT).me.zone('hand')).toContain(SPIRIT);
  });
  test('calls a shaman from the drop', () => {
    const me = { V: SMILE, ride: [ONMYOJI], hand: [G1], drop: [MATILDA, SPIRIT, G1] };
    const t = scenario({ phase: 'ride', me }).ride(ONMYOJI);
    expect(t.ids(t.expect('cards').from)).toEqual([MATILDA]);
    expect(t.pick(MATILDA).to('FL').me.at('FL')).toBe(MATILDA);
  });
  test('draws a card for having gone second', () => {
    const t = scenario({ phase: 'ride', me: { V: HAO, ride: [MANA], hand: [G1] } }).ride(MANA);
    expect(t.me.count('hand')).toBe(1);
  });
});

describe('Great Onmyoji', () => {
  const keys = (me: SideSetup) => scenario({ me }).acts('V');
  const look = (deck: string[]) => {
    const me = { V: ONMYOJI, damage: 1, deck };
    const t = scenario({ me });
    return t.act('V', keys(me)[0]!.key);
  };
  test('calls or discards each of the top two cards', () => {
    const t = look([G3, LUCHIST]).pick(G3, LUCHIST).to('FL').to('FR').until('main');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.count('drop')]).toEqual([G3, LUCHIST, 0]);
    const u = look([G3, LUCHIST]).pick(LUCHIST).to('FL').until('main');
    expect([u.me.at('FL'), u.me.zone('drop')]).toEqual([LUCHIST, [G3]]);
  });
  test('discards an order, which cannot be called', () => {
    const t = look([ORDER, LUCHIST]);
    expect(t.ids(t.expect('cards').from)).toEqual([LUCHIST]);
    expect(t.pick().me.zone('drop')).toEqual([ORDER, LUCHIST]);
  });
  const burn = (followers: [string, string, string], me: SideSetup = {}, opp: SideSetup = {}) => {
    const [FR, BL, BR] = followers;
    const setup = { V: ONMYOJI, FL: SPIRIT, FR, BL, BR, ...me };
    const t = scenario({ me: setup, opp });
    return t.act('V', keys(setup).at(-1)!.key).yes();
  };
  test('burns three followers, and the Spirit of Fire rises behind him', () => {
    const t = burn([G1, G1, G2], { soul: [G1] });
    expect([t.me.zone('bind'), t.me.at('BC'), t.me.power('V')]).toEqual([[G1, G1, G2], SPIRIT, 23_000]);
    const own = t
      .battle()
      .expect('battle')
      .attackers.find(({ uid }) => uid === t.me.uid('BC'));
    expect(own?.targets).toEqual([t.opp.uid('V')]);
  });
  test('may leave them alone', () => {
    const me = { V: ONMYOJI, FL: SPIRIT, FR: G1, BL: G1, BR: G1 };
    const t = scenario({ me });
    t.act('V', keys(me).at(-1)!.key).no();
    expect([t.me.power('V'), t.me.zone('soul'), t.me.count('bind'), t.me.at('BC')]).toEqual([
      23_000,
      [SPIRIT],
      0,
      null,
    ]);
  });
  test('two of the followers go to the soul', () => {
    const t = burn([MATILDA, MARION, G1]).until('main');
    expect([t.me.zone('bind'), t.me.zone('soul')]).toEqual([[G1], [MATILDA, MARION]]);
  });
  test('others come back to the hand for a cost', () => {
    const t = burn([LUCHIST, OPACHO, PANDA], { soul: [G1], damage: 1 });
    t.first(LUCHIST).yes().first(OPACHO).yes().yes();
    expect(t.me.zone('hand')).toEqual([LUCHIST, OPACHO, G1]);
    t.pick(G1);
    expect([t.me.zone('bind'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[PANDA], [G1, G1], 0]);
  });
  test('Bill takes a unit of the front row with him, Boris one of the back row, and Turbine a column', () => {
    const opp = { FL: G2, BL: G1, FR: G3, BC: G2 };
    const left = (follower: string, target: Circle) => {
      const t = burn([follower, G1, G1], { soul: [G1], damage: 1 }, opp).yes();
      const from = t.expect('cards').from.map((uid) => t.match.game.card(uid).circle);
      t.pick(target).until('main');
      return [from, REAR_CIRCLES.filter((circle) => t.opp.at(circle))];
    };
    expect(left(BILL, 'FR')).toEqual([
      ['FL', 'FR'],
      ['FL', 'BL', 'BC'],
    ]);
    expect(left(BORIS, 'BC')).toEqual([
      ['BL', 'BC'],
      ['FL', 'FR', 'BL'],
    ]);
    expect(left(TURBINE, 'BL')).toEqual([
      ['FL', 'FR', 'BL', 'BC'],
      ['FR', 'BC'],
    ]);
  });
  test('Peyote strengthens a unit', () => {
    const t = burn([PEYOTE, G1, G1], { damage: 1 }).yes().pick('V');
    expect(t.me.power('V')).toBe(33_000);
  });
});

describe('the Spirit of Fire', () => {
  const attack = (V: string, FL: string, me: SideSetup = {}) =>
    scenario({ me: { V, FL, ...me }, opp: { FL: G2, FR: G1, hand: [G1, G1, G1] } })
      .battle()
      .attack('FL', 'V');
  test('fights for Hao', () => {
    const t = attack(SMILE, SPIRIT);
    expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([33_000, 1]);
    expect(attack(YOH, SPIRIT).me.power('FL')).toBe(13_000);
  });
  test('charges a soul for every rear-guard that the cards of his master retire', () => {
    const me = { V: ONMYOJI, FL: SPIRIT, hand: [FOES], damage: 1 };
    const t = scenario({ me, opp: { FL: G2, BL: G1 } }).play(FOES);
    expect([t.opp.at('FL'), t.opp.at('BL')]).toEqual([null, null]);
    t.yes().no();
    expect([t.me.count('soul'), t.asking.kind]).toEqual([1, 'main']);
  });
  test('needs to be there for Strong Foes in the Way, like Hao', () => {
    const plays = (V: string, FL: string) =>
      scenario({ me: { V, FL, hand: [FOES], damage: 1 } }).expect('main').order.length;
    expect([plays(ONMYOJI, SPIRIT), plays(ONMYOJI, HELLFIRE), plays(YOH, SPIRIT)]).toEqual([1, 0, 0]);
  });
  test('Hellfire comes for nothing to Hao, and asks for two cards at once', () => {
    const t = scenario({ me: { V: ONMYOJI, hand: [HELLFIRE] }, opp: { hand: [G1, G1, G1] } });
    t.call(HELLFIRE, 'FL').yes();
    expect(t.me.critical('FL')).toBe(1);
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').atLeast).toBe(2);
    t.noGuard().attack('V', 'V');
    expect(t.expect('guard').atLeast).toBe(1);
  });
  test('Hellfire costs two cards of the soul for others', () => {
    const call = (soul: number) => scenario({ me: { V: YOH, hand: [HELLFIRE], soul } }).call(HELLFIRE, 'FL');
    expect(call(1).asking.kind).toBe('main');
    const t = call(2).yes();
    expect([t.me.count('soul'), t.me.critical('FL')]).toEqual([0, 1]);
  });
  test('has the help of the Man of the Stars', () => {
    const t = attack(SMILE, SPIRIT, { BL: STARS, BR: STARS }).first(STARS).yes().pick('FR');
    expect([t.me.rested('BL'), t.me.rested('BR'), t.opp.at('FR')]).toEqual([true, false, null]);
  });
});

test('Future King retires a rear-guard for three cards of the soul', () => {
  const t = scenario({ me: { FL: FUTURE_KING, soul: 3 }, opp: { FL: G2, FR: G1 } })
    .act('FL')
    .pick('FR');
  expect([t.opp.at('FR'), t.me.critical('FL'), t.canAct('FL')]).toEqual([null, 2, false]);
});

describe('the followers with their spirits', () => {
  test('Matilda finds Jack in the deck or in the drop, who trades a card', () => {
    const call = (me: SideSetup) =>
      scenario({ me: { V: ONMYOJI, hand: [MATILDA, G3], soul: 1, ...me } }).call(MATILDA, 'FL');
    const t = call({ drop: [JACK] })
      .yes()
      .until('cards')
      .pick(JACK)
      .to('BL')
      .yes();
    expect(t.pick(G3).me.zone('soul')).toEqual([G3]);
    expect([t.me.at('BL'), t.me.count('hand')]).toEqual([JACK, 1]);
    const alone = scenario({ me: { hand: [JACK] } }).call(JACK, 'FL');
    expect(alone.asking.kind).toBe('main');
    expect(call({ V: YOH, drop: [JACK] }).asking.kind).toBe('main');
  });
  test('Kanna finds Ashcroft, with whom she retires a strong unit', () => {
    const me = { V: ONMYOJI, hand: [KANNA], soul: 1, deck: [ASHCROFT] };
    const t = scenario({ me, opp: { FL: G2, FR: G1, BL: G3 } }).call(KANNA, 'FL');
    t.yes().pick(ASHCROFT).to('BL').until('main').battle().attack('FL', 'V', true).until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([G2, G3]);
    expect(t.pick('BL').opp.at('BL')).toBeNull();
  });
  test('Ashcroft protects her', () => {
    const me = { FL: KANNA, BL: ASHCROFT, FR: KANNA, soul: 1, hand: 1 };
    const t = scenario({ active: 'opp', turn: 5, me }).battle().attack('V', 'FL').yes();
    expect(t.expect('guard').targets[0]!.cannotBeHit).toBe(true);
    const other = scenario({ active: 'opp', turn: 5, me }).battle().attack('V', 'FR');
    expect(other.asking.kind).toBe('guard');
  });
  test('Opacho guards well for a card of his master', () => {
    const guard = (V: string) =>
      scenario({ active: 'opp', turn: 5, me: { V, hand: [OPACHO, G1, G2] } })
        .battle()
        .attack('V', 'V')
        .guard(OPACHO);
    expect(guard(ONMYOJI).yes().pick(G1).me.shield).toBe(20_000);
    expect(guard(YOH).me.shield).toBe(5000);
  });
  test('Luchist and Marion fight better for him, or after he has retired somebody', () => {
    const t = scenario({ me: { V: ONMYOJI, FL: LUCHIST, FR: MARION } });
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 15_000]);
    const me = { V: YOH, FL: LUCHIST, FR: MARION, BL: FUTURE_KING, soul: 3 };
    const u = scenario({ me, opp: { FL: G2 } });
    expect([u.me.power('FL'), u.me.power('FR')]).toEqual([10_000, 10_000]);
    u.act('BL');
    expect([u.me.power('FL'), u.me.power('FR')]).toEqual([10_000, 15_000]);
  });
  test('Chuck comes back to Marion once a turn, if there is room in her column', () => {
    const me: SideSetup = { V: YOH, FL: MARION, BC: MARION, drop: [CHUCK, CHUCK], soul: 4 };
    const t = scenario({ me }).act(CHUCK).pick(G1, G1);
    expect([t.me.at('BL'), t.me.zone('drop')]).toEqual([CHUCK, [CHUCK, G1, G1]]);
    /** Whether it would come to anything. */
    const comes = (of: Scenario) => of.acts(CHUCK).some(({ idle }) => !idle);
    expect(comes(t)).toBe(false);
    expect(comes(scenario({ me }))).toBe(true);
    expect(comes(scenario({ me: { ...me, BL: G1 } }))).toBe(false);
    expect(comes(scenario({ me: { ...me, FL: G2, BC: G1 } }))).toBe(false);
  });
  test('Peyote calls his fallen friends to the guardian circle', () => {
    const me = { V: ONMYOJI, FL: PEYOTE, bind: [ZEN, RYO, G1], hand: 1 };
    const t = scenario({ active: 'opp', turn: 5, me }).battle().attack('V', 'V');
    expect(t.ids(t.expect('cards').from)).toEqual([ZEN, RYO]);
    t.pick(ZEN, RYO);
    expect([t.me.count('gc'), t.defending]).toEqual([2, 23_000]);
  });
  test('Fantasma Grande attacks the front row from behind, next to Peyote', () => {
    const t = scenario({ me: { BL: GRANDE, FL: PEYOTE }, opp: { FL: G2, BR: G1 } });
    expect([t.me.power('BL'), t.me.critical('BL')]).toEqual([18_000, 1]);
    const { attackers } = t.battle().expect('battle');
    expect(attackers.find(({ uid }) => uid === t.me.uid('BL'))?.targets).toEqual([t.opp.uid('FL')]);
    const alone = scenario({ me: { BL: GRANDE }, opp: { FL: G2 } });
    expect([alone.me.power('BL'), alone.battle().expect('battle').attackers.length]).toEqual([13_000, 1]);
  });
  test('the Team-mates take the place of Bill', () => {
    const t = scenario({ me: { FL: BILL, BL: TEAM_MATES, damage: 1 } });
    t.battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([TEAM_MATES, BILL]);
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.rested('FL'), t.me.rested('BL')]).toEqual([
      13_000,
      1,
      false,
      true,
    ]);
  });
  test('Blaumro boosts Boris better', () => {
    const attacking = (FL: string) =>
      scenario({ me: { FL, BL: BLAUMRO }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V', true).attacking;
    expect([attacking(BORIS), attacking(G2)]).toEqual([28_000, 18_000]);
  });
  test('Zen and Ryo fight better together', () => {
    const power = (me: SideSetup) => {
      const t = scenario({ me, opp: { hand: 1 } });
      return t.battle().attack('FL', 'V').me.power('FL');
    };
    expect([power({ FL: ZEN, FR: RYO }), power({ FL: RYO, BC: ZEN })]).toEqual([15_000, 15_000]);
    expect([power({ FL: ZEN, FR: ZEN }), power({ FL: RYO })]).toEqual([10_000, 10_000]);
  });
});
