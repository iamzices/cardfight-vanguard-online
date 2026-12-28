import { Component, type ReactNode } from 'react';
import { go, href } from '../state/router.ts';
import { Button } from '../ui/Button.tsx';
import { forgetFailures, NotDownloaded } from './download.ts';
import styles from './ErrorBoundary.module.css';
import { Notice } from './Notice.tsx';

interface Props {
  children: ReactNode;
  /** Changing it clears the error, so that moving to another screen always works. */
  resetOn: unknown;
}

/** Catches anything that goes wrong while showing a screen and offers a way back. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }
  override componentDidUpdate(before: Props, { error }: { error: Error | null }) {
    // Not when it is the new screen that has just gone wrong.
    if (error && this.state.error && before.resetOn !== this.props.resetOn) this.reset();
  }

  private reset(): void {
    forgetFailures();
    this.setState({ error: null });
  }

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // A new version may have been put online since this page was opened, and the old files are gone.
    const missing = error instanceof NotDownloaded;
    return (
      <main className={styles.screen}>
        <Notice
          title={missing ? 'This screen could not be loaded' : 'Something went wrong'}
          actions={
            <>
              <Button look="primary" first onClick={() => window.location.reload()}>
                Reload
              </Button>
              <Button
                onClick={() => {
                  // Chrome does not ask again for a file that did not come until the page is loaded again.
                  if (missing) window.location.assign(href({ screen: 'home' }));
                  else {
                    this.reset();
                    go({ screen: 'home' });
                  }
                }}
              >
                Home
              </Button>
            </>
          }
        >
          <p>
            {missing && 'Check your connection, then reload the page. '}
            Your decks and settings are safe in this browser.
          </p>
        </Notice>
      </main>
    );
  }
}
