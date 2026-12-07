"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckIcon } from "@/components/icons";

type Tone = "default" | "success" | "error";
type ToastItem = { id: number; message: string; tone: Tone };

type ToastContextValue = {
  toast: (message: string, tone?: Tone) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);
const noop = () => {};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const toast = useCallback((message: string, tone: Tone = "default") => {
    const id = counter.current + 1;
    counter.current = id;
    setItems((previous) => [...previous.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setItems((previous) => previous.filter((item) => item.id !== id));
    }, 2800);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-8"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`animate-toast pointer-events-auto flex max-w-[92vw] items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium shadow-[var(--shadow-lift)] backdrop-blur ${
              item.tone === "error"
                ? "border-rose/30 bg-rose/10 text-rose"
                : item.tone === "success"
                  ? "border-moss/25 bg-moss text-shell"
                  : "border-line-strong/70 bg-card/95 text-ink"
            }`}
          >
            {item.tone === "success" ? (
              <CheckIcon size={14} />
            ) : (
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  item.tone === "error" ? "bg-rose" : "bg-clay"
                }`}
              />
            )}
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  return context?.toast ?? noop;
}
