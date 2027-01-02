'use client';

import { useMemo, useRef, useState } from 'react';
import type { Event, Photo } from '../lib/types';
import { getIcon3dUrl, resolveEventIconId } from '../lib/utils';
import { resolveEventCoverUrls } from '../lib/image';
import { getMoodPalette } from '../lib/mood-palette';
import { SafeImage } from './SafeImage';
import { CameraIcon, ChevronRightIcon } from './NavIcons';

function mod(n: number, m: number) {
  return m <= 0 ? 0 : ((n % m) + m) % m;
}

function formatStamp(d: string) {
  if (!d) return { year: '----', md: '--·--' };
  const [y, m, day] = d.slice(0, 10).split('-');
  return { year: y || '----', md: `${m || '--'}·${day || '--'}` };
}

/* 可拖甩拍立得叠卡主舞台（一横一竖双叠卡之「横」）：
   - 顶部和纸胶带是独立按钮：点击直接切换下一个事件（重点方便桌面端鼠标操作）
   - 照片区与卡片空白处只负责左右拖甩翻页，不再单击误触打开详情
   - 仅右下角「轻点展开 ›」小胶囊打开 EventDetail 抽屉 */
export function PolaroidDeck({
  events,
  photos,
  selectedId,
  onSelect,
  onOpenDetail,
  onAddPhoto,
}: {
  events: Event[];
  photos: Photo[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onAddPhoto?: () => void;
}) {
  const sorted = useMemo(
    () => [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [events]
  );

  const currentIdx = useMemo(() => {
    if (!sorted.length) return 0;
    const found = sorted.findIndex(e => String(e.id) === selectedId);
    return found >= 0 ? found : 0;
  }, [sorted, selectedId]);

  const photosByEvent = useMemo(() => {
    const map = new Map<string, Photo[]>();
    for (const p of photos) {
      if (!p.eventId) continue;
      const list = map.get(p.eventId) || [];
      list.push(p);
      map.set(p.eventId, list);
    }
    return map;
  }, [photos]);

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flyDir, setFlyDir] = useState<number | null>(null);
  const startRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const busyRef = useRef(false);

  if (sorted.length === 0) return null;

  const progress = Math.min(1, Math.abs(dragX) / 140);

  function triggerFlip(dir: number) {
    if (busyRef.current || sorted.length <= 1) return;
    busyRef.current = true;
    setIsDragging(false);
    setFlyDir(dir);
    setTimeout(() => {
      const nextIdx = mod(currentIdx + (dir < 0 ? 1 : -1), sorted.length);
      onSelect(String(sorted[nextIdx].id));
      setFlyDir(null);
      setDragX(0);
      busyRef.current = false;
    }, 230);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (busyRef.current) return;
    // Ignore clicks on buttons (washi tape next, expand pill, add photo)
    if ((e.target as HTMLElement).closest('button')) return;
    startRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    setIsDragging(false);
    setDragX(0);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (!isDragging) {
      // Wait for clear horizontal intent before capturing drag
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        startRef.current = null;
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        setIsDragging(true);
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
      } else {
        return;
      }
    }
    setDragX(dx);
  }

  function handlePointerEnd() {
    if (!startRef.current) return;
    const elapsed = Math.max(16, performance.now() - startRef.current.t);
    const velocity = Math.abs(dragX) / elapsed;
    const dx = dragX;
    startRef.current = null;
    setIsDragging(false);

    if (sorted.length > 1 && (Math.abs(dx) > 64 || velocity > 0.45)) {
      triggerFlip(dx < 0 ? -1 : 1);
    } else {
      setDragX(0);
    }
  }

  const stackOffsets = sorted.length >= 3 ? [2, 1, 0] : sorted.length === 2 ? [1, 0] : [0];

  return (
    <div className="relative w-full max-w-[356px] md:max-w-[408px] lg:max-w-[452px] mx-auto select-none">
      <div
        className="relative h-[clamp(278px,43dvh,350px)] md:h-[396px] lg:h-[432px]"
        style={{ touchAction: 'pan-y' }}
      >
        {stackOffsets.map(offset => {
          const idx = mod(currentIdx + offset, sorted.length);
          const ev = sorted[idx];
          const isTop = offset === 0;
          const evPhotos = photosByEvent.get(String(ev.id)) || [];
          const { thumbSrc, fallbackSrc } = resolveEventCoverUrls(ev, evPhotos);
          const iconId = resolveEventIconId(ev.icon, ev.title);
          const palette = getMoodPalette(iconId);
          const stamp = formatStamp(ev.date);
          const frameNo = sorted.length - idx;

          let transform = '';
          let opacity = 1;
          let transition = 'transform 400ms cubic-bezier(0.32, 1.32, 0.56, 1), opacity 260ms ease';

          if (isTop) {
            if (flyDir !== null) {
              transform = `translate3d(${flyDir * 400}px, 16px, 0) rotate(${flyDir * 17}deg)`;
              opacity = 0;
              transition = 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
            } else if (isDragging) {
              const rot = -1.2 + dragX * 0.052;
              transform = `translate3d(${dragX}px, ${Math.abs(dragX) * 0.055}px, 0) rotate(${rot}deg)`;
              opacity = Math.max(0.45, 1 - Math.abs(dragX) / 430);
              transition = 'none';
            } else {
              transform = 'translate3d(0, 0, 0) rotate(-1.2deg) scale(1)';
            }
          } else if (offset === 1) {
            const p = flyDir !== null ? 1 : progress;
            const tx = 13 * (1 - p);
            const ty = 10 * (1 - p);
            const rot = 4.2 * (1 - p) - 1.2 * p;
            const sc = 0.95 + 0.05 * p;
            transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
            opacity = 0.88 + 0.12 * p;
          } else {
            const p = flyDir !== null ? 1 : progress;
            const tx = -11 + 24 * p;
            const ty = 16 - 6 * p;
            const rot = -4.8 + 9 * p;
            const sc = 0.90 + 0.05 * p;
            transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
            opacity = 0.56 + 0.32 * p;
          }

          return (
            <div
              key={`${ev.id}-${offset}`}
              onPointerDown={isTop ? handlePointerDown : undefined}
              onPointerMove={isTop ? handlePointerMove : undefined}
              onPointerUp={isTop ? handlePointerEnd : undefined}
              onPointerCancel={isTop ? handlePointerEnd : undefined}
              className={`lm-polaroid-card absolute inset-x-1.5 top-3 bottom-1 flex flex-col ${
                isTop ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'pointer-events-none'
              }`}
              style={{
                zIndex: 10 - offset,
                transform,
                opacity,
                transition,
                transformOrigin: '50% 82%',
              }}
            >
              {/* Top washi tape: clickable next-event trigger (especially handy on desktop) */}
              {isTop && sorted.length > 1 ? (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    triggerFlip(-1);
                  }}
                  aria-label="切换下一个事件"
                  title="点击切换下一张"
                  className="lm-washi-btn absolute -top-[18px] left-1/2 -translate-x-1/2 w-[104px] h-[36px] z-20 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/55 rounded-md"
                >
                  <span aria-hidden className="lm-washi-tape !top-[6px]" />
                </button>
              ) : (
                <span aria-hidden className="lm-washi-tape" />
              )}

              {/* Recessed photo well */}
              <div className="lm-photo-well relative flex-1 min-h-0 w-full">
                {thumbSrc ? (
                  <SafeImage
                    src={thumbSrc}
                    fallbackSrc={fallbackSrc}
                    alt={ev.title || '回忆照片'}
                    fill
                    sizes="(max-width: 767px) 88vw, 460px"
                    className="object-cover"
                    draggable={false}
                    priority={isTop}
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center gap-2"
                    style={{ background: palette.tint }}
                  >
                    <img
                      src={getIcon3dUrl(iconId)}
                      alt=""
                      className="w-16 h-16 object-contain drop-shadow-[0_6px_14px_rgba(61,40,28,0.18)]"
                      draggable={false}
                    />
                    {isTop && onAddPhoto && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onAddPhoto();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/85 border border-lm-border text-[11px] text-lm-body shadow-xs cursor-pointer"
                      >
                        <CameraIcon className="w-3 h-3" />
                        <span>添张照片</span>
                      </button>
                    )}
                  </div>
                )}

                {thumbSrc && (
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/32 to-transparent pointer-events-none"
                  />
                )}

                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-white text-[10px] font-mono tracking-wider tabular-nums">
                  NO.{String(frameNo).padStart(2, '0')}
                </span>
                {(ev.location || evPhotos.length > 0) && (
                  <span className="absolute top-2.5 right-2.5 max-w-[58%] truncate px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-white text-[10px] tabular-nums">
                    {[ev.location, evPhotos.length > 0 ? `${evPhotos.length} 张` : ''].filter(Boolean).join(' · ')}
                  </span>
                )}

                {/* Compact bottom-right pill button opens EventDetail (prevents accidental scroll taps) */}
                {isTop && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onOpenDetail(String(ev.id));
                    }}
                    className="lm-expand-pill absolute bottom-2 right-2 inline-flex items-center gap-0.5 text-[9.5px] font-medium tracking-[0.02em] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/55"
                  >
                    <span>展开</span>
                    <ChevronRightIcon className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>

              {/* Bottom caption row */}
              <div className="pt-2.5 px-0.5 flex items-center justify-between gap-2.5 shrink-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <img
                      src={getIcon3dUrl(iconId)}
                      alt=""
                      className="w-5 h-5 object-contain shrink-0 drop-shadow-[0_1px_2px_rgba(44,36,32,0.16)]"
                      draggable={false}
                    />
                    <h3 className="text-[17px] md:text-[19px] font-bold text-lm-ink-strong truncate font-serif-cn leading-tight">
                      {ev.title || '未命名回忆'}
                    </h3>
                  </div>
                  {ev.desc ? (
                    <p className="text-[11px] md:text-[11.5px] text-[#5C4436] truncate mt-0.5">
                      {ev.desc}
                    </p>
                  ) : (
                    <p className="text-[10.5px] text-[#6B584C] mt-0.5">
                      {ev.location || '点右下角展开回忆'}
                    </p>
                  )}
                </div>

                {/* Circular editorial postmark stamp */}
                <div aria-hidden className="lm-postmark shrink-0">
                  <span className="text-[8px] opacity-85 tabular-nums">{stamp.year}</span>
                  <span className="text-[10px] font-bold tabular-nums">{stamp.md}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
