import { actionLabel, QUIET_ACTIONS } from './labels';
import { toast } from './toast';

let memToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memToken = token;
}

export function getAuthToken(): string | null {
  return memToken;
}

export function triggerHaptic(pattern: number | number[] = 18): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

export interface ApiOptions extends RequestInit {
  /** Không hiển thị thông báo nổi cho lệnh điều khiển (dùng cho lệnh gửi liên tục). */
  quiet?: boolean;
}

function readCommandAction(url: string, options: ApiOptions): string | null {
  if (url !== '/api/commands' || (options.method || 'GET').toUpperCase() !== 'POST') return null;
  try {
    const body = JSON.parse(String(options.body || '{}')) as { action?: unknown };
    return typeof body.action === 'string' ? body.action : null;
  } catch {
    return null;
  }
}

function notifyCommand(action: string, ok: boolean, detail?: string): void {
  if (ok) {
    if (action === 'emergency_stop') {
      toast.warning('Đã dừng khẩn cấp', 'Thiết bị đã dừng an toàn, tốc độ và động cơ đã về 0.');
    } else {
      toast.success(`${actionLabel(action)} thành công`, 'Thiết bị đã phản hồi: Hoàn thành.');
    }
  } else {
    toast.error(`${actionLabel(action)} thất bại`, detail);
  }
}

export async function apiFetch<T>(url: string, opts: ApiOptions = {}): Promise<T> {
  const { quiet, ...options } = opts;
  const commandAction = readCommandAction(url, options);
  const shouldNotify = Boolean(commandAction) && !quiet && !QUIET_ACTIONS.has(commandAction as string);
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memToken}`);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    const msg = 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.';
    if (shouldNotify) notifyCommand(commandAction as string, false, msg);
    throw new Error(msg);
  }

  const text = await res.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(
        res.ok
          ? 'Phản hồi từ máy chủ không đúng định dạng JSON.'
          : `Lỗi kết nối máy chủ (${res.status}). Vui lòng thử lại.`
      );
    }
  }

  if (!res.ok) {
    const errMsg = parsed && typeof parsed.error === 'string' ? parsed.error : `Yêu cầu thất bại (${res.status})`;
    if (shouldNotify) notifyCommand(commandAction as string, false, errMsg);
    throw new Error(errMsg);
  }

  if (shouldNotify) notifyCommand(commandAction as string, true);

  return (parsed ?? {}) as T;
}
