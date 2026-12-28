import { useRef, useState } from 'react';
import type { DeckList } from '#engine/deck.ts';
import { confirmSaved, keepDecks, useOwnDecks } from '../state/decks.ts';
import { toast } from '../state/toasts.ts';
import { Button } from '../ui/Button.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import field from '../ui/field.module.css';
import { useFirst } from '../ui/focus.ts';
import { count } from '../ui/numbers.ts';
import { DeckShelf } from './DeckShelf.tsx';
import { type ReadDecks, readDeckCodes } from './deckCode.ts';
import styles from './ImportDecks.module.css';

/** Far more than anybody's decks take, and little enough to be read at once if somebody picks a photo. */
const LARGEST = 1_000_000;

function messageFor({ decks, problem }: ReadDecks): string | null {
  if (!problem) return null;
  if (problem === 'none') return 'No deck in here.';
  const link = decks.length ? 'Another link' : 'This link';
  return problem === 'newer'
    ? `${link} is from a newer version. Reload the page.`
    : `${link} is not complete. Copy all of it.`;
}

/** Reads decks out of anything pasted, a link or a whole message around it, and out of a saved file. */
export function ImportDecks({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  /** The file just opened has no deck in it. What was in the field stays there. */
  const [wrongFile, setWrongFile] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  // Ready for pasting.
  const input = useFirst<HTMLTextAreaElement>(open);
  const read = text.trim() ? readDeckCodes(text) : null;
  const decks = read?.decks.map(({ code, deck }) => ({ ...deck, id: code })) ?? [];
  const write = (next: string): void => {
    setText(next);
    setWrongFile(false);
  };
  const openFile = async (file: File): Promise<void> => {
    const saved = file.size > LARGEST ? '' : await file.text();
    if (readDeckCodes(saved).problem === 'none') setWrongFile(true);
    else write(saved);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Import"
      actions={
        <>
          <Button onClick={() => picker.current?.click()}>Open file</Button>
          <Button
            look="primary"
            disabled={!decks.length}
            onClick={() => {
              write('');
              onClose();
              keepAll(decks);
            }}
          >
            Import
          </Button>
        </>
      }
    >
      <label className={field.label}>
        Deck links
        <span className={field.box}>
          <textarea
            ref={input}
            className={styles.text}
            rows={5}
            value={text}
            onChange={(e) => write(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </span>
      </label>
      <input
        ref={picker}
        type="file"
        accept=".txt,text/plain"
        hidden
        onChange={({ target }) => {
          const file = target.files?.[0];
          if (file) void openFile(file);
          // Or choosing the same file once more would do nothing.
          target.value = '';
        }}
      />
      <p role="status">{wrongFile ? 'No deck in this file.' : read && messageFor(read)}</p>
      {decks.length > 0 && <DeckShelf decks={decks} />}
    </Dialog>
  );
}

function keepAll(decks: DeckList[]): void {
  const added = keepDecks(decks);
  const [first] = added;
  if (!first)
    return void toast(decks.length === 1 ? 'You have this deck already' : 'You have all of these already');
  confirmSaved(`${added.length === 1 ? first.name : count(added.length, 'deck')} added`, {
    label: 'Undo',
    run: () => {
      for (const { id } of added) useOwnDecks.getState().remove(id);
    },
  });
}
