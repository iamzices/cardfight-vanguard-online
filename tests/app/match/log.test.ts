import { describe, expect, test } from 'vitest';
import { sentenceFor } from '#app/match/core/log.ts';
import { BLANK_STORY, continueStory, moral, type Story } from '#app/match/core/story.ts';
import type { Beat, PlayerView, Side, Spot } from '#engine';
import type { PlayerInfo } from '#match/protocol.ts';
import { scenario } from '../../support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
  { name: 'Kai', nation: 'keter-sanctuary', deckName: '', cover: '' },
];
const view = scenario({
  me: { V: 'D-BT02/001', FL: 'D-BT02/028', hand: ['D-SD01/003'] },
  opp: { V: 'D-BT05/004', FR: 'D-BT05/082', hand: ['D-BT05/074'] },
}).match.view(0);
const [mine, theirs] = view.sides;
const spot = (side: Side, zone: Spot['zone'], circle: Spot['circle'] = null): Spot => ({
  side,
  zone,
  circle,
});
const say = (beat: Beat): string | undefined => sentenceFor({ beat, view }, view, PLAYERS)?.text;

describe('the log', () => {
  test('says who did what, in the second person for you', () => {
    const call = (side: Side, uid: number): Beat => ({
      t: 'move',
      why: 'normal',
      cards: [{ uid, from: spot(side, 'hand'), to: spot(side, 'circle', 'FL') }],
    });
    expect(say(call(0, mine.circles.FL!))).toBe('You call Berserk Dragon to the front left');
    expect(say(call(1, theirs.circles.FR!))).toBe('Kai calls Glintbreath Dragon to the front left');
  });

  test('does not give away what the opponent draws', () => {
    const uid = theirs.hand[0]!;
    const draw: Beat = {
      t: 'move',
      why: 'draw',
      cards: [{ uid, from: spot(1, 'deck'), to: spot(1, 'hand') }],
    };
    expect(say(draw)).toBe('Kai draws a card');
  });

  test('keeps quiet about steps that only belong to something else', () => {
    const uid = mine.circles.V!;
    const cards = [{ uid, from: spot(0, 'circle', 'V'), to: spot(0, 'soul') }];
    expect(say({ t: 'move', why: 'rideOver', cards })).toBeUndefined();
    expect(say({ t: 'pose', uids: [uid], rest: true })).toBeUndefined();
    expect(say({ t: 'shuffle', side: 0 })).toBeUndefined();
  });

  test('leaves out what stays on a circle when the unit above it goes', () => {
    const [unit, factor] = [mine.circles.FL!, mine.circles.V!];
    const cards = [
      { uid: unit, from: spot(0, 'circle', 'FL'), to: spot(0, 'hand') },
      { uid: factor, from: spot(0, 'gauge'), to: spot(0, 'circle', 'FL') },
    ];
    expect(say({ t: 'move', why: null, cards })).toBe('Berserk Dragon goes to your hand');
  });

  test('names both units that go to the guardian circle together', () => {
    const cards = (['V', 'FL'] as const).map((circle) => ({
      uid: mine.circles[circle]!,
      from: spot(0, 'circle', circle),
      to: spot(0, 'gc'),
    }));
    expect(say({ t: 'move', why: 'intercept', cards })).toMatch(
      /^Dragonic Overlord and Berserk Dragon intercept/,
    );
    expect(say({ t: 'move', why: 'intercept', cards: cards.slice(1) })).toMatch(/^Berserk Dragon intercepts/);
  });

  test('calls the order zone memory as long as it is regarded as that', () => {
    const goes = (crest: string[]): string | undefined => {
      const remembers = scenario({ opp: { crest, order: ['DZ-BT02/EX07'] } }).match.view(0);
      const cards = [{ uid: remembers.sides[1].order[0]!, from: spot(1, 'deck'), to: spot(1, 'order') }];
      const beat: Beat = { t: 'move', why: null, cards };
      return sentenceFor({ beat, view: remembers }, view, PLAYERS)?.text;
    };
    expect(goes(['DZ-BT02/EX31'])).toBe('Yotsuba Nakano goes to Kai’s memory');
    expect(goes([])).toBe('Yotsuba Nakano goes to Kai’s order zone');
  });

  test('knows which ability was used, as far as the match does', () => {
    const used = (def: string, text: number | null) =>
      sentenceFor({ beat: { t: 'ability', side: 0, uid: mine.circles.V!, def, text }, view }, view, PLAYERS);
    const line = { kind: 'ability', side: 0, text: 'Dragonic Overlord uses its ability', def: 'D-BT02/001' };
    expect(used('D-BT02/001', 2)).toEqual({ ...line, ability: 2 });
    expect(used('D-BT02/001', null)).toEqual({ ...line, ability: null });
  });

  test('has a unit with [Völundr] played when it is armed', () => {
    const t = scenario({ me: { V: 'D-TB02/006', hand: ['D-TB02/019'] } });
    t.match.watching = [false, true];
    t.play('D-TB02/019');
    const said = t.match.takeFrames().flatMap(({ beat, views }) => {
      const sentence = sentenceFor({ beat, view: views[1]! }, null, PLAYERS);
      return sentence ? [sentence.text] : [];
    });
    expect(said).toEqual(['Lena plays Hrist']);
  });

  test('names triggers and what units gain', () => {
    const uid = mine.hand[0]!;
    const check: Beat = {
      t: 'check',
      side: 0,
      uid,
      def: 'D-SD01/011',
      drive: true,
      trigger: 'critical',
      power: 10_000,
      index: 0,
      of: 2,
    };
    expect(say(check)).toBe('Drive check: Zonne, critical trigger');
    expect(say({ t: 'boon', uids: [mine.circles.V!], stats: { power: 10_000, critical: 1 } })).toBe(
      'Dragonic Overlord gets +10,000 power and +1 critical',
    );
  });
});

describe('the story of a match', () => {
  const play = (beats: Beat[], of: PlayerView = view): Story =>
    beats.reduce((story, beat) => continueStory(story, { beat, view: of }), BLANK_STORY);
  const attack: Beat = {
    t: 'attack',
    side: 1,
    attacker: theirs.circles.V!,
    targets: [mine.circles.V!],
    boosters: [],
  };
  const trigger = (drive: boolean, side: Side): Beat => ({
    t: 'check',
    side,
    uid: 1,
    def: '',
    drive,
    trigger: 'critical',
    power: 10_000,
    index: 0,
    of: 1,
  });
  const lost: PlayerView = { ...view, winner: 1, reason: 'damage' };

  test('remembers the last attack and the triggers in it', () => {
    const story = play([
      attack,
      trigger(true, 1),
      { t: 'outcome', attacker: 1, hits: [], blocked: [], damage: 2 },
    ]);
    expect(story.blow).toMatchObject({ side: 1, attacker: 'D-BT05/004', triggers: ['critical'] });
    expect(moral(story, lost, PLAYERS)).toBe(
      'Majesty Lord Blaster dealt the last damage. The critical trigger in that attack came just in time.',
    );
  });

  test('leaves triggers of damage checks out, because they did not decide the attack', () => {
    const story = play([attack, trigger(false, 0), { ...trigger(false, 0), trigger: null } as Beat]);
    expect(story.blow?.triggers).toEqual([]);
  });

  test('counts every trigger for the player who checked it', () => {
    const heal = { ...trigger(false, 0), trigger: 'heal' } as Beat;
    const story = play([attack, trigger(true, 1), heal, attack, trigger(true, 1)]);
    expect(story.triggers).toEqual([['heal'], ['critical', 'critical']]);
  });

  test('names the other ways a match can end', () => {
    const end = (reason: PlayerView['reason'], winner: Side) =>
      moral(BLANK_STORY, { ...view, winner, reason }, PLAYERS);
    expect(end('concede', 0)).toBe('Kai conceded.');
    expect(end('deckOut', 1)).toBe('You ran out of cards.');
    expect(end('effect', 0)).toBe('Kai lost by the effect of a card.');
    expect(end('effect', 1)).toBe('You lost by the effect of a card.');
  });
});
