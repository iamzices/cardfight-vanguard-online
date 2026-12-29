/**
 * Pictures of the printed cards, in the two widths that `node tools/cards/pictures.ts` stores in `public/pictures`.
 * Only this file knows where they are.
 */
import type { CardDef } from '#engine';
import { PORTABLE } from '../state/portable.ts';

/** Height of a printed card divided by its width. */
export const RATIO = 729 / 500;

const WIDTHS = PORTABLE ? [500] : [240, 500];
/** The id of the card that a picture is of. One that has lost its text looks as it was printed. */
export const printOf = ({ id, printed = id }: CardDef): string => printed;
const address = (card: CardDef, width: number): string => {
  const file = `pictures/${width}/${printOf(card).replace('/', '-')}.avif`;
  return PORTABLE ? unpacked(file) : import.meta.env.BASE_URL + file;
};

const urls = new Map<string, string>();
/** The portable version has its pictures in the page, as text. */
function unpacked(file: string): string {
  let url = urls.get(file);
  if (!url) {
    const text = document.getElementById(file)?.textContent ?? '';
    const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    url = URL.createObjectURL(new Blob([bytes], { type: 'image/avif' }));
    urls.set(file, url);
  }
  return url;
}

interface Picture {
  src: string;
  srcSet: string;
  sizes: string;
}

/** What an `<img>` needs to show a card. `sizes` says how wide it will be, as in HTML. */
export const cardPicture = (card: CardDef, sizes: string): Picture => ({
  src: address(card, WIDTHS.at(-1)!),
  srcSet: WIDTHS.map((width) => `${address(card, width)} ${width}w`).join(', '),
  sizes,
});

/** The small picture. It comes quickly, and is often there already from the list that a card was picked in. */
export const smallPicture = (card: CardDef): string => address(card, WIDTHS[0]!);

/** Pictures of the match in progress by card id. Holding on to them keeps them in the browser's memory. */
const kept = new Map<string, HTMLImageElement>();

/** The picture that `keepPictures` has made ready. Whatever its size, it can be shown at once. */
export const keptPicture = (card: CardDef): string | undefined => kept.get(printOf(card))?.currentSrc;

/** For another match: lets go of what the last one needed. */
export const forgetPictures = (): void => kept.clear();

/**
 * Fetches pictures before anybody looks at them, so that none appears late. `width` is how wide cards are on the table
 * in CSS pixels. One that cannot be fetched is tried again when it is shown.
 */
export function keepPictures(cards: Iterable<CardDef>, width: number): void {
  for (const card of cards) {
    const { src, srcSet, sizes } = cardPicture(card, `${width}px`);
    const picture = Object.assign(new Image(), { sizes, srcset: srcSet, src });
    picture
      .decode()
      .then(() => {
        // The chosen size is fixed here. Chrome never frees a picture that might still have to change with the window.
        picture.src = picture.currentSrc;
        picture.removeAttribute('srcset');
        kept.set(printOf(card), picture);
      })
      .catch(() => {});
  }
}
