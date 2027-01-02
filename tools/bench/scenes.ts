/**
 * Situations that would take many turns to reach, set up directly. Real ones are played on by the rules;
 * posed ones show a single question, answer nothing, and are only there to be looked at.
 */
import { simpleAnswer } from '#ai/simple.ts';
import { cardDb } from '#cards';
import { CARDS } from '#cards/pool.ts';
import { type Answer, type Decision, Match, type PlayerView, type Side, type TriggerKind } from '#engine';
import type { GameState } from '#engine/state.ts';
import type { ConnectionStatus, MatchClient, Note, PlayerInfo, Step, Update } from '#match/protocol.ts';
import { type Setup, scenario } from '../../tests/support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: 'Dragonic Overlord', cover: 'D-BT02/001' },
  { name: 'Tom', nation: 'keter-sanctuary', deckName: 'Blaster Blade', cover: 'D-BT05/004' },
];

/** Runs a prepared match on the page itself, with the plainest opponent there is. */
class SceneMatch implements MatchClient {
  readonly mode = 'computer';
  readonly you: Side = 0;
  readonly status: ConnectionStatus = 'live';
  readonly players = PLAYERS;
  readonly game: Match;
  private readonly listeners = new Set<(update: Update) => void>();

  constructor(game: Match) {
    this.game = game;
  }
  private take(change: Partial<Update> = {}): Update {
    const steps: Step[] = this.game
      .takeFrames()
      .flatMap(({ beat, views }) => (views[0] ? [{ beat, view: views[0] }] : []));
    const decision = this.game.decisionFor(0);
    const waiting = !decision && this.game.winner === null;
    return { steps, view: this.game.view(0), decision, waiting, ...change };
  }
  private send(change: Partial<Update> = {}): void {
    const update = this.take(change);
    for (const listener of this.listeners) listener(update);
  }
  private publish(): void {
    this.send();
    let acted = false;
    while (this.game.decisionFor(1) && !(acted && this.game.decisionFor(0))) {
      this.game.answer(1, simpleAnswer(this.game, 1));
      acted = true;
    }
    if (acted) this.send();
  }
  subscribe(listener: (update: Update) => void): () => void {
    this.listeners.add(listener);
    listener(this.take({ steps: [] }));
    if (!this.game.decisionFor(0)) setTimeout(() => this.publish(), 300);
    return () => this.listeners.delete(listener);
  }
  onStatus(): () => void {
    return () => {};
  }
  answer(answer: Answer): void {
    const refused = this.game.whyIllegal(0, answer);
    if (refused) {
      this.send({ refused });
      return;
    }
    this.game.answer(0, answer);
    setTimeout(() => this.publish(), 20);
  }
  concede(): void {
    this.game.concede(0);
    this.publish();
  }
}

/** Puts real cards in place of the blank ones that fill up decks and piles. About every third is a trigger. */
function dress(state: GameState, prepare?: (state: GameState) => void): GameState {
  for (const card of state.cards) {
    if (!card.def.startsWith('BLANK')) continue;
    const { nation } = PLAYERS[card.owner];
    const isTrigger = card.uid % 3 === 0;
    const pool = CARDS.filter(
      (c) =>
        c.nation === nation &&
        c.kind === 'unit' &&
        c.grade < 3 &&
        c.trigger !== 'over' &&
        (c.trigger !== undefined) === isTrigger,
    );
    card.def = pool[(card.uid * 37) % pool.length]!.id;
  }
  prepare?.(state);
  return state;
}

const OVERLORD = 'D-BT02/001';
const NEHALEM = 'D-BT02/027';
const BERSERK = 'D-BT02/028';
const RINO = 'D-SD01/003';
const TRICKSTAR = 'D-SD01/009';
const ARCS = 'D-BT01/011';
const CRITICAL = 'D-SD01/011';
const PERFECT = 'D-BT01/031';
const BLITZ = 'D-BT04/072';
const ORDER = 'D-SD01/015';
const LORD = 'D-BT05/004';
const BLADE = 'D-BT05/005';

const field = { FL: BERSERK, FR: NEHALEM, BL: RINO, BC: RINO, BR: 'D-SS05/Re40' };
const theirs = {
  V: LORD,
  FL: 'D-BT05/082',
  FR: BLADE,
  BC: 'D-BT05/074',
  hand: 5,
  damage: 3,
  soul: 5,
  drop: 6,
};

interface Scene extends Setup {
  prepare?: (state: GameState) => void;
}
const REAL: Record<string, Scene> = {
  main: {
    me: {
      V: OVERLORD,
      FL: BERSERK,
      BL: NEHALEM,
      hand: [RINO, 'D-SD01/002', 'D-SS05/Re40', BERSERK, 'D-SS12/085', CRITICAL, 'D-BT01/012'],
      damage: 3,
      soul: 4,
    },
    opp: { V: LORD, FL: 'D-BT05/082', BC: 'D-BT05/074', hand: 5, damage: 2, soul: 3 },
  },
  dress: { me: { V: OVERLORD, FR: TRICKSTAR, hand: [ARCS, ORDER, RINO], damage: 2, soul: 3 }, opp: theirs },
  /** Several sets of units could lie beneath the cards in hand. */
  xover: {
    me: {
      V: 'D-BT06/001',
      FL: TRICKSTAR,
      FR: 'D-BT10/019',
      BC: 'D-BT09/002',
      BR: 'DZ-SS15/Re06',
      hand: ['D-BT06/002', 'D-BT13/001', RINO, CRITICAL],
      damage: 3,
      soul: 3,
    },
    opp: theirs,
  },
  ride: {
    phase: 'ride',
    me: { V: RINO, ride: [NEHALEM, OVERLORD], hand: [BERSERK, OVERLORD, CRITICAL, RINO], damage: 2 },
    opp: theirs,
  },
  /** Which G unit to place, with the crest that allows it and one that has been used already. */
  stride: {
    phase: 'ride',
    me: {
      V: 'D-SS04/001',
      FL: 'D-SS04/007',
      FR: 'D-SS04/005',
      crest: ['D-SS04/019'],
      gzone: ['D-SS04/017', 'D-SS04/018', 'DZ-BT06/009', 'DZ-BT06/009', 'D-SS04/018'],
      strode: ['D-SS04/018'],
      hand: ['D-SS04/001', 'D-SS04/005', RINO, ARCS],
      damage: 3,
      soul: 4,
    },
    opp: theirs,
  },
  /** A vanguard that holds two Arms, with a card to arm it with in the drop zone. */
  arms: {
    me: {
      V: 'DZ-BT07/001',
      arms: ['D-SD06/014', 'D-SD06/015'],
      ...field,
      hand: [RINO, ARCS],
      drop: ['DZ-BT07/033'],
      damage: 2,
      soul: 4,
    },
    opp: theirs,
  },
  /** Two abilities of one order cost the same. On a narrow screen the order itself is only a number. */
  abilities: {
    me: { V: 'DZ-BT13/014', FL: BERSERK, order: ['DZ-BT13/142'], hand: [RINO, ARCS], damage: 2, soul: 2 },
    opp: theirs,
  },
  /** A deity on the Astral Plane behind the vanguard. */
  astral: {
    me: {
      V: 'DZ-SS15/15thSP09',
      FL: 'DZ-SS15/15thSP10',
      FR: 'DZ-SS15/15thSP10',
      BC: 'DZ-SS15/LG20',
      hand: 4,
      soul: 3,
    },
    opp: theirs,
  },
  /** The top card of the deck lies face up. */
  open: { me: { V: OVERLORD, ...field, order: ['DZ-BT16/020'], hand: 3 }, opp: theirs },
  /** The vanguard is about to be deleted. */
  deleted: {
    me: { V: 'DZ-BT16/010', soul: ['DZ-BT16/059'], ...field, damage: 2, hand: 3 },
    opp: theirs,
  },
  persona: {
    phase: 'ride',
    me: { V: OVERLORD, ...field, hand: [OVERLORD, RINO, CRITICAL], damage: 3, soul: 5 },
    opp: theirs,
  },
  /** From a persona ride to the last blow in one turn, as in the README. */
  finale: {
    phase: 'ride',
    me: { V: OVERLORD, ...field, hand: [OVERLORD, RINO, CRITICAL, 'D-SD01/012'], damage: 4, soul: 5 },
    opp: { ...theirs, hand: 0, damage: 5, drop: 14 },
  },
  battle: { phase: 'battle', me: { V: OVERLORD, ...field, hand: 4, damage: 3, soul: 5 }, opp: theirs },
  guard: {
    active: 'opp',
    turn: 7,
    phase: 'battle',
    me: {
      V: OVERLORD,
      ...field,
      hand: [CRITICAL, RINO, PERFECT, OVERLORD, BLITZ, 'D-SD01/012'],
      damage: 4,
      soul: 4,
    },
    opp: theirs,
  },
  /** The opponent's units have something to say. */
  foe: {
    active: 'opp',
    turn: 7,
    phase: 'main',
    me: { V: OVERLORD, ...field, hand: [CRITICAL, RINO, PERFECT, 'D-SD01/012'], damage: 3, soul: 4 },
    opp: { V: LORD, BC: 'D-BT05/074', hand: [BLADE, BLADE, 'DZ-BT01/011'], damage: 4, soul: 5, drop: 6 },
  },
  /** Nobody can stop your attack. */
  strike: {
    phase: 'battle',
    me: { V: OVERLORD, ...field, hand: 4, damage: 3, soul: 5 },
    opp: { ...theirs, hand: 0, damage: 1 },
  },
  /** You are attacked by a vanguard alone. */
  struck: {
    active: 'opp',
    turn: 7,
    phase: 'battle',
    me: { V: OVERLORD, ...field, hand: [CRITICAL, RINO, PERFECT, 'D-SD01/012'], damage: 2, soul: 4 },
    opp: { V: LORD, BC: 'D-BT05/074', hand: 5, damage: 3, soul: 5, drop: 6 },
  },
  /** One more hit wins, or loses. */
  final: {
    phase: 'battle',
    me: { V: OVERLORD, ...field, hand: 3, damage: 5, soul: 4 },
    opp: { ...theirs, hand: 0, damage: 5 },
  },
  /** "Choose a card from your drop, and call it": an order can be chosen as well, but stays where it is. */
  callDrop: {
    me: {
      V: 'D-BT01/009',
      hand: ['D-BT02/009', 'D-BT01/114', 'D-BT03/023'],
      drop: ['D-BT01/054', 'D-BT02/009', 'D-BT02/025', 'D-BT03/050', 'D-BT01/115'],
      damage: 2,
    },
    opp: theirs,
  },
  /** The same from hand, where an order goes to the drop zone. An attack of the vanguard leads there. */
  callHand: {
    phase: 'battle',
    me: {
      V: 'DZ-BT04/004',
      FL: 'D-BT04/005',
      FR: 'D-BT01/069',
      BL: 'D-BT02/014',
      hand: ['D-BT02/081', 'D-BT01/033', 'D-BT02/034', 'D-BT01/077'],
      soul: 15,
      damage: 3,
    },
    opp: { ...theirs, hand: 0 },
  },
  /** As crowded as a match can get. */
  late: {
    active: 'opp',
    turn: 13,
    phase: 'battle',
    me: {
      V: OVERLORD,
      ...field,
      hand: [
        CRITICAL,
        CRITICAL,
        RINO,
        RINO,
        PERFECT,
        OVERLORD,
        OVERLORD,
        BLITZ,
        'D-SD01/012',
        BERSERK,
        ORDER,
        'D-SD01/014',
      ],
      damage: 4,
      spent: 1,
      soul: 15,
      drop: 22,
      bind: 9,
      order: ['DZ-BT07/081', 'DZ-BT07/150', 'DZ-BT07/081'],
      energy: 10,
      rested: ['V', 'BR', 'BL'],
    },
    opp: { ...theirs, BL: 'D-BT05/074', BR: 'D-BT05/074', damage: 5, soul: 14, drop: 19, bind: 6, energy: 8 },
    prepare: (state) => {
      state.players[0].markers = {
        FL: ['Dragontree'],
        BC: ['Dragontree'],
        FR: ['Infinity Eyes#1', 'Infinity Eyes#1'],
      };
      state.players[1].markers = { FL: ['Infinity Eyes#1'], V: ['Dragontree'] };
    },
  },
};

// ── Posed questions ────────────────────────────────────────────────────────────────────────────────

/** A decision without the parts that are the same for all of them. */
type Pose = Decision extends infer D
  ? D extends Decision
    ? Omit<D, 'id' | 'side' | 'source'> & { source?: Decision['source'] }
    : never
  : never;

class PosedMatch implements MatchClient {
  readonly mode = 'computer';
  readonly you: Side = 0;
  readonly status: ConnectionStatus;
  readonly players = PLAYERS;
  private readonly update: Update;

  constructor(view: PlayerView, pose: Pose | null, notes?: Note[], status: ConnectionStatus = 'live') {
    const decision = pose && ({ id: 1, side: 0, source: null, ...pose } as Decision);
    this.update = { steps: [], view, decision, waiting: !decision, ...(notes && { notes }) };
    this.status = status;
  }
  subscribe(listener: (update: Update) => void): () => void {
    listener(this.update);
    return () => {};
  }
  onStatus(): () => void {
    return () => {};
  }
  answer(answer: Answer): void {
    console.info('answer', JSON.stringify(answer));
  }
  concede(): void {}
}

const base = (): { view: PlayerView; deck: number[] } => {
  const { match } = scenario({
    me: { V: OVERLORD, ...field, hand: 5, damage: 3, soul: 7, drop: 9 },
    opp: theirs,
  });
  const state = dress(match.game.s);
  const game = Match.resume({ state, since: [] }, cardDb, [true, false]);
  const view = game.view(0);
  // Cards from the deck are only in a view while they are being shown.
  const deck = state.players[0].deck.slice(0, 16);
  for (const uid of deck)
    view.cards[uid] = {
      uid,
      def: state.cards[uid]!.def,
      owner: 0,
      side: 0,
      zone: 'deck',
      circle: null,
      rest: false,
      up: true,
    };
  return { view, deck };
};
const source = (view: PlayerView, circle: 'V' | 'FR', text: number) => {
  const uid = view.sides[0].circles[circle]!;
  return { uid, def: view.cards[uid]!.def!, text };
};

/** The opponent's vanguard attacks the units on these circles. */
function attackOn(
  circles: ('V' | 'FL' | 'FR')[],
  attack: number,
  defence?: number,
  atLeast = 0,
): MatchClient {
  const { view } = base();
  const attacker = view.sides[1].circles.V!;
  const targets = circles.map((circle) => {
    const uid = view.sides[0].circles[circle]!;
    return { uid, defence: defence ?? view.cards[uid]!.power! };
  });
  view.active = 1;
  view.phase = 'battle';
  view.battle = { step: 'guard', side: 1, attacker, boosters: [], attack, targets };
  view.cards[attacker]!.rest = true;
  return new PosedMatch(view, {
    kind: 'guard',
    targets: targets.map((target) => ({ ...target, attack, cannotBeHit: false })),
    hand: view.sides[0].hand,
    intercept: circles.length > 1 ? [] : [view.sides[0].circles.FR!],
    company: {},
    blitz: [],
    atLeast,
  });
}

const POSED: Record<string, () => MatchClient> = {
  search: () => {
    const { view, deck } = base();
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Choose up to 2 cards to take',
      intent: 'gain',
      verb: 'Take',
      from: deck.slice(0, 11),
      among: [],
      min: 0,
      max: 2,
      suggest: [],
      source: source(view, 'V', 1),
    });
  },
  look: () => {
    const { view, deck } = base();
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Choose up to a card to take',
      intent: 'gain',
      verb: 'Take',
      from: deck.slice(0, 2),
      among: deck.slice(2, 5),
      min: 0,
      max: 1,
      suggest: [],
      source: source(view, 'V', 1),
    });
  },
  show: () => {
    const { view, deck } = base();
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Nothing here can be chosen.',
      intent: 'gain',
      verb: 'Choose',
      from: [],
      among: deck.slice(0, 5),
      min: 0,
      max: 0,
      suggest: [],
      source: source(view, 'V', 1),
    });
  },
  discard: () => {
    const { view } = base();
    const { hand } = view.sides[0];
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Discard 2 cards',
      intent: 'lose',
      verb: 'Discard',
      from: hand,
      among: [],
      min: 2,
      max: 2,
      suggest: hand.slice(0, 2),
      source: source(view, 'FR', 2),
    });
  },
  retire: () => {
    const { view } = base();
    const { FL, FR, BC } = view.sides[1].circles;
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Choose a card',
      intent: 'harm',
      verb: 'Choose',
      from: [FL!, FR!, BC!],
      among: [],
      min: 1,
      max: 1,
      suggest: [],
      source: source(view, 'V', 2),
    });
  },
  /** Cards from several zones, so that each one says where it lies. */
  bind: () => {
    const { view } = base();
    const { hand, soul, drop } = view.sides[0];
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Choose 1 to 2 cards to bind',
      intent: 'arrange',
      verb: 'Bind',
      from: [...hand.slice(0, 2), ...soul.slice(0, 3), ...drop.slice(0, 7)],
      among: [],
      min: 1,
      max: 2,
      suggest: [],
      source: source(view, 'V', 2),
    });
  },
  /** Which damage to heal: one of them is spent, and suggested. */
  heal: () => {
    const { view } = base();
    const { damage } = view.sides[0];
    view.cards[damage[1]!]!.up = false;
    return new PosedMatch(view, {
      kind: 'cards',
      prompt: 'Choose a card to heal',
      intent: 'gain',
      verb: 'Heal',
      from: damage,
      among: [],
      min: 1,
      max: 1,
      suggest: [damage[1]!],
      source: { uid: view.sides[0].hand[0]!, def: 'D-SD01/014', text: null },
    });
  },
  circle: () => {
    const { view, deck } = base();
    return new PosedMatch(view, {
      kind: 'circle',
      prompt: 'Call a unit',
      card: deck[0]!,
      of: 0,
      circles: ['FL', 'FR', 'BL', 'BC', 'BR'],
      source: source(view, 'V', 1),
    });
  },
  marker: () => {
    const { view } = base();
    return new PosedMatch(view, {
      kind: 'circle',
      prompt: 'Choose a circle',
      card: null,
      of: 1,
      circles: ['FL', 'FR', 'BL', 'BC', 'BR'],
      source: source(view, 'V', 1),
    });
  },
  option: () => {
    const { view } = base();
    return new PosedMatch(view, {
      kind: 'option',
      prompt: null,
      cost: 'Energy-Blast 4, Bind a card from drop',
      options: ['Use', 'Skip'],
      min: 1,
      max: 1,
      confirm: true,
      source: source(view, 'V', 2),
    });
  },
  options: () => {
    const { view } = base();
    return new PosedMatch(view, {
      kind: 'option',
      prompt: 'Choose two',
      options: [
        'Draw a card',
        'This unit gets 10,000 power until end of turn',
        'Retire one of your opponent’s rear-guards',
      ],
      min: 1,
      max: 2,
      source: source(view, 'V', 2),
    });
  },
  one: () => {
    const { view } = base();
    return new PosedMatch(view, {
      kind: 'option',
      prompt: 'How many tokens do you call?',
      options: ['2', '1', 'None'],
      min: 1,
      max: 1,
      source: source(view, 'V', 2),
    });
  },
  arrange: () => {
    const { view, deck } = base();
    return new PosedMatch(view, {
      kind: 'arrange',
      prompt: 'Put them on top of your deck in any order',
      cards: deck.slice(0, 5),
      source: source(view, 'V', 1),
    });
  },
  stack: () => {
    const { view } = base();
    const { V, FR } = view.sides[0].circles;
    const item = (uid: number, text: number) => ({ uid, def: view.cards[uid]!.def!, text });
    return new PosedMatch(view, { kind: 'stack', items: [item(V!, 1), item(FR!, 1), item(V!, 2)] });
  },
  /** A rear-guard is attacked, with numbers as long as they get before they are shortened. */
  rear: () => attackOn(['FL'], 128_000, 113_000),
  /** Weakened so much that its power is below zero, which the rules allow (11.11.1.7). */
  weak: () => attackOn(['V'], 13_000, -2000),
  /** An attack far above the vanguard, as late in a match: it takes several cards to stop it. */
  far: () => attackOn(['V'], 28_000, 8000),
  /** An over trigger went to the attacker. */
  huge: () => attackOn(['V'], 100_023_000, 13_000),
  even: () => attackOn(['V'], 13_000, 13_000),
  /** The whole front row is attacked at once, and a guard takes two cards from hand. */
  several: () => attackOn(['V', 'FL', 'FR'], 23_000, undefined, 2),
  notes: () => {
    const { view } = base();
    const { V } = view.sides[0].circles;
    const notes: Note[] = [
      {
        id: 'read',
        title: 'Your vanguard',
        text: 'It stands for you, and every hit on it is damage. Whoever has six first loses.',
        at: { uid: V! },
      },
      {
        id: 'do',
        title: 'Call',
        text: 'Drag a card beside your vanguard, and it attacks as well. Grades above your vanguard’s have to wait.',
        task: { take: view.sides[0].hand.slice(0, 1), to: [{ circle: 'FL' }, { circle: 'FR' }] },
      },
    ];
    return new PosedMatch(
      view,
      { kind: 'main', call: view.sides[0].hand, move: [], act: [], order: [], dress: [] },
      notes,
    );
  },
  lasting: () => {
    const { view } = base();
    const [me, them] = view.sides;
    me.states = ['Final Rush'];
    them.states = ['Final Rush', 'Final Burst'];
    me.effects = [
      { def: OVERLORD, text: 1 },
      { def: NEHALEM, text: 2 },
      { def: 'D-BT01/001', text: 1 },
      { def: BERSERK, text: 1 },
      { def: 'D-BT01/002', text: 2 },
    ];
    them.effects = [{ def: LORD, text: 1 }];
    view.cards[them.circles.V!]!.states = ['Malwyrm'];
    view.cards[me.circles.FL!]!.states = ['Friends'];
    return new PosedMatch(view, { kind: 'main', call: me.hand, move: [], act: [], order: [], dress: [] });
  },
  away: () => new PosedMatch(base().view, null, undefined, 'away'),
  reconnecting: () => new PosedMatch(base().view, null, undefined, 'reconnecting'),
  closed: () => new PosedMatch(base().view, null, undefined, 'closed'),
};
for (const trigger of ['critical', 'draw', 'heal'] satisfies TriggerKind[])
  POSED[`trigger-${trigger}`] = () => {
    const { view, deck } = base();
    const uid = deck[0]!;
    view.cards[uid] = {
      ...view.cards[uid]!,
      def: { critical: CRITICAL, draw: 'D-SD01/012', heal: 'D-SD01/014' }[trigger],
      zone: 'trigger',
    };
    view.sides[0].trigger = [uid];
    const units = Object.values(view.sides[0].circles).filter((u) => u !== null);
    return new PosedMatch(view, {
      kind: 'trigger',
      trigger,
      power: 10_000,
      units,
      critical: trigger === 'critical',
      source: { uid, def: view.cards[uid]!.def!, text: null },
    });
  };

/** `top` names cards that lie on top of your deck, one after the other, to see what checks look like. */
export function sceneMatch(name: string, top: string[] = []): MatchClient {
  const posed = POSED[name];
  if (posed) return posed();
  const { prepare, ...setup } = REAL[name] ?? REAL.main!;
  const { match } = scenario(setup);
  const state = dress(match.game.s, prepare);
  for (const [i, def] of top.entries()) state.cards[state.players[0].deck[i]!]!.def = def;
  const game = Match.resume({ state, since: [] }, cardDb, [true, false]);
  game.takeFrames();
  return new SceneMatch(game);
}
