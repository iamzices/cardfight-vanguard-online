/**
 * Most cards work only with a particular vanguard. This puts each of them through everyday situations: under a vanguard
 * that means nothing to it nothing may happen, and under one it asks for its abilities should show up.
 */
import { describe, expect, test } from 'vitest';
import { CARDS } from '#cards';
import { comesFirst } from '#cards/audit.ts';
import { type CardDef, NATIONS, type RearCircle, racesOf } from '#engine';
import { printedAbilities, withoutQuoted } from '#engine/text.ts';
import {
  extraCards,
  G1,
  G2,
  G3,
  type Scenario,
  type Setup,
  type SideSetup,
  scenario,
} from '../support/scenario.ts';

const VANGUARDS = CARDS.filter(
  (c) =>
    c.kind === 'unit' && c.grade === 3 && !/cannot be (?:called, and cannot be )?ridden/.test(c.text.join()),
);
const isAuto = (text: string): boolean => /^\[(?:AUTO|ACT)\]/.test(text);
const isCont = (text: string): boolean => text.startsWith('[CONT]');

/** A sentence that only offers another way to pay. */
const PAYMENT = /If [^.]*, this (?:ability's )?cost can be paid with [^.]*\. /g;
/** The names a paragraph accepts in "if you have a vanguard with … in its card name", before it does anything. */
const namesAskedFor = (paragraph: string): string[] => {
  const text = paragraph.replace(PAYMENT, '');
  return [
    ...text.matchAll(
      /(?:you have an? |boosts an? |your |the )[^.,"]*?vanguard (?:is|with)[^.,"]*"([^"]+)"/gi,
    ),
  ]
    .filter((m) => comesFirst(text, m.index))
    .map((m) => m[1]!);
};
/** The races that it has to have as well: "a <P4> vanguard with …". */
const racesAskedFor = (text: string): string[] =>
  [...text.matchAll(/<([^>]+)> vanguard with/g)].map((m) => m[1]!);
/** Abilities that ask for a vanguard by name, counted from 1 and without notes, as the match counts them. */
const demanding = (card: CardDef): number[] =>
  printedAbilities(card).flatMap((t, i) =>
    (isAuto(t) || isCont(t)) && namesAskedFor(t).length ? [i + 1] : [],
  );

/** "This card can only be ridden from a grade 3 card with "X" in its card name." */
const namesOfBase = (V: CardDef): string[] =>
  [...(V.text[0] ?? '').matchAll(/can only be ridden from [^"]*"+([^"]+)"/g)].map((m) => m[1]!);

/**
 * A grade 3 card with one of these names and with these races: the one of exactly that name if there is one, or else one
 * that is ridden from a grade 2.
 */
const vanguardFor = (names: string[], races: string[] = []): CardDef | undefined =>
  VANGUARDS.find((c) => names.includes(c.name)) ??
  VANGUARDS.find(
    (c) =>
      !namesOfBase(c).length &&
      names.some((n) => c.name.includes(n)) &&
      races.every((race) => racesOf(c).includes(race)),
  );

// ── Situations ───────────────────────────────────────────────────────────────────────────────────

/** Something for every cost and every choice, with cards of the same ride line in every zone. */
function rich({ lines, text }: CardDef) {
  const kin = CARDS.filter((c) => c.lines.some((line) => lines.includes(line)));
  const units = [2, 1, 3].flatMap((grade) => kin.find((c) => c.kind === 'unit' && c.grade === grade) ?? []);
  const orders = kin.filter((c) => c.kind === 'order').slice(0, 2);
  const some = [...units, ...orders].map((c) => c.id);
  return {
    damage: 3,
    spent: 1,
    energy: 10,
    soul: [...some, G1, G1, G1],
    drop: [...some, G1, G2],
    bind: some,
    order: orders.filter((c) => c.order === 'set').flatMap((c) => [c.id, c.id]),
    markers: { FL: ['Dragontree', 'Infinity Eyes#0'], BL: ['Dragontree', 'Infinity Eyes#0'] },
    // Only for cards that care about them: others are worth more while there are none.
    ...(/Generation Break/.test(text.join()) && { strode: ['D-SS03/018', 'D-SS03/018', 'D-SS03/018'] }),
  } satisfies SideSetup;
}

interface Report {
  /** Abilities that were used. */
  used: Set<number>;
  /** Power, shield and permissions of every unit, before and after. */
  values: string[];
}

function observe(report: Report, card: CardDef, setup: Setup, play: (t: Scenario) => void): void {
  const { id } = card;
  const opp: SideSetup = { FL: G2, BR: G1, hand: 0, markers: { FR: ['Infinity Eyes#0'] } };
  const t = scenario({ opp, ...setup, me: { ...rich(card), ...setup.me } });
  const g = t.match.game;
  g.watch((beat) => {
    if (beat.t === 'ability' && beat.def === id && beat.text !== null) report.used.add(beat.text);
  });
  const look = (): void => {
    const flags = ['boost', 'intercept', 'interceptsFromBack', 'attacksFromBack'] as const;
    const units = [...g.unitsOf(0), ...g.s.players[0].gc];
    const stats = units.map((u) => [
      g.power(u),
      g.shield(u),
      g.critical(u),
      ...flags.map((f) => g.has(u, f)),
    ]);
    report.values.push(JSON.stringify(stats));
  };
  look();
  play(t);
  look();
}

/** Uses the card's [ACT] abilities, attacks with a column and the vanguard, and ends the turn. */
function takeTurn(t: Scenario, id: string, battle: number): void {
  const g = t.match.game;
  for (let i = 0; i < 4; i++) {
    const act = t.expect('main').act.find((a) => g.card(a.uid).def === id);
    if (!act) break;
    t.answer({ kind: 'main', do: 'act', uid: act.uid, key: act.key }).until('main');
  }
  t.battle()
    .until('battle')
    .afterAttacks(battle - 1);
  for (const from of ['FL', 'V'] as const) {
    const uid = g.s.players[0].circles[from];
    const option = t.expect('battle').attackers.find((a) => a.uid === uid);
    if (option) t.attack(from, 'V', option.booster !== null).until('battle', 'ride');
    if (t.asking.kind !== 'battle') return;
  }
  t.endTurn().until('ride');
}

/** What a card does over a couple of turns under some vanguard. */
function study(card: CardDef, V: CardDef | undefined): Report {
  const { id } = card;
  const report: Report = { used: new Set(), values: [] };
  const vanguard = V?.id ?? G3;
  const company: Partial<Record<RearCircle, string>> = { FL: G2, FR: G2, BL: G1, BC: G1, BR: G1 };
  for (const [at, battle] of [
    ['FL', 1],
    ['BL', 2],
    ['FL', 5],
  ] as const) {
    const { [at]: _, ...others } = company;
    observe(report, card, { me: { V: vanguard, ...others, hand: [id, G1, G1, G2] } }, (t) => {
      if (t.ids(t.expect('main').call).includes(id)) t.call(id, at).until('main');
      takeTurn(t, id, battle);
    });
  }
  const drop = [id, id, ...rich(card).drop];
  observe(report, card, { me: { V: vanguard, FL: G2, hand: 4, drop } }, (t) => takeTurn(t, id, 2));
  // Discarded to ride that vanguard, and waiting for it in the drop. From another grade 3 it is ridden from hand.
  const other = V && vanguardFor(namesOfBase(V));
  const before: SideSetup = other
    ? { V: other.id, hand: [vanguard, id] }
    : { V: G2, ride: [vanguard], hand: [id] };
  observe(report, card, { phase: 'ride', me: { ...before, drop: [id] } }, (t) =>
    t.ride(vanguard).until('main'),
  );
  // Guarding, and on a circle while the opponent attacks.
  for (const at of ['FL', 'BL', 'BC'] as const) {
    const defence: Setup = { active: 'opp', me: { V: vanguard, [at]: id, hand: [id, G1] }, opp: { FL: G3 } };
    observe(report, card, defence, (t) => {
      t.battle().attack('FL', 'V').until('guard', 'ride');
      if (t.asking.kind !== 'guard') return;
      if (t.ids(t.expect('guard').hand).includes(id)) t.guard(id).until('guard', 'ride');
    });
  }
  return report;
}
/** The same card without its text. */
function plainTwin(card: CardDef): CardDef {
  const def = { ...card, id: `PLAIN/${card.id}`, text: [] };
  extraCards.set(def.id, { def, script: { abilities: [], grants: {} } });
  return def;
}

/**
 * Whether a later sentence has a condition of its own, or a cost for the end of the battle, and so does not ask for the
 * vanguard any more (11.2.2), unless it only puts another number in the place of the first (11.2.4).
 */
const goesOn = (text: string): boolean =>
  /[.\n] ?(?:if|At [^.]*, (?:if|\[COST\]))(?![^.]*\binstead of \+)/i.test(withoutQuoted(text));

describe.each(NATIONS)('%s', (nation) => {
  const cards = CARDS.filter(
    (c) =>
      c.nation === nation &&
      c.kind === 'unit' &&
      demanding(c).length > 0 &&
      !demanding(c).some((n) => goesOn(printedAbilities(c)[n - 1]!)),
  );
  test.each(cards.map((c): [string, CardDef] => [`${c.name} (${c.id})`, c]))(
    '%s does nothing without the vanguard it asks for',
    (_, card) => {
      const silent = demanding(card);
      const alone = study(card, undefined);
      expect(silent.filter((n) => alone.used.has(n))).toEqual([]);
      // If that silences all of its text, it has to behave like a card without any.
      if (silent.length === card.text.length)
        expect(alone.values).toEqual(study(plainTwin(card), undefined).values);
    },
  );

  // Every fourth card is enough to see that these situations wake abilities up at all. Some need more than a vanguard.
  test('with it, most abilities show up in these situations', () => {
    let [asked, seen] = [0, 0];
    for (const card of cards.filter((_, i) => i % 4 === 0)) {
      const vanguard = vanguardFor(card.text.flatMap(namesAskedFor), card.text.flatMap(racesAskedFor));
      if (!vanguard) continue;
      const { used } = study(card, vanguard);
      const active = demanding(card).filter((n) => isAuto(printedAbilities(card)[n - 1]!));
      asked += active.length;
      seen += active.filter((n) => used.has(n)).length;
    }
    expect(seen / asked).toBeGreaterThan(1 / 3);
  });
});

test('orders that ask for a vanguard cannot be played without it', () => {
  const asksToBePlayed = (card: CardDef): boolean =>
    card.kind === 'order' &&
    card.order !== 'blitz' &&
    /^(?:If|Play this[^!]* if) you have a vanguard/.test(card.text.find((t) => !t.startsWith('(')) ?? '');
  const playable = (card: CardDef, V: string): boolean =>
    scenario({ me: { ...rich(card), V, hand: [card.id] } }).expect('main').order.length > 0;
  /** The vanguards with the first name that an order asks for. */
  const wanted = (card: CardDef): CardDef[] => {
    const [, name] = card.text.join('\n').match(/"([^"]+)"/)!;
    return VANGUARDS.filter((V) => V.name.includes(name!));
  };
  const orders = CARDS.filter(asksToBePlayed);
  const names = (list: CardDef[]): string[] => list.map((card) => card.name);
  expect(names(orders.filter((card) => playable(card, G3)))).toEqual([]);
  const useless = orders.filter(
    (card) => wanted(card).length > 0 && !wanted(card).some((V) => playable(card, V.id)),
  );
  // They need rear-guards as well.
  expect(names(useless)).toEqual(['Clad in Prayer', 'Resolute Pair of Eyes']);
});
