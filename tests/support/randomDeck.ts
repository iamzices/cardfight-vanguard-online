/**
 * Builds random decks, so that fuzzing reaches every card and unusual mixtures. They follow the rules, and the ban list
 * only where they are given it: banned cards have to work as well.
 */
import { CARDS, cardNamed, findCard } from '#cards';
import { type CardDef, checkDeck, type DeckList, type Nation } from '#engine';
import {
  aimOf,
  belongsTo,
  isOrdinaryStep,
  isStarter,
  MAIN_DECK_SIZE,
  partnerOf,
  type Restrictions,
  seedOf,
} from '#engine/deck.ts';
import { nextInt, type RngState, shuffle } from '#engine/rng.ts';
import { isAllowedBy } from '#engine/types.ts';

const GENERATOR = findCard('DZ-TD01/005')!;

export function randomDeck(
  nation: Nation,
  rng: RngState,
  line?: string,
  restrictions?: Restrictions,
): DeckList {
  const breaksRule = (deck: DeckList): boolean =>
    checkDeck(deck, findCard, restrictions).some((problem) => problem.kind !== 'size');
  const allowed = (ride: CardDef[] = []): CardDef[] =>
    CARDS.filter((c) => belongsTo(c, nation, ride) && !c.token && c.kind !== 'crest');
  const all = allowed();
  const pool = all.filter((c) => !c.stride);
  const lines = [...new Set(pool.flatMap((c) => c.lines))];
  const theme = line ?? lines[nextInt(rng, lines.length)]!;
  const inTheme = (c: CardDef): boolean => c.lines.includes(theme);
  const ride: CardDef[] = [];
  /** Some decks begin with a Flag, which says what else can be used. */
  const isUsable = (c: CardDef): boolean => ride.every((other) => isAllowedBy(other, c));
  for (const grade of [0, 1, 2, 3]) {
    const fits = shuffle(
      rng,
      pool.filter((c) => c.grade === grade && (grade ? isOrdinaryStep : isStarter)(c) && isUsable(c)),
    ).filter((c) => !breaksRule({ name: '', nation, ride: [...ride, c].map(({ id }) => id), main: {} }));
    // Every third ride deck that could have Training Equipment does.
    const pick = fits.find((c) => c.kind === 'order' && !nextInt(rng, 3)) ?? fits.find(inTheme) ?? fits[0];
    if (!pick) throw new Error(`${nation} has no grade ${grade} that can be played`);
    ride.push(pick);
  }
  const seed = seedOf(ride.slice(0, 1));
  const usable = pool.filter(isUsable);
  const others = usable.filter((c) => !c.trigger);
  const fed = seed && [
    ...[1, 2, 3].map((grade) => {
      const orders = others.filter((c) => c.grade === grade && c.tags?.includes(seed.mark));
      return orders[nextInt(rng, orders.length)]!;
    }),
    ...pool.filter(seed.isNeeded).slice(0, 1),
  ];
  const isFit = partnerOf(nation, ride)?.isFit;
  const partners = isFit
    ? shuffle(
        rng,
        usable.filter((c) => isFit(c, ride)),
      )
    : [];
  const partner = partners.find(inTheme) ?? partners[0];
  const deck: DeckList = {
    name: `Random ${theme}`,
    nation,
    ride: [...(fed ? [ride[0]!, ...fed] : ride), GENERATOR].map(({ id }) => id),
    ...(partner && { partner: partner.id }),
    main: {},
  };

  /** Puts in as many copies as the rules allow, up to a number, and says how many. */
  const add = (card: CardDef, most: number, to: 'main' | 'stride' = 'main'): number => {
    for (let n = most; n > 0; n--) {
      const part = { ...deck[to], [card.id]: (deck[to]?.[card.id] ?? 0) + n };
      if (breaksRule({ ...deck, [to]: part })) continue;
      deck[to] = part;
      return n;
    }
    return 0;
  };
  for (const card of shuffle(
    rng,
    usable.filter((c) => c.trigger),
  ))
    add(card, 1 + nextInt(rng, 4));
  const triggers = Object.entries(deck.main).reduce(
    (n, [id, copies]) => n + (findCard(id)?.trigger ? copies : 0),
    0,
  );
  let left = MAIN_DECK_SIZE - triggers;
  const aim = cardNamed(aimOf(ride, partner) ?? '');
  if (aim) left -= add(aim, 4);
  // Two thirds from the line, the rest from anywhere in the nation, and from others if the ride deck brings some along.
  const rest = allowed(ride).filter((c) => !c.stride && !c.trigger && isUsable(c));
  for (const card of [...shuffle(rng, others.filter(inTheme)), ...shuffle(rng, rest)])
    if (left >= 12 || !inTheme(card)) left -= add(card, Math.min(left, 1 + nextInt(rng, 3)));
  for (const card of shuffle(
    rng,
    all.filter((c) => c.stride),
  ).slice(0, 5))
    add(card, 1 + nextInt(rng, 3), 'stride');
  return deck;
}
