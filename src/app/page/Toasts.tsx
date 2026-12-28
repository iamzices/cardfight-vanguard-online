import { useEffect, useRef } from 'react';
import { dismiss, useToasts } from '../state/toasts.ts';
import { Leaving } from '../ui/Leaving.tsx';
import styles from './Toasts.module.css';

/** The short message near the bottom edge, above everything else, dialogs included. Rendered once, by the app. */
export function Toasts() {
  const toast = useToasts((s) => s.toast);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    // Without it, as before Safari 17, messages simply lie on the page.
    if (!toast || !layer?.showPopover) return;
    // Showing it anew puts it in front of dialogs that were opened since.
    if (layer.matches(':popover-open')) layer.hidePopover();
    layer.showPopover();
  }, [toast]);
  return (
    <>
      <div ref={ref} popover="manual" className={styles.toasts}>
        <Leaving>
          {toast && (
            <div key={toast.id} className={styles.toast}>
              {toast.text}
              {toast.action && (
                <button
                  type="button"
                  className={styles.action}
                  onClick={() => {
                    toast.action?.run();
                    dismiss(toast.id);
                  }}
                >
                  {toast.action.label}
                </button>
              )}
            </div>
          )}
        </Leaving>
      </div>
      {/* Screen readers only announce what changes in a place that was there before. */}
      <p className="visually-hidden" role="status">
        {toast?.text}
      </p>
    </>
  );
}
