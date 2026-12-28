/** Screens as downloads of their own. */
import { type ComponentType, createElement, lazy } from 'react';

/** A file of the site did not come: the connection is gone, or a new version of the site has taken its place. */
export class NotDownloaded extends Error {}

const downloads: (() => Promise<unknown>)[] = [];
/** What to do before the screens that did not come can be asked for once more. */
const failed = new Set<() => void>();

/** A screen that is fetched when it is needed for the first time, if `downloadAll` has not done so already. */
export function screen<P extends object>(fetch: () => Promise<ComponentType<P>>): ComponentType<P> {
  downloads.push(fetch);
  const wanted = (): ComponentType<P> =>
    lazy(async () => {
      try {
        return { default: await fetch() };
      } catch (cause) {
        failed.add(renew);
        throw new NotDownloaded('A screen could not be fetched', { cause });
      }
    });
  let Screen = wanted();
  const renew = (): void => {
    Screen = wanted();
  };
  return (props) => createElement(Screen, props);
}

/** React remembers for good that a screen did not come. After this it is asked for again when it is needed. */
export function forgetFailures(): void {
  for (const renew of failed) renew();
  failed.clear();
}

/** Fetches every screen, so that moving to it is instant. One that does not come is tried again when it is needed. */
export function downloadAll(): void {
  for (const fetch of downloads) fetch().catch(() => {});
}
