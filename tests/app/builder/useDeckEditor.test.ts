/** Changing a deck in the builder, and taking it back. */
import { beforeEach, describe, expect, test } from 'vitest';
import { addToMain, takeFromMain } from '#app/builder/rules.ts';
import { createDeckEditor } from '#app/builder/useDeckEditor.ts';
import { type OwnDeck, useOwnDecks } from '#app/state/decks.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';

const [ready] = STARTER_DECKS;
const [card, other] = Object.keys(ready!.main) as [string, string];
const begun: OwnDeck = { id: 'my-1', name: 'Mine', nation: ready!.nation, ride: [], main: {} };

describe('the deck editor', () => {
  beforeEach(() => useOwnDecks.setState({ decks: [begun] }));
  const now = (): OwnDeck => useOwnDecks.getState().decks.find((deck) => deck.id === 'my-1')!;
  const add = (id: string) => addToMain(now(), id);

  test('takes back one step at a time, however long ago the way back was offered', () => {
    const editor = createDeckEditor('my-1');
    editor.change(add(card));
    // Auto-fill, with a message that offers to undo it.
    const { undo } = editor;
    editor.change({ ...now(), main: { ...ready!.main } });
    editor.change(takeFromMain(now(), other));
    editor.rename('Dragons');
    undo();
    expect(now()).toMatchObject({ name: 'Dragons', main: ready!.main });
    undo();
    expect(now()).toMatchObject({ name: 'Dragons', main: { [card]: 1 } });
    editor.redo();
    editor.redo();
    expect(now().main).toEqual(takeFromMain(ready!, other).main);
    editor.redo();
    expect(now().main).toEqual(takeFromMain(ready!, other).main);
  });

  test('forgets what was taken back as soon as something else is done', () => {
    const editor = createDeckEditor('my-1');
    editor.change(add(card));
    editor.undo();
    editor.change(add(other));
    editor.redo();
    expect(now().main).toEqual({ [other]: 1 });
    editor.undo();
    editor.undo();
    expect(now().main).toEqual({});
  });

  test('tells once when the next step is taken, but not when only the name changes', () => {
    const editor = createDeckEditor('my-1');
    editor.change(add(card));
    let told = 0;
    editor.onNextStep(() => {
      told += 1;
    });
    editor.rename('Dragons');
    expect(told).toBe(0);
    editor.undo();
    editor.redo();
    expect(told).toBe(1);
  });

  test('leaves a ready-made deck as it is, and goes on with a copy from the first change', () => {
    const copies: string[] = [];
    const editor = createDeckEditor(ready!.id, (id) => copies.push(id));
    const own = () => useOwnDecks.getState().decks.filter((deck) => deck.id !== 'my-1');
    expect(own()).toEqual([]);
    editor.change(takeFromMain(ready!, card));
    expect(own().map(({ id, name }) => [id, name])).toEqual([[copies[0], `${ready!.name} 2`]]);
    editor.change(takeFromMain(own()[0]!, card));
    editor.undo();
    editor.undo();
    expect(own()).toMatchObject([{ id: copies[0], main: ready!.main }]);
    expect(copies).toHaveLength(1);
    expect(editor.isFor(ready!.id) && editor.isFor(copies[0]!)).toBe(true);
    expect(editor.isFor('my-1')).toBe(false);
  });

  test('does not bring back a deck that was deleted in another tab', () => {
    const editor = createDeckEditor('my-1');
    editor.change(add(card));
    useOwnDecks.setState({ decks: [] });
    editor.undo();
    editor.rename('Ghost');
    expect(useOwnDecks.getState().decks).toEqual([]);
  });
});
