/**
 * Gives every page a file, because a static host has to find one for each address. For what only this player has, such
 * as a deck of their own, hosts fall back on 404.html, which starts the app as well.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { ABOUT_HTML } from '#app/about/html.ts';
import { FEATURES, LEAD } from '#app/about/text.ts';
import { CHAPTERS } from '#app/learn/chapters.ts';
import { NAME, tabTitle } from '#app/name.ts';
import { PARTS } from '#app/state/pages.ts';
import { pathTo, SCREENS } from '#app/state/router.ts';
import { NATION_INFO } from '#app/world/nations.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { CARDS } from '#cards/pool.ts';
import { NATIONS } from '#engine/types.ts';

interface PageFile {
  address: string;
  /** For the title and the description. Without them, the page has those of the start page. */
  name?: string;
  words?: string;
  /** Stands in the page itself, for search engines that do not run the app. */
  body?: string;
}

/** The pages for search engines. */
const LISTED: PageFile[] = [
  { address: '/play', name: PARTS.play, words: `${FEATURES.computer}. ${FEATURES.friends}.` },
  { address: '/learn', name: PARTS.learn, words: `${FEATURES.learn}.` },
  { address: '/cards', name: PARTS.cards, words: `${FEATURES.cards}.` },
  { address: '/decks', name: PARTS.decks, words: `${FEATURES.decks}.` },
  { address: '/about', name: PARTS.about, words: LEAD, body: ABOUT_HTML },
  ...NATIONS.map((nation) => {
    const { title } = NATION_INFO[nation];
    const { length } = STARTER_DECKS.filter((deck) => deck.nation === nation);
    return {
      address: pathTo({ screen: 'play', nation }),
      name: title,
      words: `Choose from ${length} prebuilt ${title} decks or build your own.`,
    };
  }),
  ...STARTER_DECKS.map(({ id, name, pitch }) => ({
    address: pathTo({ screen: 'deck', id }),
    name,
    words: pitch,
  })),
  ...CARDS.map(({ id, name, text, grade, power }) => ({
    address: pathTo({ screen: 'card', id }),
    name,
    // Units without an ability have no text.
    words: text.join(' ') || `Grade ${grade} unit with ${power} power.`,
  })),
];
const OTHERS: PageFile[] = [
  ...SCREENS.map((screen) => ({ address: `/${screen}` })).filter(
    ({ address }) => !LISTED.some((page) => page.address === address),
  ),
  ...Object.entries(CHAPTERS).map(([topic, name]) => ({ address: pathTo({ screen: 'learn', topic }), name })),
];

const escaped = (text: string): string => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function fill(html: string, { name, words, body }: PageFile): string {
  const title = name && escaped(tabTitle(name));
  const put = (text: string | undefined, place: RegExp): void => {
    if (text) html = html.replace(place, (_, before: string, after: string) => before + text + after);
  };
  put(title, /(<title>).*(<\/title>)/);
  put(title, /(<meta property="og:title" content=")[^"]*(")/);
  put(words && escaped(words), /(<meta name="description" content=")[^"]*(")/);
  put(body && `<article>${body}</article>`, /(<div id="root">)[\s\S]*(<\/div>)/);
  return html;
}

/** Without it, a search engine may show the site under the name of the whole domain. */
const siteName = (site: string): string =>
  `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: NAME,
    url: `${site}/`,
  })}</script>`;

const sitemap = (site: string): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...LISTED.map(({ address }) => address)].map((address) => `  <url><loc>${site}${address}</loc></url>`).join('\n')}
</urlset>
`;

export function screenFiles(): Plugin {
  const site = process.env.VITE_SITE_URL;
  return {
    name: 'screen-files',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      const start = bundle['index.html'];
      if (start?.type !== 'asset') throw new Error('There is no index.html to make the other pages of');
      const html = String(start.source);
      const write = (file: string, text: string): void => {
        const path = join(dir!, file);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text);
      };
      /** Says which address counts if the site can be reached at several. */
      const at = (address: string, page: string): string =>
        site
          ? page.replace('</head>', `  <link rel="canonical" href="${site}${address}" />\n  </head>`)
          : page;
      write('index.html', site ? at('/', html).replace('</head>', `  ${siteName(site)}\n  </head>`) : html);
      write('404.html', html);
      for (const page of [...LISTED, ...OTHERS])
        write(`${page.address}.html`, at(page.address, fill(html, page)));
      if (!site) return;
      write('sitemap.xml', sitemap(site));
      write('robots.txt', `Sitemap: ${site}/sitemap.xml\n`);
    },
  };
}
