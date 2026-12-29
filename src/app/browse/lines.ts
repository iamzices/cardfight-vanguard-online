/** How much room the names under the cards need, before any of them is drawn. */
import { SEAM } from '../cards/BrokenName.tsx';

/** What `.caption` in `lists.module.css` says, at the usual size of letters. */
const SIZE = 14;
export const LINE = SIZE * 1.2;
const SPACING = SIZE * 0.02;

const styles = getComputedStyle(document.documentElement);
export const CAPTION_FONT = `italic ${SIZE}px ${styles.getPropertyValue('--font-display')}`;

const pen = document.createElement('canvas').getContext('2d')!;
const known = new Map<string, number>();
function widthOf(word: string): number {
  let width = known.get(word);
  if (width === undefined) {
    pen.font = CAPTION_FONT;
    width = pen.measureText(word).width + word.length * SPACING;
    // Until the font is there, these are the widths of another one.
    if (document.fonts.check(CAPTION_FONT)) known.set(word, width);
  }
  return width;
}

/** How many lines a name takes up as a caption of this width. Rather one too many than one that has no room. */
export function linesOf(name: string, width: number): number {
  const space = widthOf(' ');
  let lines = 1;
  let used = 0;
  for (const word of name.split(' '))
    for (const [i, part] of word.split(SEAM).entries()) {
      const needed = widthOf(part);
      const before = used && !i ? space : 0;
      if (used + before + needed <= width) used += before + needed;
      else {
        // A word that is wider than the whole line is broken wherever the line ends.
        const more = Math.ceil(needed / (width - SIZE));
        lines += used ? more : more - 1;
        used = more > 1 ? width : needed;
      }
    }
  return lines;
}
