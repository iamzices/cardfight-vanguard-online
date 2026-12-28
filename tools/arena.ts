/**
 * Lets the computer play against itself and reports who wins.
 *
 *   node tools/arena.ts normal simple                          about a minute of matches
 *   node tools/arena.ts hard normal --seconds 300 --decks overlord,varga
 *   node tools/arena.ts normal normal@/tmp/old/src/ai/index.ts the same level of another copy of the code
 *   node tools/arena.ts '{"time":100,"worlds":20,"answers":10,"doubt":0.01}' normal
 *                                                             looking ahead within other limits
 *   node tools/arena.ts normal habit                          against the habits alone
 *   node tools/arena.ts hard normal --seed "k3-12"             one deal again
 *   node tools/arena.ts normal normal                          a level against itself: a league of the decks
 *
 * Every deal is played twice with the seats swapped, so neither the cards nor the first turn favour
 * anyone. Decks are the ready-made ones, or random ones with `--random`.
 */
import { availableParallelism } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { cardDb } from '#cards';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';
import { type Answer, type DeckList, Match, NATIONS, type Side } from '#engine';
import { nextInt, type RngState, seedRng } from '#engine/rng.ts';
import { randomDeck } from '../tests/support/randomDeck.ts';

type Player = (match: Match, side: Side) => Answer;

interface Options {
  contestants: [string, string];
  seconds: number;
  jobs: number;
  salt: string;
  decks: string[];
  random: boolean;
  /** The seed of a single deal to play. */
  only: string | null;
}

/** Decision times of one contestant: how many fell into each bucket, and the slowest. */
interface Times {
  count: number;
  total: number;
  slowest: number;
  buckets: number[];
}
const BUCKETS = [1, 2, 5, 10, 20, 30, 50, 100, 200, 300, 500, 700, 900, 2000, Number.POSITIVE_INFINITY];
const noTimes = (): Times => ({ count: 0, total: 0, slowest: 0, buckets: BUCKETS.map(() => 0) });

interface MatchResult {
  seed: string;
  /** Which contestant won, and with which deck each played. */
  winner: 0 | 1 | null;
  decks: [string, string];
  first: 0 | 1;
  turns: number;
  reason: string | null;
  times: [Times, Times];
  error: string | null;
}
/** The matches played with one deal: two with the seats swapped, or one in a league. */
type DealResult = MatchResult[];

/** Swapping seats means nothing to a player who plays against itself. */
const isLeague = ({ contestants: [a, b] }: Options): boolean => a === b;

const DECISION_LIMIT = 3000;

async function load(contestant: string): Promise<Player> {
  const [level = 'normal', path] = contestant.split(/@(?=[^"]*$)/);
  if (level === 'simple' && !path) {
    const { simpleAnswer } = await import('#ai/simple.ts');
    return simpleAnswer;
  }
  const module = path ? await import(pathToFileURL(path).href) : await import('#ai');
  if (level === 'habit' || level.startsWith('{')) {
    const style = level === 'habit' ? level : JSON.parse(level);
    return (match, side) => module.think(match, side, style);
  }
  return (match, side) => module.decide(match, side, level);
}

function pickDecks(o: Options, rng: RngState): [DeckList, DeckList] {
  const ready = STARTER_DECKS.filter((d) => !o.decks.length || o.decks.includes(d.id));
  const pick = (): DeckList =>
    o.random ? randomDeck(NATIONS[nextInt(rng, NATIONS.length)]!, rng) : ready[nextInt(rng, ready.length)]!;
  return [pick(), pick()];
}

function playMatch(
  players: [Player, Player],
  seat: Side,
  decks: [DeckList, DeckList],
  seed: string,
  deadline: number,
): MatchResult | null {
  // Contestant 0 sits at `seat`.
  const contestant = (side: Side): 0 | 1 => (side === seat ? 0 : 1);
  const times: [Times, Times] = [noTimes(), noTimes()];
  const match = Match.create({ seed, decks }, cardDb);
  let error: string | null = null;
  try {
    for (let i = 0; match.winner === null; i++) {
      if (performance.now() > deadline) return null;
      if (i > DECISION_LIMIT) throw new Error(`no winner after ${DECISION_LIMIT} decisions`);
      const d = match.decisions[0]!;
      const who = contestant(d.side);
      const start = performance.now();
      const answer = players[who](match, d.side);
      const ms = performance.now() - start;
      const t = times[who];
      t.count++;
      t.total += ms;
      t.slowest = Math.max(t.slowest, ms);
      t.buckets[BUCKETS.findIndex((b) => ms <= b)]!++;
      const problem = match.whyIllegal(d.side, answer);
      if (problem)
        throw new Error(
          `illegal ${JSON.stringify(answer)} for ${JSON.stringify(d).slice(0, 400)}: ${problem}`,
        );
      match.answer(d.side, answer);
    }
  } catch (e) {
    error = (e as Error).stack?.split('\n').slice(0, 8).join('\n') ?? String(e);
  }
  const { s } = match.game;
  return {
    seed,
    winner: s.winner === null ? null : contestant(s.winner),
    decks: [decks[seat]!.name, decks[seat === 0 ? 1 : 0]!.name],
    first: contestant(s.first),
    turns: s.turn,
    reason: s.reason,
    times,
    error,
  };
}

function playDeal(o: Options, players: [Player, Player], seed: string, deadline: number): DealResult | null {
  // Its own luck, or else the draw of the decks would also decide who goes first.
  const decks = pickDecks(o, seedRng(`${seed}/decks`));
  const seats: Side[] = isLeague(o) ? [0] : [0, 1];
  const results: DealResult = [];
  for (const seat of seats) {
    const result = playMatch(players, seat, decks, seed, deadline);
    if (!result) return null;
    results.push(result);
  }
  return results;
}

// ── Workers ────────────────────────────────────────────────────────────────────────────────────────

async function work(o: Options, job: number): Promise<void> {
  // The computer carries on after a mistake; here it should be noticed.
  console.error = (...details) => {
    throw new Error(details.map((x) => (x instanceof Error ? x.stack : JSON.stringify(x))).join(' '));
  };
  const players = (await Promise.all(o.contestants.map(load))) as [Player, Player];
  const deadline = performance.now() + o.seconds * 1000;
  for (let i = job; performance.now() < deadline; i += o.jobs) {
    const deal = playDeal(o, players, `${o.salt}-${i}`, deadline);
    if (deal) parentPort!.postMessage(deal);
  }
}

// ── Report ─────────────────────────────────────────────────────────────────────────────────────────

const percent = (x: number): string => `${(100 * x).toFixed(1)}%`;

/** Mean score and the half-width of its 95% confidence interval, treating each deal as one sample. */
function interval(scores: number[]): { mean: number; error: number } {
  const n = scores.length;
  const mean = scores.reduce((a, b) => a + b, 0) / n;
  const variance = scores.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1);
  return { mean, error: 1.96 * Math.sqrt(variance / n) };
}

function quantile(t: Times, q: number): string {
  let seen = 0;
  for (let i = 0; i < BUCKETS.length; i++) {
    seen += t.buckets[i]!;
    if (seen >= q * t.count) return Number.isFinite(BUCKETS[i]!) ? `<${BUCKETS[i]} ms` : 'over 2 s';
  }
  return '';
}

/** Wins of each deck, best first, whoever played it, and how much it matters to go first. */
function reportLeague(matches: MatchResult[]): void {
  const table = new Map<string, { won: number; first: boolean }[]>();
  for (const m of matches)
    for (const who of [0, 1] as const) {
      const results = table.get(m.decks[who]) ?? [];
      results.push({ won: m.winner === who ? 1 : 0, first: m.first === who });
      table.set(m.decks[who], results);
    }
  const rate = (results: { won: number }[]): string => {
    if (!results.length) return ''.padEnd(16);
    const { mean, error } = interval(results.map((x) => x.won));
    return `${percent(mean).padStart(6)} ± ${percent(error).padEnd(5)}`;
  };
  const mean = (results: { won: number }[]): number => interval(results.map((x) => x.won)).mean;
  console.log(`\n${matches.length} matches between ${table.size} decks`);
  console.log(`  ${''.padEnd(36)} ${'wins'.padEnd(23)} ${'going first'.padEnd(16)} going second`);
  for (const [name, all] of [...table].sort(([, a], [, b]) => mean(b) - mean(a)))
    console.log(
      `  ${name.padEnd(36)} ${rate(all)} of ${String(all.length).padEnd(5)} ` +
        `${rate(all.filter((x) => x.first))} ${rate(all.filter((x) => !x.first))}`,
    );
}

/** Who won how often, overall and with each deck. */
function reportDuel([a, b]: [string, string], deals: DealResult[]): void {
  const { mean, error } = interval(deals.map((d) => d.filter((m) => m.winner === 0).length / d.length));
  const matches = deals.flat();
  console.log(`\n${a} beats ${b} in ${percent(mean)} ± ${percent(error)} of ${matches.length} matches`);
  const names = [...new Set(matches.flatMap((m) => m.decks))].sort();
  if (names.length > 60) return;
  console.log(`\nWins of ${a} by its deck, and against each deck:`);
  const rate = (own: 0 | 1, name: string): string => {
    const some = matches.filter((m) => m.decks[own] === name);
    const wins = some.filter((m) => m.winner === 0).length;
    return some.length
      ? `${percent(wins / some.length).padStart(6)} of ${String(some.length).padEnd(4)}`
      : '';
  };
  for (const name of names) console.log(`  ${name.padEnd(36)} ${rate(0, name).padEnd(16)} ${rate(1, name)}`);
}

const addTimes = (a: Times, b: Times): Times => ({
  count: a.count + b.count,
  total: a.total + b.total,
  slowest: Math.max(a.slowest, b.slowest),
  buckets: a.buckets.map((n, i) => n + b.buckets[i]!),
});

function report(o: Options, deals: DealResult[]): void {
  const all = deals.flat();
  const errors = all.filter((m) => m.error);
  for (const m of errors.slice(0, 5))
    console.log(`\nERROR --seed "${m.seed}": ${m.decks.join(' against ')}\n${m.error}`);
  const good = deals.filter((d) => d.every((m) => m.winner !== null));
  if (!good.length) {
    console.log('No deal was played to the end.');
    return;
  }
  const matches = good.flat();
  if (isLeague(o)) reportLeague(matches);
  else reportDuel(o.contestants, good);

  const share = (test: (m: MatchResult) => boolean): string =>
    percent(matches.filter(test).length / matches.length);
  const turns = matches.reduce((sum, m) => sum + m.turns, 0) / matches.length;
  console.log(
    `\n${turns.toFixed(1)} turns on average, first player wins ${share((m) => m.winner === m.first)}, ` +
      `decked out ${share((m) => m.reason === 'deckOut')}`,
  );
  for (const who of isLeague(o) ? ([0] as const) : ([0, 1] as const)) {
    const t = all.map((m) => m.times[who]).reduce(addTimes, noTimes());
    console.log(
      `${o.contestants[who]}: ${(t.total / t.count).toFixed(2)} ms per decision, half ${quantile(t, 0.5)}, ` +
        `95% ${quantile(t, 0.95)}, 99% ${quantile(t, 0.99)}, slowest ${t.slowest.toFixed(0)} ms`,
    );
  }
  if (errors.length) console.log(`\n${errors.length} matches FAILED`);
}

// ── Command line ───────────────────────────────────────────────────────────────────────────────────

/** Refuses options and decks it does not know, instead of measuring something else. */
function parse(args: string[]): Options {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      seconds: { type: 'string', default: '55' },
      jobs: { type: 'string', default: '2' },
      salt: { type: 'string', default: Date.now().toString(36) },
      decks: { type: 'string' },
      random: { type: 'boolean', default: false },
      seed: { type: 'string' },
    },
  });
  const decks = values.decks?.split(',') ?? [];
  const unknown = decks.filter((id) => !starterDeck(id));
  if (unknown.length) throw new Error(`No deck is called ${unknown.join(' or ')}.`);
  return {
    contestants: [positionals[0] ?? 'normal', positionals[1] ?? 'simple'],
    seconds: Number(values.seconds),
    jobs: Math.min(Number(values.jobs), availableParallelism()),
    salt: values.salt,
    decks,
    random: values.random,
    only: values.seed ?? null,
  };
}

async function run(): Promise<void> {
  const o = parse(process.argv.slice(2));
  if (o.only !== null) {
    const players = (await Promise.all(o.contestants.map(load))) as [Player, Player];
    const deal = playDeal(o, players, o.only, Number.POSITIVE_INFINITY);
    if (deal) report(o, [deal]);
    return;
  }
  const deals: DealResult[] = [];
  const workers = Array.from({ length: o.jobs }, (_, job) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { options: o, job } });
    worker.on('message', (deal: DealResult) => deals.push(deal));
    return new Promise<void>((resolve, reject) => {
      worker.on('error', reject);
      worker.on('exit', () => resolve());
    });
  });
  await Promise.all(workers);
  report(o, deals);
}

if (isMainThread) await run();
else await work(workerData.options, workerData.job);
