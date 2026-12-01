import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { dismissToast, subscribeToasts, type ToastItem, type ToastKind } from '../lib/toast';

const STYLE: Record<ToastKind, { icon: React.ReactNode; bar: string }> = {
  success: { icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />, bar: 'bg-emerald-500' },
  info: { icon: <Info className="w-5 h-5 text-[#0F62FE]" />, bar: 'bg-[#0F62FE]' },
  warning: { icon: <AlertTriangle className="w-5 h-5 text-amber-500" />, bar: 'bg-amber-500' },
  error: { icon: <XCircle className="w-5 h-5 text-red-500" />, bar: 'bg-red-600' },
};

/** Vùng hiển thị thông báo nổi (toast) dùng chung cho toàn ứng dụng. */
export const Toaster: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    <div
      aria-live="polite"
      className="fixed z-[60] inset-x-3 top-[72px] lg:top-auto lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 flex flex-col gap-2 pointer-events-none"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className="toast-in pointer-events-auto relative overflow-hidden flex items-start gap-3 pl-4 pr-2 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C2A] shadow-lg"
        >
          <span className={`absolute left-0 inset-y-0 w-1 ${STYLE[t.kind].bar}`} />
          <span className="mt-0.5 shrink-0">{STYLE[t.kind].icon}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</div>
            {t.message && <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">{t.message}</div>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Đóng thông báo"
            className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

/** Khung xương (skeleton) hiển thị khi đang tải dữ liệu trạng thái lần đầu. */
export const PageSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Đang tải dữ liệu">
    <div className="space-y-2">
      <div className="skeleton h-8 w-72 max-w-full rounded-lg" />
      <div className="skeleton h-4 w-[28rem] max-w-full rounded" />
    </div>
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="skeleton h-20 rounded-xl" />
      ))}
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="skeleton aspect-video" />
          <div className="p-5 space-y-3">
            <div className="skeleton h-6 w-40 rounded" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
            <div className="skeleton h-11 w-full rounded-xl mt-4" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
