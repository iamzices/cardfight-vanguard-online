import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { portable } from './tools/portable.ts';
import { screenFiles } from './tools/screenFiles.ts';

// The site's own address, for search engines and the picture in link previews. Everything else works without it.
process.env.VITE_SITE_URL ??= '';
// The version that saved matches and friends go by, see src/match/protocol.ts.
process.env.VITE_RULES = fingerprint('src/engine', 'src/cards', 'src/match');

// The printed cards are by far the largest part, and frozen. In a file of their own the page and the workers fetch them
// once between them, and visitors keep them when the rest of the site changes.
const codeSplitting = { groups: [{ name: 'cards', test: /src\/cards\/data\// }] };

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'portable' ? portable() : screenFiles()],
  worker: {
    format: 'es',
    // Without the comments, which a page's files do not have either, the workers' file of cards is the page's own.
    rolldownOptions: { output: { codeSplitting, comments: { annotation: false } } },
  },
  build: {
    // To Vite this stands for the browsers of early 2023 and later. The oldest Safari among them is that of iOS 16.4.
    target: 'es2023',
    rolldownOptions: { output: { codeSplitting } },
    // Compressed, the cards are an eighth of that.
    chunkSizeWarningLimit: 3600,
  },
}));

/** Depends on nothing but what these folders hold, so that the same files always make the same build. */
function fingerprint(...folders: string[]): string {
  const hash = createHash('sha256');
  for (const folder of folders) {
    const place = new URL(`${folder}/`, import.meta.url);
    const files = readdirSync(place, { recursive: true, encoding: 'utf8' }).filter((f) => /\.\w+$/.test(f));
    for (const file of files.map((f) => f.replaceAll('\\', '/')).toSorted())
      hash.update(`${folder}/${file}\n`).update(readFileSync(new URL(file, place)));
  }
  return hash.digest('base64url').slice(0, 12);
}
