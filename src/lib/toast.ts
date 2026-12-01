export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

type Listener = (items: ToastItem[]) => void;

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const recent = new Map<string, number>();

function emit() {
  for (const l of listeners) l(items);
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: number): void {
  items = items.filter((t) => t.id !== id);
  emit();
}

/** Hiển thị một thông báo nổi. Thông báo trùng nội dung trong 1,5 giây sẽ được gộp. */
export function showToast(kind: ToastKind, title: string, message?: string): void {
  const key = `${kind}|${title}|${message ?? ''}`;
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < 1500) return;
  recent.set(key, now);

  const id = nextId++;
  items = [...items.slice(-3), { id, kind, title, message }];
  emit();
  const ttl = kind === 'error' ? 6000 : kind === 'warning' ? 5000 : 3200;
  window.setTimeout(() => dismissToast(id), ttl);
}

export const toast = {
  success: (title: string, message?: string) => showToast('success', title, message),
  info: (title: string, message?: string) => showToast('info', title, message),
  warning: (title: string, message?: string) => showToast('warning', title, message),
  error: (title: string, message?: string) => showToast('error', title, message),
};
