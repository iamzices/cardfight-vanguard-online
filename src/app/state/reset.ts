import { attempt } from './keep.ts';
import { endMatch, useMatches } from './match.ts';
import { leaveRoom } from './room.ts';
import { go } from './router.ts';

/** Forgets everything this browser knows about the player, then starts afresh. */
export function resetEverything(): void {
  for (const store of [() => localStorage, () => sessionStorage])
    attempt(() => {
      for (const key of Object.keys(store())) if (key.startsWith('vanguard.')) store().removeItem(key);
    });
  useMatches.setState({ unfinished: false });
  endMatch();
  leaveRoom();
  // By then the screens know that nothing is at stake any more, and the browser does not ask before it reloads.
  setTimeout(() => {
    go({ screen: 'home' }, { replace: true });
    window.location.reload();
  });
}
