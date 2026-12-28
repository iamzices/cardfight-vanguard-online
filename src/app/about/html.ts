/** The words of the About page as plain HTML, for whoever reads the file without running the app. */
import { NAME } from '../name.ts';
import { FEATURES, LEAD, SMALL_PRINT } from './text.ts';

const paragraphs = (all: string[]): string => all.map((text) => `<p>${text}</p>`).join('');

export const ABOUT_HTML = [
  '<h1>About</h1>',
  `<h2>${NAME}</h2>`,
  paragraphs([LEAD, '<a href="/">Play</a>']),
  `<ul>${Object.values(FEATURES)
    .map((text) => `<li>${text}</li>`)
    .join('')}</ul>`,
  paragraphs([SMALL_PRINT]),
].join('\n');
