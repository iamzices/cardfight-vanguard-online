/**
 * A first impression of a card, read from its printed text the way a new player skims it. It cannot tell
 * subtle effects apart, but it knows a good ability from a poor one for every card in the pool, which is
 * all the habits need; `search.ts` finds out what really happens.
 */
import { type CardDef, CIRCLE_NAMES, type Price, REAR_CIRCLES, type RearCircle } from '#engine';
import { isAbility, playEffects, skillsIn } from '#engine/text.ts';

/** When an ability does its work. */
export type Timing =
  | 'arrival'
  | 'ride'
  | 'attack'
  | 'boost'
  | 'guard'
  /** From hand, and from the field: when the card is discarded, retired or put into the soul. */
  | 'discarded'
  | 'retired'
  | 'act'
  | 'lasting'
  | 'order'
  | 'other';

/** One ability, or what an order does when it is played. */
export interface Impression {
  timing: Timing;
  /** Where the card is when it works. `rear` also covers what happens when it becomes a rear-guard. */
  place: 'vanguard' | 'rear' | 'elsewhere';
  /** The rear-guard circles on which it works, if not every one will do. */
  circles: RearCircle[] | null;
  /** What it does, as far as that is one of the usual things, and what all of it is worth in log-odds. */
  effects: Effects;
  gain: number;
  /** The largest [Power] and [Shield] bonus it mentions. */
  power: number;
  shield: number;
  /** Cards it takes from the deck for good. */
  digs: number;
  /** Parts of card names, in lower case, of what it searches for. */
  seeks: string[];
  /** It stands up the unit itself, rear-guards (in the same column, for some), or something else. */
  stands: 'self' | 'column' | 'rear' | 'other' | null;
  /** It lets a unit attack from the back row. */
  backAttack: boolean;
  /** It gives a unit an ability, which does its part when the time comes. */
  later: boolean;
  /** Its unit is retired for it at the end of the turn. */
  leaves: boolean;
  /** The first of its costs, and how many of them there are: some go on with another one in the middle. */
  price: Price;
  costs: number;
  /** Parts of card names, in lower case, of which the vanguard needs one. Empty when any vanguard will do. */
  vanguard: string[];
  /** Parts of card names, in lower case, of which it wants one unit each on the field. */
  team: string[];
  /** Whose vanguard has to be grade 3 first. */
  late: 'mine' | 'theirs' | null;
}

/** Who attacks first: the rear-guards, the vanguard, or one rear-guard and then the vanguard. */
export type AttackOrder = 'rears' | 'vanguard' | 'between';

interface Reading {
  /** Printed abilities, numbered as everywhere else: reminder text and notes do not count. */
  abilities: Impression[];
  /** What the card does when it is played as an order. */
  played: Impression[];
  /** The [Skills] of a persona, by name. */
  skills: Map<string, Impression>;
  /** What it may be stacked on instead of being called (overDress). */
  material: { names: string[]; races: string[] } | null;
  /** Riding it from a vanguard with one of these in its name activates persona ride. */
  personaFrom: string[];
  /** Made to be ridden by an ability: after a normal ride it does less, and it gives way at the end of the turn. */
  riddenByAbility: boolean;
  /** Rear-guards that its abilities give up when it is the vanguard: how many, or which by parts of their names. */
  fuel: { count: number; names: string[] };
  /** How many units its abilities would like to see on the field, and whether they should all differ. */
  crowd: number;
  variety: boolean;
  /** It makes something of every card in memory, and not only of those with different names. */
  hoards: boolean;
  /** As the vanguard it lets its player play several orders in a turn. */
  manyOrders: boolean;
  /** Has a Divine Skill, which can be used once in a fight. */
  divine: boolean;
  /** An ability only works when it attacks without a booster. */
  alone: boolean;
  /** As a vanguard, which attacks should come first for its abilities to work well. */
  first: AttackOrder | null;
  /** Parts of the names of units that attack from the back row center while it is the vanguard. */
  centers: string[];
}

const NUMBER: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  ten: 10,
};
const amount = (word: string | undefined): number => NUMBER[word ?? ''] ?? (Number(word) || 1);
const quoted = (text: string): string[] => [...text.matchAll(/"([^"[\]]+)"/g)].map((m) => m[1]!);

export type Effect = keyof typeof GAIN;
export type Effects = Partial<Record<Effect, number>>;

/** Worth of single effects, in log-odds: first guesses, of which `tuning.ts` says how much they count. */
const GAIN = {
  draw: 0.3,
  take: 0.28,
  call: 0.3,
  retire: 0.28,
  stand: 0.4,
  attack: 0.5,
  ride: 0.5,
  drive: 0.4,
  critical: 0.35,
  power: 0.07,
  shield: 0.03,
  counter: 0.09,
  soul: 0.015,
  energy: 0.04,
  gauge: 0.05,
  persona: 0.6,
  lock: 0.3,
  safe: 0.4,
  damage: 0.5,
  boost: 0.08,
  backAttack: 0.4,
  marker: 0.15,
  memory: 0.2,
};

const once = (): number => 1;
/** Power and shield count in steps of 5,000. */
const STEP = 5000;
/** What a grade 3 usually has, against which an original power that "becomes" another one is measured. */
const USUAL_POWER = 13_000;

/** How each effect is worded, and how much of it there is. */
const WORDING: [Effect, RegExp, (m: RegExpMatchArray) => number][] = [
  ['draw', /\bdraw (a|one|two|three|\d) cards?/g, (m) => amount(m[1])],
  ['take', /(?:put|return)[^.,]{0,40}\b(?:in)?to (?:your )?hand/g, once],
  ['call', /\bcall (?:it|them|this card|that card|up to (\w+)|(\w+) )/g, (m) => Math.min(3, amount(m[1]))],
  ['call', /\[explosive growth\] that unit/g, once],
  ['retire', /opponent[^.]*?\bretire\b/g, (m) => (/\ball\b|two/.test(m[0]) ? 2 : 1)],
  [
    'retire',
    /(?:bind|imprison)[^.]*opponent|opponent[^.]*(?:bind|imprison|bottom of (?:the|their) deck)/g,
    once,
  ],
  [
    'retire',
    /(?:one|two|three|a|any number) of your opponent's[^.]*rear-guards?[^.]*?, (?:and )?(?:put|move|return) (?:it|them)/g,
    once,
  ],
  ['retire', /battles (?:all of|that chosen unit)/g, once],
  ['retire', /\bretire all of them\b/g, () => 2],
  ['stand', /\[stand\] (?!phase|two|four)(?:it|this|that|them|all|up|a|your|one)/g, once],
  // At once, and not when its turn comes in the battle phase.
  ['attack', /\bit attacks your opponent's/g, once],
  ['ride', /\bride (?:it|that|this card)/g, once],
  // A bonus for a whole row is worth more than one for a single unit.
  ['power', /(all of your [^.]*?)?\[power\] ?\+ ?(\d+)/g, (m) => ((m[1] ? 2.5 : 1) * Number(m[2])) / STEP],
  ['power', /original \[power\] becomes (\d+)/g, (m) => Math.abs(Number(m[1]) - USUAL_POWER) / STEP],
  ['critical', /\[critical\] ?\+ ?(\d)/g, (m) => Number(m[1])],
  ['drive', /drive ?\+ ?\d|"(?:twin|triple) drive"/g, once],
  ['shield', /\[shield\] ?\+ ?(\d+)/g, (m) => Number(m[1]) / STEP],
  ['counter', /\[counter-charge (\d+)\]/g, (m) => Number(m[1])],
  ['soul', /\[soul-charge (\d+)\]/g, (m) => Number(m[1])],
  ['energy', /\[energy-charge (\d+)\]/g, (m) => Number(m[1])],
  ['energy', /\[energy-charge\] the same number as your vanguard's grade/g, () => 3],
  ['gauge', /(?:put|and) (?:the top (\w+) )?cards?[^.,]* into (?:your )?gauge/g, (m) => amount(m[1])],
  ['gauge', /cost is reduced by one gauge/g, once],
  // This one saves a gauge again and again.
  ['gauge', /gauge paid for that cost is reduced/g, () => 2],
  ['persona', /activate persona ride/g, once],
  ['lock', /opponent[^.]*?(?:cannot|must)[^.]*?(?:\(gc\)|intercept|guard)/g, once],
  ['safe', /cannot be hit/g, once],
  ['damage', /deal (?:one|two|a) damage/g, once],
  ['boost', /gets? "(?:boost|intercept)"/g, once],
  ['backAttack', /can attack[^.]*from (?:the )?back row/g, once],
  ['marker', /put an? [^.]*(?:marker|persona gauge)/g, once],
  ['memory', /\bput [^.,]*\binto (?:your )?memory/g, once],
];

/** What the words of an effect promise, by kind. */
function effectsIn(text: string): Effects {
  const found: Effects = {};
  for (const [effect, pattern, size] of WORDING)
    for (const m of text.matchAll(pattern)) found[effect] = (found[effect] ?? 0) + size(m);
  return found;
}

export const gainOf = (effects: Effects): number =>
  Object.entries(effects).reduce((sum, [effect, n]) => sum + n * GAIN[effect as Effect], 0);

/** "Retire two rear-guards", "put another rear-guard into soul". */
const GIVEN_UP =
  /(?:retire|put) (another|a|one|two|three|four) (?:of your )?(?:other )?(?:\[stand\] )?rear-guards?\b/g;

/** Reads a printed cost. What an ability costs right now is said in the question. */
function priceOf(text: string): Price {
  const cost = text.toLowerCase();
  const sum = (pattern: RegExp): number => [...cost.matchAll(pattern)].reduce((n, m) => n + amount(m[1]), 0);
  return {
    counter: sum(/counter[- ]blast \(?(\d+)/g),
    fromSoul: sum(/soul[- ]blast \(?(\d+)/g),
    energy: sum(/energy[- ]blast \(?(\d+)/g),
    gauge: sum(/pay (\w+) gauges?/g),
    fromHand:
      sum(/discard (a|one|two|three|\d) card/g) +
      sum(/put (a|one|two) (?:[a-z]+ )?cards? from (?:your )?hand/g),
    rears: sum(GIVEN_UP),
    itself: Number(/(?:retire|bind|remove|put|return) this (?:unit|card)/.test(cost)),
    rested: Number(/rest\]? this/.test(cost)),
  };
}

function timingOf(text: string, order: boolean): Timing {
  if (order) return 'order';
  if (/^[^:]*\[act\]/.test(text)) return 'act';
  if (/^[^:]*\[cont\]/.test(text)) return 'lasting';
  if (/placed by riding|placed on \(vc\)/.test(text)) return 'ride';
  if (/when this unit is placed on|when this card is (?:put on \(rc\)|armed)|when you call this/.test(text))
    return 'arrival';
  if (/put on \(gc\)|intercepts/.test(text)) return 'guard';
  if (/when this card is (?:discarded|put (?:from \(rc\) or hand )?into (?:your )?soul)/.test(text))
    return 'discarded';
  if (/when this unit is (?:retired(?! from \(gc\))|put (?:from \(rc\) )?into (?:your )?soul)/.test(text))
    return 'retired';
  if (/this unit boost/.test(text)) return 'boost';
  if (/when this unit(?:'s)? attacks?|battle (?:that )?this unit attacked/.test(text)) return 'attack';
  return 'other';
}

/** "[AUTO]Front Row Left (RC):", "when this unit is placed on a back row (RC)". */
const PLACE = /^(?:[^:]*?|.*?this unit is placed on (?:a |the |your )?)((?:front|back) row(?: \w+)?) \(rc\)/;

function circlesIn(text: string): RearCircle[] | null {
  const place = PLACE.exec(text)?.[1];
  return place ? REAR_CIRCLES.filter((circle) => CIRCLE_NAMES[circle].startsWith(place)) : null;
}

/** Whom an ability stands up. "[Stand] all of the chosen units." goes on from the sentence that chooses them. */
function standsUp(effect: string): Impression['stands'] {
  if (!effect.includes('[stand]')) return null;
  if (/\[stand\] this unit/.test(effect)) return 'self';
  const [sentence] =
    effect.match(
      /(?:[^.]*\. (?=\[stand\] all of the chosen))?[^.]*\[stand\] (?:it|them|that|up to|one|all|a)\b[^.]*/,
    ) ?? [];
  if (!sentence) return null;
  if (!/rear-guards?\b(?!.*(?:vanguards?|bases?)\b[^.]*\[stand\])/.test(sentence)) return 'other';
  return /same column as this unit/.test(sentence) ? 'column' : 'rear';
}

/** Drawing, charging the soul, and taking cards from the top of the deck all shorten it. */
const digsIn = (text: string): number =>
  [
    ...text.matchAll(
      /\bdraw (\w+) cards?|\[soul-charge (\d+)\]|(?:discard|put|bind) (?:(\w+) cards? from the top|the top (?:(\w+) )?cards?) of (?:your|the) deck/g,
    ),
  ].reduce((n, m) => n + amount(m[1] ?? m[2] ?? m[3] ?? m[4]), 0);

const largest = (text: string, pattern: RegExp): number =>
  [...text.matchAll(pattern)].reduce((n, m) => Math.max(n, Number(m[1])), 0);

/** "Search your deck or hand for up to one grade 3 card with "Kazuma Kiryu" in its card name". */
const SEARCH = /\bsearch your [^."]*? for ((?:"[^"]*"|[^.,"])*)/;

/** "One rear-guard each with "Tae Hanazono", "Rimi Ushigome" in their card names". */
const TEAM = /one (?:(?:rear-guard|unit) each|each of your units) with ([^.]*?) in their card names/;

function readAbility(text: string, order: boolean): Impression {
  const [before = '', ...paid] = text.split(/\[cost\]/);
  const effect = paid.length ? paid.map((p) => p.slice(p.indexOf(',') + 1)).join(' ') : before;
  const effects = effectsIn(paid.length ? `${before.split(',').slice(1).join(',')} ${effect}` : effect);
  const names = [...before.matchAll(/you have a[^,]*?vanguard with ([^,]*?) in its card name/g)];
  return {
    timing: timingOf(before, order),
    place: /^[^:]*\(vc\)/.test(before)
      ? 'vanguard'
      : /^[^:]*\((?:drop|soul|hand|order zone|bind zone)\)|^[^:]*order zone/.test(before)
        ? 'elsewhere'
        : 'rear',
    circles: circlesIn(before),
    effects,
    gain: gainOf(effects),
    power: largest(effect, /\[power\] ?\+ ?(\d+)/g),
    shield: largest(effect, /\[shield\] ?\+ ?(\d+)/g),
    digs: digsIn(effect),
    seeks: quoted(effect.match(SEARCH)?.[1] ?? ''),
    stands: standsUp(effect),
    backAttack: /can attack[^.]*from the back row/.test(effect),
    later: /"[^"]*\[(?:auto|act)\]/.test(effect),
    leaves: /at the end of that turn, retire this unit/.test(effect),
    price: priceOf(paid[0]?.split(/, (?!discard|soul|counter|energy|retire|bind)/)[0] ?? ''),
    costs: paid.length,
    vanguard: names.flatMap((m) => quoted(m[1]!)),
    team: quoted(TEAM.exec(text)?.[1] ?? ''),
    late: /opponent's vanguard is grade 3/.test(before)
      ? 'theirs'
      : /have a grade 3 or greater vanguard/.test(before)
        ? 'mine'
        : null,
  };
}

/** "Put a "Blaster Blade" from your (RC) into your soul", "put a rear-guard with "Bason" in its card name into soul". */
const GIVEN_UP_BY_NAME =
  /put a "([^"]+)" from your \(rc\)|(?:retire|put) [^."\]]*rear-guards? with "([^"]+)"/g;

function fuelOf(texts: string[]): Reading['fuel'] {
  const text = texts.join('\n');
  const unnamed = text.replace(GIVEN_UP_BY_NAME, '');
  return {
    count: [...unnamed.matchAll(GIVEN_UP)].reduce((n, m) => Math.max(n, amount(m[1])), 0),
    names: [...text.matchAll(GIVEN_UP_BY_NAME)].map((m) => (m[1] ?? m[2])!),
  };
}

/** Who should attack first, judging by what a vanguard does around its own attack. */
function firstToAttack(texts: string[]): AttackOrder | null {
  const attacking = texts.filter((t) => /^[^:]*:[^.]*(?:attack|drive check)/.test(t)).join('\n');
  // It needs standing rear-guards afterwards, as payment or to send them into battle.
  if (
    /back row \[stand\] units|\[stand\] rear-guards? (?:in)?to|attack[^.]*from the back row/.test(attacking)
  )
    return 'vanguard';
  // It counts what has happened before, gives rear-guards that have attacked another go, or gives them up.
  const { count, names } = fuelOf([attacking]);
  if (count || names.length) return 'rears';
  if (/\w+ or more attacks|(?:third|fourth|fifth) battle/.test(attacking)) return 'rears';
  if (/\[stand\][^.]*rear-guard|rear-guards?\b[^.]*\[stand\]|swap|retire all/.test(attacking)) return 'rears';
  if (/rear-guards?\b[^.]*\. \[stand\] all of the chosen/.test(attacking)) return 'rears';
  if (/rear-guard attacked[^.]*, lock/.test(attacking)) return 'rears';
  return /\bcall\b[^.]*\(rc\)/.test(attacking) ? 'rears' : null;
}

function read(def: CardDef): Reading {
  const texts = def.text.map((t) => t.toLowerCase());
  const whole = texts.join('\n');
  const dress = texts.find((t) => /^\[x?overdress\]/.test(t))?.split('(you may')[0];
  const leading = texts.filter((t) => /^[^:]*\(vc\)/.test(t));
  const crowd = [...whole.matchAll(/(four|five|six) or more[^.,]*?(?:units|rear-guards)/g)];
  return {
    abilities: def.text.filter(isAbility).map((t) => readAbility(t.toLowerCase(), false)),
    played: def.kind === 'order' ? playEffects(def).map((t) => readAbility(t.toLowerCase(), true)) : [],
    skills: new Map(skillsIn(def).map(([name, words]) => [name, readAbility(words.toLowerCase(), false)])),
    material: dress
      ? { names: quoted(dress), races: [...dress.matchAll(/<([^>]+)>/g)].map((m) => m[1]!) }
      : null,
    personaFrom: texts
      .filter((t) => /placed by riding from/.test(t) && /activate persona ride/.test(t))
      .flatMap((t) => quoted(t.split(/placed by riding from/)[1]!.split(',')[0]!)),
    riddenByAbility: /when this unit is placed on \(vc\) by the [^,]*ability/.test(whole),
    fuel: fuelOf(leading),
    crowd: crowd.reduce((n, m) => Math.max(n, amount(m[1])), 0),
    variety: /units with[^.]*different card names/.test(whole),
    hoards: /for every [^.]* in your memory/.test(whole),
    manyOrders: leading.some((t) => /you can play (?:a total of )?(?:two|three) orders/.test(t)),
    divine: /\[divine skill\] - /.test(whole),
    alone: /attacks?\b[^.,]*while not boosted/.test(whole),
    first: firstToAttack(leading),
    centers: leading.flatMap((t) =>
      [...t.matchAll(/with "([^"]+)" in [^.]* can attack from the back row center/g)].map((m) => m[1]!),
    ),
  };
}

const readings = new WeakMap<CardDef, Reading>();

export function readingOf(def: CardDef): Reading {
  let found = readings.get(def);
  if (!found) {
    found = read(def);
    readings.set(def, found);
  }
  return found;
}

/** The [Critical] that a unit gives itself when it attacks. One that has none of its own attacks for nothing else. */
export const criticalOnAttack = (def: CardDef): number =>
  Math.max(
    0,
    ...readingOf(def).abilities.map((a) => (a.timing === 'attack' ? (a.effects.critical ?? 0) : 0)),
  );

/** Everything an order does. Some print that in one paragraph with what always holds for the card. */
export function orderEffects(def: CardDef): Impression[] {
  const { played, abilities } = readingOf(def);
  return [...played, ...abilities];
}
