import { create } from 'zustand';

/** A short message at the lower edge that goes away by itself. */
interface Toast {
  id: number;
  text: string;
  /** Offered for a few seconds, usually to take back what just happened. */
  action?: { label: string; run: () => void };
}

export const useToasts = create<{ toast: Toast | null }>(() => ({ toast: null }));

let next = 1;

/** Says briefly that something happened. A new message replaces the one before it. Returns its id, for `dismiss`. */
export function toast(text: string, action?: Toast['action']): number {
  const id = next++;
  useToasts.setState({ toast: { id, text, action } });
  setTimeout(() => dismiss(id), action ? 7000 : 3500);
  return id;
}
export const dismiss = (id: number): void =>
  useToasts.setState(({ toast }) => ({ toast: toast?.id === id ? null : toast }));
