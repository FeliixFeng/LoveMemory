'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Overlay } from './ui/Overlay';
import { AlbumIcon, CameraIcon, EditIcon } from './NavIcons';

export function QuickAddSheet({
  isAuthenticated,
  onRequireAuth,
  onOpenCamera,
  onPickFiles,
  onWriteOnly,
  onClose
}: {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onOpenCamera: () => void;
  onPickFiles: (files: File[]) => void;
  onWriteOnly: () => void;
  onClose: () => void;
}) {
  const albumRef = useRef<HTMLInputElement>(null);

  function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    onPickFiles(files);
  }

  function triggerAlbum() {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    albumRef.current?.click();
  }

  function triggerCamera() {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    onOpenCamera();
  }

  return (
    <Overlay
      onClose={onClose}
      layer="modal"
      panelClassName="lm-sheet-paper w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl pt-3 px-5 pb-[calc(env(safe-area-inset-bottom)_+_1.25rem)] sm:pb-5 sm:shadow-2xl"
    >
      <div className="w-9 h-1 bg-[#D8C5B4]/80 rounded-full mx-auto mb-3.5 sm:hidden" />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[18px] font-bold text-lm-ink font-serif-cn">
          记下此刻
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-lm-body/55 hover:text-lm-ink hover:bg-white/75 transition-[color,background-color]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {/* Hidden native album input (no capture attribute so OS never kills PWA for camera) */}
      <input
        ref={albumRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handlePick}
      />

      {/* Primary actions: symmetrical warm stationery cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={triggerCamera}
          className="group flex flex-col items-start gap-2.5 p-4 rounded-2xl bg-white/82 backdrop-blur-md border border-[#E18A9C]/28 hover:border-[#E18A9C]/55 hover:bg-white/96 shadow-[0_6px_18px_-10px_rgba(212,118,138,0.35)] active:scale-[0.97] transition-[transform,border-color,background-color] text-left"
        >
          <span className="lm-blush-pill w-10 h-10 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform">
            <CameraIcon className="w-[19px] h-[19px]" />
          </span>
          <div>
            <div className="text-[14px] font-bold text-lm-ink font-serif-cn leading-tight">拍一张</div>
            <div className="text-[10.5px] text-[#6B584C] mt-0.5">应用内直接拍</div>
          </div>
        </button>

        <button
          type="button"
          onClick={triggerAlbum}
          className="group flex flex-col items-start gap-2.5 p-4 rounded-2xl bg-white/82 backdrop-blur-md border border-white/90 hover:border-lm-accent/45 hover:bg-white/96 shadow-[0_6px_18px_-10px_rgba(61,40,28,0.18)] active:scale-[0.97] transition-[transform,border-color,background-color] text-left"
        >
          <span className="w-10 h-10 rounded-full bg-white/90 border border-lm-accent/22 shadow-[inset_0_1px_0_#fff,0_2px_8px_-3px_rgba(173,124,87,0.25)] flex items-center justify-center text-lm-accent-deep group-hover:scale-105 transition-transform">
            <AlbumIcon className="w-[19px] h-[19px]" />
          </span>
          <div>
            <div className="text-[14px] font-bold text-lm-ink font-serif-cn leading-tight">从相册选</div>
            <div className="text-[10.5px] text-[#6B584C] mt-0.5">多图补录回忆</div>
          </div>
        </button>
      </div>

      {/* Secondary: text-only memory */}
      <button
        type="button"
        onClick={onWriteOnly}
        className="lm-glass-chip mt-3 w-full flex items-center justify-between px-4 py-3 rounded-2xl"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-lm-accent/10 flex items-center justify-center text-lm-accent-deep">
            <EditIcon className="w-3.5 h-3.5" />
          </span>
          <div className="text-left">
            <div className="text-[13px] font-semibold text-lm-ink leading-tight">先写文字回忆</div>
            <div className="text-[10px] text-lm-body/50 mt-0.5">暂不放图，稍后可补充</div>
          </div>
        </div>
        <span aria-hidden className="text-lm-body/40 text-sm">→</span>
      </button>

      {/* Low-frequency shortcuts */}
      <div className="mt-4 pt-3.5 border-t border-lm-line/50 flex items-center justify-center gap-2.5">
        <Link
          href="/wishes"
          onClick={onClose}
          className="lm-glass-chip px-4 py-1.5 rounded-full text-[11px] font-medium text-lm-body/75 hover:text-lm-accent-deep"
        >
          许个愿
        </Link>
        <Link
          href="/capsule"
          onClick={onClose}
          className="lm-glass-chip px-4 py-1.5 rounded-full text-[11px] font-medium text-lm-body/75 hover:text-lm-accent-deep"
        >
          写时间胶囊
        </Link>
      </div>
    </Overlay>
  );
}
