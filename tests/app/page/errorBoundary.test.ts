import type { ReactElement } from 'react';
import { expect, test, vi } from 'vitest';
import { NotDownloaded } from '#app/page/download.ts';

test('only a file that did not come is blamed on the connection', async () => {
  const matchMedia = () => ({ matches: false });
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { matchMedia, location: { pathname: '/', search: '' } }),
  );
  const { ErrorBoundary } = await import('#app/page/ErrorBoundary.tsx');
  /** The title of what is shown in place of a screen that has failed with this error. */
  const titleFor = (error: Error): string => {
    const boundary = new ErrorBoundary({ children: null, resetOn: null });
    boundary.state = ErrorBoundary.getDerivedStateFromError(error);
    const shown = boundary.render() as ReactElement<{ children: ReactElement<{ title: string }> }>;
    return shown.props.children.props.title;
  };
  expect(titleFor(new NotDownloaded('…'))).toBe('This screen could not be loaded');
  expect(titleFor(new TypeError("Cannot read properties of undefined (reading 'loaded')"))).toBe(
    'Something went wrong',
  );
});
