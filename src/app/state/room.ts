/** The room shared with a friend. Like the match, it outlives the screen that opened it. */
import { create } from 'zustand';
import { hostRoom, joinRoom, lookAt, resumeRoom } from '#match/friends/remote.ts';
import type { Look, Room, RoomState } from '#match/friends/room.ts';
import type { Contestant } from '#match/protocol.ts';
import type { Deck } from './decks.ts';
import { contestant, showMatch, useMatches } from './match.ts';
import { countMatch, usePlayer } from './player.ts';
import { go, here } from './router.ts';
import { useSettings } from './settings.ts';

interface Shared {
  state: RoomState | null;
  /** The deck this player brought, as it was then, whatever becomes of it in another tab. */
  deck: Deck | null;
}
export const useRoom = create<Shared>(() => ({ state: null, deck: null }));

let room: Room | null = null;

/** Follows a room until it is left. Every match in it is shown as soon as it begins. */
function enter(next: Room, deck: Deck | null = null): void {
  // One that has failed is over already. Leaving it would give up the seat that another attempt needs.
  if (room?.state.t !== 'failed') leaveRoom();
  room = next;
  useRoom.setState({ deck });
  next.subscribe((state) => {
    if (room !== next) return;
    useRoom.setState({ state });
    if (state.t === 'waiting') {
      // Its owner has come back through the link. A reload opens the room again here, but not at the invitation.
      const route = here();
      if (route.screen === 'join' && route.code === state.code) go({ screen: 'friend' }, { replace: true });
    }
    if (state.t !== 'ready') return;
    const { match: client, friend } = state;
    const { running } = useMatches.getState();
    if (running?.client === client) {
      useMatches.setState({ running: { ...running, friend } });
      return;
    }
    if (client.fresh) countMatch();
    showMatch({ client, friend, again: () => next.rematch(), end: leaveRoom }, { replace: true });
  });
}

export function leaveRoom(): void {
  const leaving = room;
  room = null;
  useRoom.setState({ state: null, deck: null });
  leaving?.leave();
}

function me(deck: Deck): Contestant {
  usePlayer.getState().set({ lastDeck: deck.id, friendDeck: null });
  return contestant(deck, useSettings.getState().playerName);
}
/** Opens a room, with the rules the player has set for it, and waits for a friend. */
export const invite = (deck: Deck): void => enter(hostRoom(me(deck), useSettings.getState().roomRules), deck);
/** Joins the room a friend has opened. */
export const join = (code: string, deck: Deck): void => enter(joinRoom(code, me(deck)), deck);

interface Invitation {
  code: string | null;
  /** What there is to know of the room, once it is known. */
  look: Look | null;
}
/** The room that the player has been invited to. Before they join, they should know what counts in it. */
export const useInvitation = create<Invitation>(() => ({ code: null, look: null }));

/** Looks at the room with this code. Whatever room this player is in, they stay there. */
export async function consider(code: string): Promise<void> {
  const invitation: Invitation = { code, look: null };
  useInvitation.setState(invitation, true);
  const look = await lookAt(code);
  // They may be considering another one by now.
  if (useInvitation.getState() === invitation) useInvitation.setState({ look });
}

/** Returns to the room this tab was in before the page was reloaded. Says whether there was one. */
export function resume(): boolean {
  const before = resumeRoom();
  if (before) enter(before);
  return before !== null;
}
