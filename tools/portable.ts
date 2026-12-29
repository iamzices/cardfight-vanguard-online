/**
 * Makes the portable version: the whole site in a single file. A page that is opened from somebody's disk may not load
 * other files, so everything stands in the page itself.
 */
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const FILE = 'cardfight-vanguard-online-portable.html';

const NEW_WORKER = /new Worker\(new URL\('([^']+)', import\.meta\.url\), \{ type: 'module' \}\)/g;

export function portable(): Plugin {
  let publicDir: string;
  const read = (file: string): string => readFileSync(join(publicDir, file), 'base64');
  const output = { codeSplitting: false };
  return {
    name: 'portable',
    enforce: 'pre',
    config: () => ({
      build: {
        assetsInlineLimit: Number.POSITIVE_INFINITY,
        chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
        copyPublicDir: false,
        cssCodeSplit: false,
        reportCompressedSize: false,
        rolldownOptions: { output },
      },
      // Browsers start no module as a worker for a page from the disk.
      worker: { format: 'iife', rolldownOptions: { output } },
    }),
    configResolved(config) {
      publicDir = config.publicDir;
    },
    // A file that the page links to is not built into the styles that use it as well.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace(/\s*<link rel="preload" [^>]*>/g, ''),
    },
    transform(code) {
      const files: string[] = [];
      const changed = code.replace(NEW_WORKER, (_, file) => `new InlineWorker${files.push(file)}()`);
      if (!files.length) return;
      return (
        files.map((file, i) => `import InlineWorker${i + 1} from '${file}?worker&inline';`).join('') + changed
      );
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = Object.values(bundle);
        const all = (ending: string): string =>
          files
            .filter(({ fileName }) => fileName.endsWith(ending))
            .map((file) => (file.type === 'chunk' ? file.code : String(file.source)))
            .join('\n');
        const head = `<link rel="icon" href="data:image/svg+xml;base64,${read('favicon.svg')}" /><style>${all('.css')}</style>`;
        const body = [
          `<script type="module">${all('.js').replaceAll('</script', '<\\/script')}</script>`,
          // `src/app/cards/art.ts` finds them by these names.
          ...globSync('pictures/*/*', { cwd: publicDir }).map(
            (file) => `<script type="image/avif" id="${file.replaceAll('\\', '/')}">${read(file)}</script>`,
          ),
        ].join('\n');
        const source = all('index.html')
          .replace(/\s*<link [^>]*>|\s*<script [^>]*><\/script>/g, '')
          .replace('</head>', () => `${head}</head>`)
          .replace('</body>', () => `${body}</body>`);
        for (const { fileName } of files) delete bundle[fileName];
        this.emitFile({ type: 'asset', fileName: FILE, source });
      },
    },
  };
}
