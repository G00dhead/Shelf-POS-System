import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, X } from './icons';

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone?: 'ok' | 'error';
}

interface UseToastStackOptions {
  duration?: number;
  maxToasts?: number;
}

export function useToastStack(options: UseToastStackOptions = {}) {
  const { duration = 3000, maxToasts = 5 } = options;
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: 'ok' | 'error' = 'ok') => {
      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;

      setToasts((prev) => {
        const next = [{ id, title, detail, tone }, ...prev];
        // Clean up timers for any evicted toasts
        if (next.length > maxToasts) {
          next.slice(maxToasts).forEach((evicted) => {
            const t = timersRef.current.get(evicted.id);
            if (t) {
              clearTimeout(t);
              timersRef.current.delete(evicted.id);
            }
          });
        }
        return next.slice(0, maxToasts);
      });

      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast, duration, maxToasts]
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  return { toasts, pushToast, dismissToast };
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  positionClass?: string;
}

const MAX_VISIBLE_BEHIND = 3;

export const ToastStack: React.FC<ToastStackProps> = ({
  toasts,
  onDismiss,
  positionClass = 'absolute bottom-4 left-1/2 -translate-x-1/2'
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Reset expanded state when stack empties
  useEffect(() => {
    if (toasts.length === 0) {
      setIsExpanded(false);
    }
  }, [toasts.length]);

  if (toasts.length === 0) return null;

  return (
    <div
      className={`${positionClass} z-40 w-[min(360px,calc(100vw-2rem))] pointer-events-none`}
      aria-live="polite"
      aria-atomic="false"
    >
      <div
        className="relative w-full pointer-events-auto"
        style={{
          height: isExpanded ? `${toasts.length * 68}px` : `${58 + Math.min(toasts.length - 1, 2) * 10}px`
        }}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast, index) => {
            const isVisibleInDeck = index < MAX_VISIBLE_BEHIND;
            const collapsedY = -Math.min(index, MAX_VISIBLE_BEHIND - 1) * 10;
            const collapsedScale = 1 - Math.min(index, MAX_VISIBLE_BEHIND - 1) * 0.055;
            const collapsedOpacity = isVisibleInDeck ? Math.max(0.55, 1 - index * 0.2) : 0;

            const expandedY = -index * 66;
            const isError = toast.tone === 'error';

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{
                  opacity: isExpanded ? 1 : collapsedOpacity,
                  y: isExpanded ? expandedY : collapsedY,
                  scale: isExpanded ? 1 : collapsedScale
                }}
                exit={{ opacity: 0, y: 14, scale: 0.94 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 32,
                  mass: 0.8
                }}
                style={{
                  zIndex: toasts.length - index
                }}
                className={`absolute inset-x-0 bottom-0 origin-bottom px-4 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 select-none ${
                  isError
                    ? 'bg-[#111110] text-[#F5F1E8] border-[#7F1D1D]'
                    : 'bg-[#111110] text-[#F5F1E8] border-[#38342C]'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    isError
                      ? 'bg-[#7F1D1D]/50 text-[#FCA5A5]'
                      : 'bg-[#F5F1E8]/15 text-[#F5F1E8]'
                  }`}
                >
                  {isError ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-bold leading-tight truncate">
                    {toast.title}
                  </div>
                  {toast.detail && (
                    <div className="text-[12px] text-[#C8C0AE] tabular-nums leading-tight mt-0.5 truncate">
                      {toast.detail}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  className="w-6 h-6 rounded-lg text-[#A39B8A] hover:text-[#F5F1E8] hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
