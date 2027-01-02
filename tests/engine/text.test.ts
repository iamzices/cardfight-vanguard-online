import { expect, test } from 'vitest';
import { CARDS, cardNamed } from '#cards';
import { hasAbility, isNamedIn, isPerfectGuard } from '#engine/text.ts';

test('a card is found in the text of another, even with quotation marks in its name', () => {
  const oboro = cardNamed('Demon Stealth Dragon, Shiranui "Oboro"')!;
  const naming = CARDS.filter((card) => isNamedIn(card, oboro.name)).map(({ id }) => id);
  expect(naming).toEqual(expect.arrayContaining(['D-SS09/009', 'D-SS09/011', 'DZ-BT12/020']));
  expect(isNamedIn(cardNamed('Blaster Blade')!, oboro.name)).toBe(false);
});

test('some perfect guards protect nothing as the last card in hand, because they ask for another one', () => {
  const ids = (left: number): string[] =>
    CARDS.filter((card) => isPerfectGuard(card, left)).map(({ id }) => id);
  const sentinels = CARDS.filter((card) => card.sentinel).map(({ id }) => id);
  expect(ids(1)).toEqual(sentinels);
  const costly = [
    'D-LTD01/008',
    'D-SD01/008',
    'D-SD02/009',
    'D-SD03/009',
    'D-SD04/009',
    'D-SD05/009',
    'D-TB02/029',
    'D-TB02/034',
    'D-TTD01/009',
    'D-TTD02/010',
    'D-TTD03/007',
    'DZ-TD03/013',
  ];
  expect(sentinels.filter((id) => !ids(0).includes(id)).sort()).toEqual(costly);
});

test('an ability is known by the name in front of it, not by a card that speaks of it', () => {
  const having = (name: string): string[] =>
    CARDS.filter((card) => hasAbility(card, name)).map(({ id }) => id);
  // Dynast is only "placed by the [DrægDress] ability".
  expect(having('DrægDress')).toEqual(['DZ-BT14/001']);
  expect(having('DressBoost')).toEqual(['D-BT04/003', 'D-BT12/FFR02']);
  expect(having('Right Deity Arms').sort()).toEqual([
    'D-BT04/018',
    'D-BT12/BSR01',
    'D-SD06/014',
    'DZ-BT07/033',
  ]);
  // The cards print it in many ways: "[AUTO]:Hollow (…", "[ACT](VC)[Generation Break 3]Ritual 5:", "Friend —[CONT]".
  const counts = ['Hollow', 'Ritual', 'Friend', 'Overcharge', 'White Wings'].map(
    (name) => having(name).length,
  );
  expect(counts).toEqual([7, 13, 18, 20, 18]);
});
