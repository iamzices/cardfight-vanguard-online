/**
 * What the end-to-end tests need: the built site, with the bench beside it for single moments of a match, the portable
 * version, and a service of their own that introduces two friends' browsers to each other.
 *
 *   node tests/e2e/server.ts --port 5176
 */
import { PeerServer } from 'peer';
import { build, preview } from 'vite';

const port = Number(process.argv[process.argv.indexOf('--port') + 1]);
const root = new URL('../..', import.meta.url).pathname;
const outDir = '.cache/e2e';
const broker = `ws://127.0.0.1:${port + 1}`;

process.env.VITE_BROKER = broker;
PeerServer({ host: '127.0.0.1', port: port + 1, path: '/' });
const input = ['index.html', 'tools/bench/index.html'];
await build({ root, logLevel: 'warn', build: { outDir, emptyOutDir: true, rolldownOptions: { input } } });
await build({
  root,
  mode: 'portable',
  logLevel: 'warn',
  build: { outDir: '.cache/portable', emptyOutDir: true },
});
await preview({ root, build: { outDir }, preview: { host: '127.0.0.1', port, strictPort: true } });
