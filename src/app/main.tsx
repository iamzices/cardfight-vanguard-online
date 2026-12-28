/** Starts the site. */
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { continueMatch } from './state/match.ts';
import { resume } from './state/room.ts';
import { go, here, startRouter } from './state/router.ts';
import { startArrows } from './ui/arrows.ts';
import { startFocus } from './ui/focus.ts';

startRouter();
startFocus();
startArrows();
// A reload during a match goes on with it: with a friend's if this tab has a seat, otherwise with its own. Only an
// invitation is more important.
const { screen } = here();
if (screen !== 'join' && resume()) {
  // The settings may have been open, or the question whether to leave.
  if (screen !== 'match') go({ screen: 'friend' }, { replace: true });
} else if (screen === 'match') continueMatch({ replace: true });
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
