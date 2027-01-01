'use client';

import { Z_LAYER } from './ui/Overlay';

export function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 left-1/2 -translate-x-1/2 bg-lm-ink text-amber-50 text-xs px-4 py-2 rounded-full shadow-lg animate-[fadeIn_0.2s_cubic-bezier(0.22,1,0.36,1)]"
      style={{ zIndex: Z_LAYER.toast }}
    >
      {message}
    </div>
  );
}
