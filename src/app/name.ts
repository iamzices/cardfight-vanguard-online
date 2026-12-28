/** What the site is called. Only index.html and the manifest, which are no code, say it for themselves. */
export const NAME = 'Cardfight!! Vanguard Online';
/** What the browser tab and search engines call a page. */
export const tabTitle = (page: string): string => `${page} | ${NAME}`;
/** What they call the start page. */
export const START_TITLE = `${NAME} | Free simulator`;
