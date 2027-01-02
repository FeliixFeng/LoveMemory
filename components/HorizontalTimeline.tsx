'use client';

import { memo, useRef, useEffect, useMemo, useState } from 'react';
import { Event } from '../lib/types';
import { resolveEventIconId, getIcon3dUrl } from '../lib/utils';

/* ── 几何常量 ───────────────────────────────────────────────
   节点放在固定高度的槽里垂直居中：选中/未选中尺寸变化时，
   下方文字基线不动，避免点一下整行文字往下跳。
   图标严格控制在圆珠直径 ~60%（56px 圈 → 32px 图，40px 圈 → 23px 图）
   并加 overflow-hidden，杜绝宽图（如相机）顶出圆环。
   ──────────────────────────────────────────────────────── */
const SLOT_W = 86;
const SLOT_H = 68;
const GAP = 22;
const PAD_TOP = 10;
const LINE_Y = PAD_TOP + SLOT_H / 2;

const NODE_IDLE = 44;
const NODE_ACTIVE = 60;
const EASE = 'cubic-bezier(0.32, 1.36, 0.56, 1)';

function shortDate(d: string) {
  if (!d) return '';
  const dt = new Date(`${d}T00:00:00`);
  return `${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}`;
}

function getYear(d: string) {
  if (!d) return '';
  return new Date(`${d}T00:00:00`).getFullYear().toString();
}

export const HorizontalTimeline = memo(function HorizontalTimeline({
  events,
  selectedId,
  onSelect,
  scrollRef: externalScrollRef,
}: {
  events: Event[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const [padX, setPadX] = useState(0);
  const sorted = useMemo(
    () => [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [events]
  );

  useEffect(() => {
    if (!outerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setPadX(Math.max(0, Math.floor((entry.contentRect.width - SLOT_W) / 2)));
    });
    ro.observe(outerRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !selectedId || !padX) return;
    const node = el.querySelector<HTMLElement>(`[data-event-id="${selectedId}"]`);
    if (!node) return;
    const target = node.offsetLeft - (el.clientWidth - node.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [selectedId, padX]);

  // Interleave centered year pill dividers when crossing a year boundary
  type TimelineItem = { kind: 'event'; event: Event } | { kind: 'year'; year: string };
  const items: TimelineItem[] = useMemo(() => {
    const result: TimelineItem[] = [];
    let lastYear = '';
    for (const ev of sorted) {
      const y = getYear(ev.date);
      if (y && y !== lastYear && lastYear !== '') {
        result.push({ kind: 'year', year: y });
      }
      lastYear = y;
      result.push({ kind: 'event', event: ev });
    }
    return result;
  }, [sorted]);

  const setScrollRef = (el: HTMLDivElement | null) => {
    (scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    if (externalScrollRef) (externalScrollRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
  };

  const lineLeft = padX + SLOT_W / 2;
  const lineWidth = Math.max(0, (items.length - 1) * (SLOT_W + GAP));

  return (
    <div ref={outerRef} className="w-full relative overflow-hidden">
      <div
        ref={setScrollRef}
        className="flex items-start overflow-x-auto overscroll-x-contain no-scrollbar pt-[10px] pb-1 relative"
        style={{ gap: `${GAP}px`, paddingLeft: `${padX}px`, paddingRight: `${padX}px` }}
      >
        {/* Continuous soft hairline behind nodes */}
        {items.length > 1 && (
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              top: `${LINE_Y}px`,
              left: `${lineLeft}px`,
              width: `${lineWidth}px`,
              height: '1px',
              transform: 'translateY(-0.5px)',
              background:
                'linear-gradient(to right, rgba(173,124,87,0.12), rgba(173,124,87,0.36) 10%, rgba(173,124,87,0.36) 90%, rgba(173,124,87,0.12))',
            }}
          />
        )}

        {items.map((item, i) => {
          if (item.kind === 'year') {
            return (
              <div
                key={`year-${item.year}-${i}`}
                className="shrink-0 relative z-10 flex items-center justify-center"
                style={{ width: `${SLOT_W}px`, height: `${SLOT_H}px` }}
              >
                <span
                  className="px-2.5 py-1 rounded-full bg-white/88 border border-lm-border text-[10px] font-semibold tracking-[0.08em] text-lm-accent-deep tabular-nums shadow-[0_2px_8px_-4px_rgba(61,40,28,0.18)]"
                  style={{ fontFamily: 'var(--lm-font-display)' }}
                >
                  {item.year}
                </span>
              </div>
            );
          }

          const ev = item.event;
          const isSelected = String(ev.id) === selectedId;
          const size = isSelected ? NODE_ACTIVE : NODE_IDLE;
          const imgSize = isSelected ? 34 : 25;

          return (
            <button
              key={ev.id}
              type="button"
              data-event-id={ev.id}
              onClick={() => onSelect(String(ev.id))}
              className="shrink-0 relative z-10 flex flex-col items-center group focus-visible:outline-none"
              style={{ width: `${SLOT_W}px` }}
            >
              <div className="flex items-center justify-center relative" style={{ height: `${SLOT_H}px` }}>
                <div
                  className="rounded-full flex items-center justify-center relative overflow-hidden cursor-pointer group-hover:scale-[1.06]"
                  style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    background: isSelected
                      ? 'linear-gradient(145deg, #FFFFFF 0%, #FAF3EC 100%)'
                      : 'rgba(255,253,250,0.84)',
                    border: isSelected
                      ? '1.5px solid rgba(225,138,156,0.68)'
                      : '1px solid rgba(173,124,87,0.20)',
                    boxShadow: isSelected
                      ? 'inset 0 1px 0 #FFFFFF, 0 8px 18px -6px rgba(212,118,138,0.44), 0 2px 6px rgba(44,36,32,0.08)'
                      : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 6px -2px rgba(61,40,28,0.12)',
                    transition: `width 280ms ${EASE}, height 280ms ${EASE}, box-shadow 260ms ease, transform 200ms ${EASE}`,
                  }}
                >
                  <img
                    src={getIcon3dUrl(resolveEventIconId(ev.icon, ev.title))}
                    alt=""
                    className="object-contain select-none drop-shadow-[0_2px_4px_rgba(44,36,32,0.18)]"
                    style={{
                      width: `${imgSize}px`,
                      height: `${imgSize}px`,
                      transition: `width 280ms ${EASE}, height 280ms ${EASE}`,
                    }}
                    draggable={false}
                  />
                </div>
              </div>

              <span
                className="mt-1 truncate text-center leading-tight max-w-[82px]"
                style={{
                  fontSize: '11px',
                  fontWeight: isSelected ? 600 : 500,
                  color: isSelected ? '#241B16' : 'rgba(92,61,42,0.66)',
                  transition: `color 240ms ${EASE}`,
                }}
              >
                {ev.title || '未命名'}
              </span>
              <span
                className="leading-tight tabular-nums mt-[2px]"
                style={{
                  fontSize: '10px',
                  fontWeight: isSelected ? 600 : 400,
                  color: isSelected ? '#C86A7E' : 'rgba(140,126,116,0.78)',
                  transition: `color 240ms ${EASE}`,
                }}
              >
                {shortDate(ev.date)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});
