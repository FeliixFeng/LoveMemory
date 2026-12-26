'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Overlay } from './ui/Overlay';
import { AlbumIcon, CameraIcon } from './NavIcons';

export function QuickAddSheet({
  isAuthenticated,
  onRequireAuth,
  onPickFiles,
  onWriteOnly,
  onClose
}: {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onPickFiles: (files: File[]) => void;
  onWriteOnly: () => void;
  onClose: () => void;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    onPickFiles(files);
  }

  function triggerInput(ref: React.RefObject<HTMLInputElement | null>) {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    ref.current?.click();
  }

  return (
    <Overlay
      onClose={onClose}
      layer="modal"
      panelClassName="w-full sm:max-w-sm bg-lm-bg rounded-t-3xl sm:rounded-3xl pt-3 px-5 pb-[calc(env(safe-area-inset-bottom)_+_1.25rem)] sm:pb-5 sm:shadow-2xl"
    >
      <div className="w-10 h-1 bg-lm-line rounded-full mx-auto mb-4 sm:hidden" />

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="flex items-center gap-2">
            <span aria-hidden className="w-4 h-px bg-lm-accent/60" />
            <span className="text-[9px] tracking-[0.3em] uppercase text-lm-accent font-display">
              RECORD
            </span>
          </span>
          <h3 className="mt-1 text-[17px] font-bold text-lm-ink font-serif-cn">
            记下此刻
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-lm-body/50 hover:text-lm-ink hover:bg-white/70 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {/* Hidden native inputs (synchronously clicked so iOS opens camera reliably) */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handlePick}
      />
      <input
        ref={albumRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handlePick}
      />

      {/* Primary actions: Photo-first */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => triggerInput(cameraRef)}
          className="group flex flex-col items-start gap-2.5 p-4 rounded-2xl bg-gradient-to-br from-lm-accent/18 via-lm-accent/10 to-white/75 border border-lm-accent/30 hover:border-lm-accent/55 active:scale-[0.98] transition-all text-left"
        >
          <span className="w-10 h-10 rounded-full bg-white/90 shadow-xs flex items-center justify-center text-lm-accent-deep group-hover:scale-105 transition-transform">
            <CameraIcon className="w-5 h-5" />
          </span>
          <div>
            <div className="text-[14px] font-bold text-lm-ink font-serif-cn leading-tight">拍一张</div>
            <div className="text-[10.5px] text-lm-body/55 mt-0.5">随手定格此刻</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => triggerInput(albumRef)}
          className="group flex flex-col items-start gap-2.5 p-4 rounded-2xl bg-white/75 border border-lm-line/60 hover:border-lm-accent/45 hover:bg-white active:scale-[0.98] transition-all text-left"
        >
          <span className="w-10 h-10 rounded-full bg-lm-accent/10 flex items-center justify-center text-lm-accent-deep group-hover:scale-105 transition-transform">
            <AlbumIcon className="w-5 h-5" />
          </span>
          <div>
            <div className="text-[14px] font-bold text-lm-ink font-serif-cn leading-tight">从相册选</div>
            <div className="text-[10.5px] text-lm-body/55 mt-0.5">多图补录回忆</div>
          </div>
        </button>
      </div>

      {/* Secondary: text-only memory */}
      <button
        type="button"
        onClick={onWriteOnly}
        className="mt-3 w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/55 border border-lm-line/50 hover:bg-white hover:border-lm-accent/35 active:scale-[0.99] transition-all"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-lm-line/35 flex items-center justify-center text-xs text-lm-ink/70">
            ✎
          </span>
          <div className="text-left">
            <div className="text-[13px] font-semibold text-lm-ink leading-tight">先写文字回忆</div>
            <div className="text-[10px] text-lm-body/45 mt-0.5">暂不放图，稍后可补充</div>
          </div>
        </div>
        <span className="text-lm-body/35 text-sm">→</span>
      </button>

      {/* Low-frequency shortcuts */}
      <div className="mt-4 pt-3.5 border-t border-lm-line/40 flex items-center justify-center gap-2.5">
        <Link
          href="/wishes"
          onClick={onClose}
          className="px-3.5 py-1.5 rounded-full bg-white/60 border border-lm-line/50 text-[11px] text-lm-body/70 hover:text-lm-accent-deep hover:border-lm-accent/35 transition-colors"
        >
          许个愿
        </Link>
        <Link
          href="/capsule"
          onClick={onClose}
          className="px-3.5 py-1.5 rounded-full bg-white/60 border border-lm-line/50 text-[11px] text-lm-body/70 hover:text-lm-accent-deep hover:border-lm-accent/35 transition-colors"
        >
          写时间胶囊
        </Link>
      </div>
    </Overlay>
  );
}
