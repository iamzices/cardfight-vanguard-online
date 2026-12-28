/** What the tutorial says, and when. Read each list from top to bottom: that is the order of the lesson. */
import { shieldFor } from '#ai/simple.ts';
import {
  type AnswerOf,
  behind,
  type Circle,
  type DecisionKind,
  type DecisionOf,
  FRONT_ROW,
  type Game,
  type Side,
  type TriggerKind,
} from '#engine';
import { COMPUTER, HUMAN } from '../director.ts';
import type { Landmark, Note, Task } from '../protocol.ts';
import { BLASTER_BLADE, GENERATOR, MAJESTY, PERFECT_GUARD } from './decks.ts';

/** Damage that ends the match. */
export const LIMIT = 6;

/** A question to the player, and the match it is asked in. */
interface Scene<K extends DecisionKind = DecisionKind> {
  g: Game;
  d: DecisionOf<K>;
}
/** Always the same, or as the moment requires. */
type Told<T, K extends DecisionKind> = T | ((scene: Scene<K>) => T);

interface Saying<K extends DecisionKind> {
  id: string;
  /** The question it is said with. */
  asked: K;
  title: Told<string, K>;
  text: Told<string, K>;
  mouse?: string;
  at?: Told<Landmark, K>;
  task?: Told<Task, K>;
}
interface Lesson<K extends DecisionKind = DecisionKind> extends Saying<K> {
  /** Not before this turn. */
  from?: number;
  when?: (scene: Scene<K>) => boolean;
  /** Said with every question for as long as its time lasts. Others are said once. */
  stays?: true;
}
interface Objection<K extends DecisionKind = DecisionKind> extends Saying<K> {
  /** This answer deserves a second thought. */
  when: (scene: Scene<K>, answer: AnswerOf<K>) => boolean;
  /** Said every time. The player can insist on anything else. */
  firm?: true;
}
type AnyOf<Rows> = Rows[keyof Rows][];

// ── Looking at the table ─────────────────────────────────────────────────────────────────────────

const damageOf = (g: Game, side: Side): number => g.s.players[side].damage.length;
const attacksOf = (g: Game, side: Side): number =>
  g.s.history.filter(({ event }) => event.type === 'attacked' && event.side === side).length;
const isTheirs = (g: Game): boolean => g.s.active === COMPUTER;

const unitsIn = (g: Game, circles: readonly Circle[]): number[] =>
  circles.flatMap((circle) => g.unitAt(HUMAN, circle) ?? []);
/** Beside the vanguard. */
const FLANKS: Circle[] = ['FL', 'FR'];
const freeFlanks = (g: Game): Circle[] => FLANKS.filter((circle) => g.unitAt(HUMAN, circle) === null);
/** Where somebody could still boost a unit in the front row. */
const freeBehind = (g: Game): Circle[] =>
  FRONT_ROW.flatMap((circle) => {
    const back = behind(circle)!;
    return g.unitAt(HUMAN, circle) !== null && g.unitAt(HUMAN, back) === null ? [back] : [];
  });
const boostersOf = (g: Game): number[] => unitsIn(g, FRONT_ROW).flatMap((uid) => g.boosterFor(uid) ?? []);
const yetToAttack = (g: Game): number[] => unitsIn(g, FRONT_ROW).filter((uid) => !g.card(uid).rest);

const strengthOf = (g: Game, attacker: number, boost = false): number => {
  const booster = boost ? g.boosterFor(attacker) : null;
  return g.power(attacker) + (booster === null ? 0 : g.power(booster));
};
/** Another unit of the same grade is no better than none. */
const grows = (g: Game, uid: number | null): boolean =>
  uid !== null && g.grade(uid) > g.grade(g.vanguard(HUMAN));
const strongest = (g: Game, uids: number[]): number[] =>
  uids.toSorted((a, b) => g.power(b) - g.power(a)).slice(0, 1);
const inHand = (g: Game, def: string): number[] =>
  g.s.players[HUMAN].hand.filter((uid) => g.card(uid).def === def).slice(0, 1);

/** What the player could stop the attack of the moment with. */
const blockers = ({ g, d: { targets, hand } }: Scene<'guard'>): number[] | null => {
  const [t] = targets;
  return t && !t.cannotBeHit && t.attack >= t.defence ? shieldFor(g, hand, t.attack - t.defence) : null;
};
/** It gets through as things stand. */
const isOpen = ({ d: { targets } }: Scene<'guard'>): boolean =>
  targets.some((t) => !t.cannotBeHit && t.attack >= t.defence);

// ── What there is to do ──────────────────────────────────────────────────────────────────────────

const BUTTON: Landmark = { button: 'main' };
const toCircles = (circles: Circle[]): Landmark[] => circles.map((circle) => ({ circle }));

const callOne = ({ g, d }: Scene<'main'>): Task | null => {
  const [take, to] = [strongest(g, d.call), freeFlanks(g)];
  return take.length && to.length ? { take, to: toCircles(to) } : null;
};
const boostOne = ({ g, d }: Scene<'main'>): Task | null => {
  const take = strongest(
    g,
    d.call.filter((uid) => g.def(uid).boost),
  );
  const to = freeBehind(g);
  return take.length && to.length ? { take, to: toCircles(to) } : null;
};
/** The vanguard has yet to attack. */
const canLead = ({ g }: Pick<Scene, 'g'>): boolean => !g.card(g.vanguard(HUMAN)).rest;
const attackThem = ({ g }: Pick<Scene, 'g'>): Task => ({
  take: [g.vanguard(HUMAN)],
  to: [{ uid: g.vanguard(COMPUTER) }],
});
const guardWith = (scene: Scene<'guard'>): Task => ({ take: blockers(scene) ?? [], to: [BUTTON] });

/** What a trigger brings, whoever gets it. A front trigger asks nobody, and neither deck has an over trigger. */
const BONUS: Partial<Record<TriggerKind, string>> = {
  critical: 'one more damage and +10,000 power',
  draw: '+10,000 power and another card for your hand',
  heal: '+10,000 power, and heals one damage unless your opponent has more',
};
/** The same for somebody who knows about the power. */
const BESIDES: Partial<Record<TriggerKind, string>> = {
  critical: 'Pick your vanguard for one more damage.',
  draw: 'You drew a card as well.',
  heal: 'It also heals, unless your opponent has more damage.',
};
const nameOf = ({ d }: Scene<'trigger'>): string =>
  `${d.trigger.charAt(0).toUpperCase()}${d.trigger.slice(1)} trigger`;
/** The power goes to the first of these. A critical is given before it, and does most for the vanguard. */
const giveTo = ({ g, d }: Scene<'trigger'>, units: number[]): Task => ({
  take: [...(d.critical ? [g.vanguard(HUMAN)] : []), ...units.slice(0, 1)],
});

const whatIsLeft = ({ g }: Pick<Scene, 'g'>): string => {
  const left = LIMIT - damageOf(g, COMPUTER);
  return left === 1 ? 'One more hit wins' : `${left} more damage wins`;
};

// ── The lesson ───────────────────────────────────────────────────────────────────────────────────

const LESSONS: AnyOf<{ [K in DecisionKind]: Lesson<K> }> = [
  // Turn 2, the player's first
  {
    id: 'vanguard',
    asked: 'ride',
    title: 'Your vanguard',
    text: 'It stands for you, and every hit on it is damage. Whoever has six first loses.',
    at: ({ g }) => ({ uid: g.vanguard(HUMAN) }),
  },
  {
    id: 'ride',
    asked: 'ride',
    when: ({ d }) => d.deck.length > 0,
    title: 'Ride',
    text: 'Every turn your vanguard gains a grade. The raised card from your hand pays for it.',
    task: ({ d }) => ({ take: d.deck.slice(0, 1), to: [BUTTON] }),
  },
  {
    id: 'call',
    asked: 'main',
    when: (s) => !unitsIn(s.g, FLANKS).length && callOne(s) !== null,
    stays: true,
    title: 'Call',
    text: 'Drag a card beside your vanguard and it attacks, too. Higher grades have to wait.',
    task: (s) => callOne(s) ?? {},
  },
  {
    id: 'battle',
    asked: 'main',
    when: ({ g }) => g.s.turn === 2 && unitsIn(g, FLANKS).length > 0,
    title: 'On to the battle',
    text: 'You can call more, but cards in your hand protect you later.',
    task: { to: [BUTTON] },
  },
  {
    id: 'attack',
    asked: 'battle',
    when: canLead,
    title: 'Attack',
    text: 'Pick your vanguard, then your opponent’s. It hits if its power is at least as high.',
    task: attackThem,
  },
  {
    id: 'drive',
    asked: 'trigger',
    when: ({ g }) => !isTheirs(g),
    title: 'Drive check',
    text: 'When your vanguard attacks, you turn up the top card of your deck and keep it.',
    at: ({ g, d }) => ({ uid: d.source?.uid ?? g.vanguard(HUMAN) }),
  },
  {
    id: 'trigger',
    asked: 'trigger',
    when: ({ g }) => !isTheirs(g),
    title: nameOf,
    text: ({ d }) =>
      `This one brings ${BONUS[d.trigger]}. Pick ${d.critical ? 'a unit for each, or the same one twice' : 'the unit that gets it'}.`,
    task: (s) => giveTo(s, [...yetToAttack(s.g), s.g.vanguard(HUMAN)]),
  },

  // Turn 3, the opponent's
  {
    id: 'guard',
    asked: 'guard',
    when: (s) => attacksOf(s.g, COMPUTER) === 1 && blockers(s) !== null,
    stays: true,
    title: 'Guard',
    text: 'Your cards now show their shield. Pick enough to end up above the attack.',
    task: guardWith,
  },
  {
    id: 'letThrough',
    asked: 'guard',
    when: (s) => !damageOf(s.g, HUMAN) && !s.g.s.players[HUMAN].gc.length && blockers(s) !== null,
    title: 'Let it through',
    text: 'A little damage is useful: it pays for abilities. Keep your cards this time.',
    task: { to: [BUTTON] },
  },

  // Turn 4
  {
    id: 'blade',
    asked: 'ride',
    when: ({ g, d }) => d.deck.some((uid) => g.card(uid).def === BLASTER_BLADE),
    title: 'Abilities',
    text: 'Blaster Blade has one for the moment you ride it. Hold the card to read it.',
    mouse: 'Blaster Blade has one for the moment you ride it. Rest the mouse on the card to read it.',
    task: ({ d }) => ({ read: d.deck[0]! }),
  },
  {
    id: 'counterBlast',
    asked: 'option',
    when: ({ d }) => d.cost !== undefined && d.source?.def === BLASTER_BLADE,
    title: 'Counter-Blast',
    text: 'Abilities can have a price. This one turns a card of your damage face down.',
    at: { zone: 'damage' },
    task: { to: [BUTTON] },
  },
  {
    id: 'column',
    asked: 'main',
    from: 4,
    when: (s) => !boostersOf(s.g).length && boostOne(s) !== null,
    stays: true,
    title: 'Boost',
    text: 'Drag a grade 0 or 1 behind an attacker, and it adds its power.',
    task: (s) => boostOne(s) ?? {},
  },
  // The same for whoever has somebody there already.
  {
    id: 'column',
    asked: 'main',
    from: 4,
    when: ({ g }) => boostersOf(g).length > 0,
    title: 'Boost',
    text: 'A grade 0 or 1 behind an attacker adds its power, as this one will.',
    at: ({ g }) => ({ uid: boostersOf(g)[0]! }),
  },
  {
    id: 'order',
    asked: 'battle',
    from: 4,
    when: (s) => canLead(s) && !attacksOf(s.g, HUMAN) && yetToAttack(s.g).length > 1,
    title: 'Vanguard first',
    text: 'If it turns up another trigger, a unit that has yet to attack can use the power.',
    task: attackThem,
  },
  {
    id: 'again',
    asked: 'trigger',
    from: 4,
    when: ({ g }) => !isTheirs(g) && yetToAttack(g).length > 0,
    title: nameOf,
    text: ({ d }) =>
      `${BESIDES[d.trigger]} ${d.critical ? 'Then pick' : 'Pick'} a unit that has yet to attack.`,
    task: (s) => giveTo(s, yetToAttack(s.g)),
  },

  // Turn 5, the opponent's
  {
    id: 'perfect',
    asked: 'guard',
    from: 5,
    when: (s) =>
      isOpen(s) &&
      s.g.s.battle?.attacker === s.g.vanguard(COMPUTER) &&
      s.g.drive(s.g.vanguard(COMPUTER)) > 1 &&
      inHand(s.g, PERFECT_GUARD).length > 0,
    title: 'Perfect guard',
    text: 'Their two drive checks may still add power. Aegismare Dragon stops any attack.',
    task: ({ g }) => ({ take: inHand(g, PERFECT_GUARD), to: [BUTTON] }),
  },

  // Turn 6
  {
    id: 'grade3',
    asked: 'ride',
    when: ({ g, d }) => d.deck.some((uid) => g.card(uid).def === MAJESTY),
    title: 'Grade 3',
    text: 'From now on your vanguard checks two cards whenever it attacks.',
    task: ({ d }) => ({ take: d.deck.slice(0, 1), to: [BUTTON] }),
  },
  {
    id: 'energy',
    asked: 'main',
    when: ({ g, d }) => d.act.some(({ uid }) => g.card(uid).def === GENERATOR),
    title: 'Energy',
    text: 'You gain three every turn. Pick it and pay seven to draw a card.',
    task: ({ g, d }) => ({
      take: d.act.flatMap(({ uid }) => (g.card(uid).def === GENERATOR ? [uid] : [])),
      to: [BUTTON],
    }),
  },
  {
    id: 'finish',
    asked: 'main',
    from: 6,
    stays: true,
    title: whatIsLeft,
    // Whoever has spent every card on guarding can still win with what stands on the table.
    text: ({ d }) =>
      d.call.length
        ? 'Fill your front row, put boosters behind it and attack with everything.'
        : 'Attack with everything.',
    task: (s) => callOne(s) ?? boostOne(s) ?? { to: [BUTTON] },
  },
  {
    id: 'finale',
    asked: 'battle',
    from: 6,
    when: canLead,
    title: whatIsLeft,
    text: 'Attack with everything, your vanguard first.',
    task: attackThem,
  },

  // Whenever it happens
  {
    id: 'damageCheck',
    asked: 'trigger',
    when: ({ g }) => isTheirs(g),
    title: nameOf,
    text: ({ d }) =>
      `Damage is checked as well. This card brings ${BONUS[d.trigger]}: pick ${d.critical ? 'a unit for each' : 'the unit that gets it'}.`,
    task: (s) => giveTo(s, [s.g.vanguard(HUMAN)]),
  },
];

// ── Second thoughts ──────────────────────────────────────────────────────────────────────────────

const OBJECTIONS: AnyOf<{ [K in DecisionKind]: Objection<K> }> = [
  {
    id: 'noRide',
    asked: 'ride',
    when: ({ g, d }, { uid }) => d.deck.length > 0 && !grows(g, uid),
    title: 'Ride first',
    text: 'Without a higher grade you cannot call your stronger units.',
    task: ({ d }) => ({ take: d.deck.slice(0, 1), to: [BUTTON] }),
  },
  {
    id: 'noCall',
    asked: 'main',
    when: ({ g, d }, answer) => answer.do === 'end' && d.call.length > 0 && !g.rearsOf(HUMAN).length,
    title: 'Call someone first',
    text: 'A unit beside your vanguard means a second attack.',
    task: (s) => callOne(s) ?? {},
  },
  {
    id: 'lastDamage',
    asked: 'guard',
    when: (s, answer) =>
      answer.do === 'done' &&
      s.d.targets[0]?.uid === s.g.vanguard(HUMAN) &&
      damageOf(s.g, HUMAN) + s.g.critical(s.g.s.battle!.attacker) >= LIMIT &&
      blockers(s) !== null,
    firm: true,
    title: 'Not this one',
    text: 'It would be your sixth damage, and you have the cards to stop it.',
    task: guardWith,
  },
  {
    id: 'noAttack',
    asked: 'battle',
    when: (_, { attacker }) => attacker === null,
    title: 'Attack first',
    text: 'Your units are in no danger while they attack.',
    task: ({ g, d }) => ({
      take: d.attackers.slice(0, 1).map(({ uid }) => uid),
      to: [{ uid: g.vanguard(COMPUTER) }],
    }),
  },
  {
    id: 'tooWeak',
    asked: 'battle',
    when: ({ g }, { attacker, target, boost }) =>
      attacker !== null &&
      target !== undefined &&
      // A trigger may still make up for what the vanguard lacks.
      attacker !== g.vanguard(HUMAN) &&
      strengthOf(g, attacker, boost) < g.power(target),
    title: 'That would miss',
    text: 'Its power has to be at least as high. Boost it, or attack with a stronger unit.',
    task: {},
  },
];

// ── Saying it ────────────────────────────────────────────────────────────────────────────────────

const fill = <T extends string | object>(told: Told<T, DecisionKind>, scene: Scene): T =>
  typeof told === 'function' ? told(scene) : told;
function noteFrom({ id, title, text, mouse, at, task }: Saying<DecisionKind>, scene: Scene): Note {
  return {
    id,
    title: fill(title, scene),
    text: fill(text, scene),
    ...(mouse && { mouse }),
    ...(at && { at: fill(at, scene) }),
    ...(task && { task: fill(task, scene) }),
  };
}

interface Teacher {
  /** What there is to say about this question: something to read first, perhaps, and then one thing to do. */
  notes(scene: Scene): Note[];
  objection(scene: Scene, answer: AnswerOf<DecisionKind>): Note | null;
  /** What need not be said again. A note that is not over yet will be, if the match is interrupted. */
  told(): string[];
}

/** Goes through the lists and remembers how far they have got. `told` is what was said before an interruption. */
export function teacher(told: string[]): Teacher {
  // Rows only ever meet questions and answers of their own kind.
  const lessons = LESSONS as unknown as Lesson[];
  const objections = OBJECTIONS as unknown as Objection[];
  const done = new Set(told);
  /** Said and not over yet, with the turn that was in. */
  const open = new Map<string, { row: Lesson; turn: number }>();
  const isAsked = ({ asked, from = 0 }: Lesson, { g, d }: Scene): boolean =>
    asked === d.kind && g.s.turn >= from;
  const holds = (row: Lesson, scene: Scene): boolean => isAsked(row, scene) && (row.when?.(scene) ?? true);

  return {
    notes(scene) {
      const { turn } = scene.g.s;
      for (const [id, { row, turn: since }] of open) {
        // Another question may come between, such as that of a card that was called.
        const goesOn = row.stays && since === turn && (holds(row, scene) || !isAsked(row, scene));
        if (goesOn) continue;
        open.delete(id);
        done.add(id);
      }
      const given: Note[] = [];
      for (const row of lessons) {
        const said = open.get(row.id)?.row ?? row;
        if (done.has(row.id) || said !== row || !holds(row, scene)) continue;
        given.push(noteFrom(row, scene));
        open.set(row.id, { row, turn });
        if (row.task) break;
      }
      return given;
    },
    objection(scene, answer) {
      const row = objections.find(
        ({ id, asked, when }) => asked === scene.d.kind && !done.has(id) && when(scene, answer),
      );
      if (!row) return null;
      if (!row.firm) done.add(row.id);
      return noteFrom(row, scene);
    },
    told: () => [...done],
  };
}
