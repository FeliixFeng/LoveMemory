'use client';

import { memo, useRef, useEffect, useMemo, useState } from 'react';
import { Event } from '../lib/types';
import { resolveEventIconId, getIcon3dUrl } from '../lib/utils';

const SLOT_W = 84;
const SLOT_H = 66;
const GAP = 20;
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
  const [isDesktop, setIsDesktop] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const sorted = useMemo(
    () => [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [events]
  );

  useEffect(() => {
    if (!outerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      const desk = typeof window !== 'undefined' ? window.innerWidth >= 768 : w >= 700;
      setIsDesktop(desk);
      // Desktop: left-aligned filling the wide bottom bar; Mobile: centered symmetric track
      setPadX(desk ? 16 : Math.max(0, Math.floor((w - SLOT_W) / 2)));
    });
    ro.observe(outerRef.current);
    return () => ro.disconnect();
  }, []);

  // Track scroll position for subtle edge fade masks
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    function updateEdges() {
      if (!el) return;
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }
    updateEdges();
    el.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateEdges);
      window.removeEventListener('resize', updateEdges);
    };
  }, [padX, isDesktop, sorted.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !selectedId) return;
    const node = el.querySelector<HTMLElement>(`[data-event-id="${selectedId}"]`);
    if (!node) return;
    if (isDesktop) {
      // Desktop: gently scroll into view only if partially out of bounds
      const left = node.offsetLeft - 24;
      const right = node.offsetLeft + node.offsetWidth + 24;
      if (left < el.scrollLeft) {
        el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      } else if (right > el.scrollLeft + el.clientWidth) {
        el.scrollTo({ left: Math.max(0, right - el.clientWidth), behavior: 'smooth' });
      }
    } else if (padX) {
      const target = node.offsetLeft - (el.clientWidth - node.offsetWidth) / 2;
      el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    }
  }, [selectedId, padX, isDesktop]);

  type TimelineItem =
    | { kind: 'void' }
    | { kind: 'event'; event: Event }
    | { kind: 'year'; year: string };

  const items: TimelineItem[] = useMemo(() => {
    const result: TimelineItem[] = [];
    // Mobile: add a soft void placeholder node on the left for visual symmetry around the latest event
    if (!isDesktop) {
      result.push({ kind: 'void' });
    }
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
  }, [sorted, isDesktop]);

  const setScrollRef = (el: HTMLDivElement | null) => {
    (scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    if (externalScrollRef) (externalScrollRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
  };

  const lineLeft = padX + SLOT_W / 2;
  const lineWidth = Math.max(0, (items.length - 1) * (SLOT_W + GAP));

  const maskImage =
    canScrollLeft && canScrollRight
      ? 'linear-gradient(to right, transparent 0%, #000 32px, #000 calc(100% - 40px), transparent 100%)'
      : canScrollRight
      ? 'linear-gradient(to right, #000 0%, #000 calc(100% - 44px), transparent 100%)'
      : canScrollLeft
      ? 'linear-gradient(to right, transparent 0%, #000 36px, #000 100%)'
      : undefined;

  return (
    <div ref={outerRef} className="w-full relative overflow-hidden">
      <div
        ref={setScrollRef}
        className="flex items-start overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar pt-[10px] pb-1 relative"
        style={{
          gap: `${GAP}px`,
          paddingLeft: `${padX}px`,
          paddingRight: `${isDesktop ? 28 : padX}px`,
          maskImage,
          WebkitMaskImage: maskImage,
          overflowAnchor: 'none',
          contain: 'layout style',
        }}
      >
        {/* Continuous soft hairline behind orbs */}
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
                'linear-gradient(to right, rgba(173,124,87,0.16), rgba(173,124,87,0.38) 12%, rgba(173,124,87,0.38) 88%, rgba(173,124,87,0.16))',
            }}
          />
        )}

        {items.map((item, i) => {
          if (item.kind === 'void') {
            return (
              <div
                key="void-start"
                aria-hidden
                className="shrink-0 relative z-10 flex flex-col items-center opacity-70"
                style={{ width: `${SLOT_W}px` }}
              >
                <div className="flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <div
                    className="w-[36px] h-[36px] rounded-full flex items-center justify-center border border-dashed border-lm-accent/45"
                    style={{
                      background: 'rgba(255,255,255,0.34)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                    }}
                  >
                    <span className="text-[13px] text-lm-accent-deep/70 leading-none select-none">✦</span>
                  </div>
                </div>
                <span className="mt-1 text-[10px] text-[#7A6659]/80 leading-tight">未完待续</span>
              </div>
            );
          }

          if (item.kind === 'year') {
            return (
              <div
                key={`year-${item.year}-${i}`}
                className="shrink-0 relative z-10 flex items-center justify-center"
                style={{ width: `${SLOT_W}px`, height: `${SLOT_H}px` }}
              >
                <span
                  className="px-2.5 py-1 rounded-full bg-white/62 backdrop-blur-md border border-white/80 text-[10.5px] font-semibold tracking-[0.08em] text-[#7A543E] tabular-nums shadow-[0_2px_8px_-4px_rgba(61,40,28,0.18)]"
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
              style={{ width: `${SLOT_W}px`, height: `${SLOT_H + 38}px` }}
            >
              <div className="flex items-center justify-center relative" style={{ height: `${SLOT_H}px` }}>
                {isSelected && (
                  <span
                    aria-hidden
                    className="absolute rounded-full pointer-events-none"
                    style={{
                      width: `${NODE_ACTIVE + 12}px`,
                      height: `${NODE_ACTIVE + 12}px`,
                      background: 'radial-gradient(circle, rgba(225,138,156,0.28) 0%, rgba(225,138,156,0) 70%)',
                      animation: 'lm-breathe 3.2s ease-in-out infinite',
                    }}
                  />
                )}
                <div
                  className={`${isSelected ? 'lm-glass-orb-active' : 'lm-glass-orb'} rounded-full flex items-center justify-center relative overflow-hidden cursor-pointer group-hover:scale-[1.06]`}
                  style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    transition: `width 280ms ${EASE}, height 280ms ${EASE}, box-shadow 260ms ease, transform 200ms ${EASE}`,
                  }}
                >
                  <img
                    src={getIcon3dUrl(resolveEventIconId(ev.icon, ev.title))}
                    alt=""
                    className="object-contain select-none drop-shadow-[0_2px_5px_rgba(44,36,32,0.20)]"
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
                className="mt-1 truncate text-center leading-tight max-w-[80px]"
                style={{
                  fontSize: '11px',
                  fontWeight: isSelected ? 600 : 500,
                  color: isSelected ? '#241B16' : '#5C4436',
                  transition: `color 240ms ${EASE}`,
                }}
              >
                {ev.title || '未命名'}
              </span>
              <span
                className="leading-tight tabular-nums mt-[2px]"
                style={{
                  fontSize: '10px',
                  fontWeight: isSelected ? 600 : 500,
                  color: isSelected ? '#C25B72' : '#735E52',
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
