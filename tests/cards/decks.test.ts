/** What a new player may expect of a ready-made deck. `tests/engine/deck.test.ts` sees to it that all are legal. */
import { describe, expect, test } from 'vitest';
import { CARDS, findCard } from '#cards';
import { STARTER_DECKS, type StarterDeck } from '#cards/decks/index.ts';
import { TOKENS } from '#cards/tokens.ts';
import type { CardDef } from '#engine';
import { inRideDeck } from '#engine/deck.ts';

describe('the sentences of ready-made decks', () => {
  const VERBS = new Set(
    `Arrange Attack Bind Bolt Bring Build Call Change Charm Choose Collect Combine Deal Do Dock Draw Drive Empty
     Exchange Feed Fill Find Fire Forge Fuse Gather Give Grow Guard Hide Hold Join Keep Let Lift Load Lock Make Mix
     Name Open Pair Pile Place Play Prepare Pull Put Raise Rest Retire Ride Send Set Shoot Stack Stand Store Stride
     Strike Swap Sweep Switch Take Trade Tune Turn Use`.split(/\s+/),
  );
  test('use the words and signs of the rest of the site', () => {
    for (const { name, pitch, tips } of STARTER_DECKS)
      for (const text of [pitch, ...tips])
        expect(text, name).not.toMatch(/\d{4}|'|\benem(y|ies)\b|\benergy\b|\bfight\b/);
  });
  test('tell the player in one short sentence what to do with the deck', () => {
    for (const { name, pitch } of STARTER_DECKS) {
      expect(pitch.length, name).toBeLessThanOrEqual(90);
      expect(pitch, name).toMatch(/^[A-Z][^.!?]*\.$/);
      expect(VERBS, `${name}: ${pitch}`).toContain(pitch.match(/\w+/)![0]);
    }
  });
});

describe('the cards of ready-made decks', () => {
  const card = (id: string): CardDef => findCard(id)!;
  const isUnit = ({ kind }: CardDef): boolean => kind === 'unit';
  /** The first lines of a card's abilities, without the notes in brackets that only explain a word. */
  const abilities = ({ text }: CardDef): string[] =>
    text
      .filter((paragraph) => !/^\(|^\[(?:Glitter|Prisoner|Happy Toys|Regalis Piece)\] ?\(/.test(paragraph))
      .map((paragraph) => paragraph.split('\n')[0]!);

  test('stand in one order: units by grade, orders, sentinels, triggers', () => {
    const TRIGGERS = ['over', 'critical', 'front', 'draw', 'heal'];
    const place = (each: CardDef): number => {
      if (each.trigger) return 30 + TRIGGERS.indexOf(each.trigger);
      if (each.sentinel) return 20;
      return isUnit(each) ? 10 - each.grade : 15;
    };
    for (const { name, main } of STARTER_DECKS) {
      const places = Object.keys(main).map((id) => place(card(id)));
      expect(places, name).toEqual(places.toSorted((a, b) => a - b));
    }
  });

  /** Names that an ability asks for: groups of which one is enough. */
  const partners = (text: string): string[][] =>
    [
      ...text.matchAll(
        /(?:"[^"[\]]{3,60}"(?:,? (?:or|and) |, )?)+(?= in (?:its|their))|(?<=upon by |\ba )"[^"[\]]+"/g,
      ),
    ].map(([group]) => [...group.matchAll(/"([^"]+)"/g)].map(([, name]) => name!.toLowerCase()));
  /** The name of a card, with the texts that give it others. */
  const names = ({ name, text }: CardDef): string =>
    [name, ...text.filter((paragraph) => paragraph.includes('regarded as'))].join().toLowerCase();
  /** Whether everything that an ability names is in the deck, or a token. */
  const isComplete = (text: string, deck: StarterDeck): boolean => {
    const ids = [...inRideDeck(deck), ...Object.keys({ ...deck.main, ...deck.stride })];
    const all = [...ids.map(card), ...TOKENS].map(names);
    return partners(text).every((group) => group.some((name) => all.some((each) => each.includes(name))));
  };
  /** "deck: card" for every card in the main decks, but sentinels and triggers, of which this is true. */
  const inMain = (isWrong: (each: CardDef, deck: StarterDeck) => boolean): string[] =>
    STARTER_DECKS.flatMap((deck) =>
      Object.keys(deck.main)
        .map(card)
        .filter((each) => !each.trigger && !each.sentinel && abilities(each).length && isWrong(each, deck))
        .map((each) => `${deck.name}: ${each.name}`),
    );

  test('have an ability whose partners are in the deck as well', () => {
    expect(inMain((each, deck) => !abilities(each).some((text) => isComplete(text, deck)))).toEqual([
      'Levidras: Connection Hunter, Severin', // Gives any vanguard power.
      'Rorowa: Burrow Mushrooms', // Calls Plant tokens for any vanguard.
      'Tarandus Stag-beetle: Burrow Mushrooms', // Calls Plant tokens as well.
      'Ave Mujica: Hardworking Leader, Tsukushi Futaba', // Turns a damage face up if it finds no Mashiro.
      'Kiri Hyoryu: Symbel Gard', // Draws two cards for a gauge.
    ]);
  });

  test('do something as rear-guards, if they are too small to be ridden late in a match', () => {
    const FOR_VANGUARDS =
      /^(?:[\w ]+ ?[-—] ?)?\[(?:CONT|ACT|AUTO)\] ?\(VC\)(?:\[1\/\w+\])*\s*:|unit is rode upon|placed by riding|this unit is placed on \(VC\) by|this unit rides/i;
    expect(
      inMain(
        (each) => isUnit(each) && each.grade < 3 && abilities(each).every((text) => FOR_VANGUARDS.test(text)),
      ),
    ).toEqual([
      'Nino Nakano: The Quintessential Quintuplets', // One of the seven names for the memory.
      'Superbia: Brandished Passion, Superbia (Deathdrives)', // Lulu stands up again for any Superbia.
      'Yotsuba Nakano: The Quintessential Quintuplets', // One of the seven names that win the match.
    ]);
  });

  test('do something in the ride deck, if any card of their grade and line does', () => {
    // Whatever has been ridden goes to the soul, and may be spent from there.
    const RIDES = /\(VC\)|rode upon|by riding|this unit rides|^\[\w+\](?:Soul|Drop)(?:\[1\/\w+\])?:/;
    const works = (each: CardDef, deck: StarterDeck): boolean =>
      abilities(each).some((text) => RIDES.test(text) && isComplete(text, deck)) ||
      deck.ride.some((id) => card(id).text.some((text) => text.includes(`"${each.name}"`)));
    const idle = STARTER_DECKS.flatMap((deck) =>
      deck.ride
        .map(card)
        .filter((each) => isUnit(each) && !each.trigger && !works(each, deck))
        .filter(({ grade }) =>
          CARDS.some(
            (other) =>
              isUnit(other) &&
              other.lines?.includes(deck.line) &&
              other.grade === grade &&
              !other.trigger &&
              works(other, deck),
          ),
        )
        .map((each) => `${deck.name}: ${each.name}`),
    );
    expect(idle).toEqual([
      'Luquier: Silver Thorn, Rising Dragon', // Luquier calls it from the soul.
    ]);
  });
});
