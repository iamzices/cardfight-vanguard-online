/** Downloads that are kept in `.cache/`, so that running a tool again is cheap and works offline. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const CACHE = new URL('../../.cache/', import.meta.url);

/** What is at an address, or in this file of the cache if it is there. A pause in milliseconds follows each download. */
export async function download(address: string, file: string, pause = 150): Promise<Buffer> {
  const kept = new URL(file, CACHE);
  try {
    return await readFile(kept);
  } catch {
    const response = await fetch(address, { headers: { 'User-Agent': 'card-import/1.0' } });
    if (!response.ok) throw new Error(`${address}: HTTP ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    await mkdir(new URL('.', kept), { recursive: true });
    await writeFile(kept, body);
    await new Promise((resolve) => setTimeout(resolve, pause));
    return body;
  }
}
