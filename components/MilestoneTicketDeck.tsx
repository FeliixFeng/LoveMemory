'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Capsule, Countdown, Wish } from '../lib/types';
import { findNearestMilestone, localTodayStr } from '../lib/flashback';

export type TicketItem = {
  id: string;
  tag: string;
  label: string;
  dateLabel: string;
  daysLeft: number;
  rightText?: string;
  rightSub?: string;
  pct: number;
  accent: string;
  tint: string;
};

const TICKET_THEMES = [
  { accent: '#E18A9C', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FDF2F5 100%)' },
  { accent: '#D9926E', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FCF2EB 100%)' },
  { accent: '#9E8EC4', tint: 'linear-gradient(155deg, #FFFDFB 0%, #F4F1FA 100%)' },
  { accent: '#7EA58B', tint: 'linear-gradient(155deg, #FFFDFB 0%, #F2F7F3 100%)' },
  { accent: '#C79C66', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FBF4E9 100%)' },
];

function mod(n: number, m: number) {
  return m <= 0 ? 0 : ((n % m) + m) % m;
}

/* 仅用于右上角「倒计时叠卡」，严格联动设置里的 countdowns */
export function buildCountdownTickets(countdowns: Countdown[]): TicketItem[] {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const list: TicketItem[] = [];
  countdowns.forEach((c, i) => {
    if (!c.date) return;
    const t = new Date(`${c.date}T00:00:00`);
    let next = new Date(now.getFullYear(), t.getMonth(), t.getDate());
    if (next.getTime() < now.getTime()) next.setFullYear(next.getFullYear() + 1);
    const daysLeft = Math.ceil((next.getTime() - now.getTime()) / 86400000);
    const pct = Math.max(6, Math.min(100, Math.round(((365 - daysLeft) / 365) * 100)));
    const dateLabel = `${next.getFullYear()}.${String(next.getMonth() + 1).padStart(2, '0')}.${String(next.getDate()).padStart(2, '0')}`;
    list.push({
      id: `cd-${i}-${c.label}`,
      tag: '倒计时',
      label: c.label || '倒计时',
      dateLabel,
      daysLeft,
      pct,
      ...TICKET_THEMES[i % TICKET_THEMES.length],
    });
  });
  return list;
}

/* 右上角迷你倒计时叠卡（移动端）：多条时呈轻微堆叠，真正的「卡片飞出切换」动画，也支持轻点切换 */
export function CountdownStickerStack({
  countdowns,
  startDate,
}: {
  countdowns: Countdown[];
  startDate: string;
}) {
  const items = useMemo(() => {
    const custom = buildCountdownTickets(countdowns);
    if (custom.length > 0) return custom;
    const ms = findNearestMilestone(startDate, localTodayStr());
    if (ms) {
      return [
        {
          id: `ms-fallback-${ms.targetDate}`,
          tag: '里程碑',
          label: ms.label.replace(/^在一起第\s*/, ''),
          dateLabel: ms.targetDate.replaceAll('-', '.'),
          daysLeft: ms.daysLeft,
          pct: ms.progress,
          ...TICKET_THEMES[0],
        },
      ];
    }
    return [];
  }, [countdowns, startDate]);

  const [idx, setIdx] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const busyRef = useRef(false);
  const safeIdx = mod(idx, items.length);

  function triggerNext() {
    if (busyRef.current || items.length <= 1) return;
    busyRef.current = true;
    setIsFlipping(true);
    setTimeout(() => {
      setIdx(i => mod(i + 1, items.length));
      setIsFlipping(false);
      busyRef.current = false;
    }, 520);
  }

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      triggerNext();
    }, 4800);
    return () => clearInterval(timer);
  }, [items.length, safeIdx]);

  if (items.length === 0) return null;

  const stackOffsets = items.length >= 3 ? [2, 1, 0] : items.length === 2 ? [1, 0] : [0];

  return (
    <button
      type="button"
      onClick={triggerNext}
      className="lg:hidden relative shrink-0 w-[94px] h-[68px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/50 rounded-2xl"
      style={{ contain: 'layout style' }}
      title={items.length > 1 ? '自动轮播 · 轻点切换倒计时' : undefined}
    >
      {stackOffsets.map(offset => {
        const item = items[mod(safeIdx + offset, items.length)];
        const isTop = offset === 0;

        let transform = '';
        let opacity = 1;
        const transition = isTop && isFlipping
          ? 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 460ms ease'
          : 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 460ms ease';

        if (isTop) {
          if (isFlipping) {
            transform = 'translate3d(42px, -30px, 0) rotate(14deg) scale(0.92)';
            opacity = 0;
          } else {
            transform = 'translate3d(0, 0, 0) rotate(2.6deg) scale(1)';
            opacity = 1;
          }
        } else if (offset === 1) {
          if (isFlipping) {
            transform = 'translate3d(0, 0, 0) rotate(2.6deg) scale(1)';
            opacity = 1;
          } else {
            transform = 'translate3d(-4px, 4px, 0) rotate(-3.4deg) scale(0.95)';
            opacity = 0.84;
          }
        } else {
          if (isFlipping) {
            transform = 'translate3d(-4px, 4px, 0) rotate(-3.4deg) scale(0.95)';
            opacity = 0.84;
          } else {
            transform = 'translate3d(4px, 6px, 0) rotate(6.5deg) scale(0.90)';
            opacity = 0.56;
          }
        }

        return (
          <span
            key={item.id}
            className="lm-ticket-sticker absolute inset-0 px-2 py-1.5 flex flex-col items-center justify-center text-center"
            style={{
              zIndex: isTop && isFlipping ? 12 : 10 - offset,
              transform,
              opacity,
              transition,
              backgroundImage: `var(--lm-paper-grain), ${item.tint}`,
            }}
          >
            <span className="block text-[9.5px] font-medium text-[#5C4436] whitespace-nowrap max-w-[78px] truncate leading-tight">
              {item.label}
            </span>
            <span
              className="block text-[20px] font-bold tabular-nums font-display leading-tight mt-0.5"
              style={{ color: item.accent }}
            >
              {item.daysLeft === 0 ? '今天' : item.daysLeft}
            </span>
            {item.daysLeft !== 0 && isTop && (
              <span className="block text-[9.5px] text-[#6B584C] leading-none">天后</span>
            )}
          </span>
        );
      })}
    </button>
  );
}

/* 底部「里程碑 & 纪念」撕票叠卡（不再混入右上角的倒计时，内容更纯净丰富） */
export function buildMilestoneTickets(
  startDate: string,
  wishes: Wish[] = [],
  capsules: Capsule[] = [],
  days = 0,
  eventCount = 0,
  placeCount = 0
): TicketItem[] {
  const todayStr = localTodayStr();
  const list: TicketItem[] = [];

  // 1. Nearest day milestone (e.g. 在一起第 3000 天)
  const milestone = findNearestMilestone(startDate, todayStr);
  if (milestone) {
    list.push({
      id: `ms-${milestone.targetDate}`,
      tag: '里程碑',
      label: milestone.label,
      dateLabel: milestone.targetDate.replaceAll('-', '.'),
      daysLeft: milestone.daysLeft,
      pct: Math.max(8, milestone.progress),
      ...TICKET_THEMES[0],
    });
  }

  // 2. Next anniversary (e.g. 第 9 周年)
  if (startDate) {
    const start = new Date(`${startDate.slice(0, 10)}T00:00:00`);
    const now = new Date(`${todayStr}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      let nextYear = now.getFullYear();
      let anniv = new Date(nextYear, start.getMonth(), start.getDate());
      if (anniv.getTime() < now.getTime()) {
        nextYear += 1;
        anniv = new Date(nextYear, start.getMonth(), start.getDate());
      }
      const nth = Math.max(1, nextYear - start.getFullYear());
      const daysLeft = Math.ceil((anniv.getTime() - now.getTime()) / 86400000);
      const pct = Math.max(6, Math.min(100, Math.round(((365 - daysLeft) / 365) * 100)));
      const dateLabel = `${anniv.getFullYear()}.${String(anniv.getMonth() + 1).padStart(2, '0')}.${String(anniv.getDate()).padStart(2, '0')}`;
      list.push({
        id: `anniv-${nth}`,
        tag: '周年',
        label: `第 ${nth} 周年纪念日`,
        dateLabel,
        daysLeft,
        pct,
        ...TICKET_THEMES[1],
      });
    }
  }

  // 3. Nearest locked Time Capsule
  const now = new Date(`${todayStr}T00:00:00`);
  const upcomingCapsule = capsules
    .filter(c => c.unlockDate && !c.isOpened)
    .map(c => {
      const target = new Date(`${c.unlockDate.slice(0, 10)}T00:00:00`);
      const daysLeft = Math.ceil((target.getTime() - now.getTime()) / 86400000);
      return { capsule: c, daysLeft };
    })
    .filter(item => item.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft)[0];

  if (upcomingCapsule) {
    const { capsule, daysLeft } = upcomingCapsule;
    const pct = Math.max(10, Math.min(100, Math.round(((365 - Math.min(365, daysLeft)) / 365) * 100)));
    list.push({
      id: `cap-${capsule.id}`,
      tag: '时间胶囊',
      label: capsule.title || '待开启的信',
      dateLabel: capsule.unlockDate.slice(0, 10).replaceAll('-', '.'),
      daysLeft,
      rightText: daysLeft === 0 ? '可开启' : String(daysLeft),
      rightSub: daysLeft === 0 ? '' : '天后解锁',
      pct,
      ...TICKET_THEMES[2],
    });
  }

  // 4. Wishes progress
  if (wishes.length > 0) {
    const done = wishes.filter(w => w.isCompleted).length;
    const nextWish = wishes.find(w => !w.isCompleted);
    const pct = Math.max(8, Math.round((done / wishes.length) * 100));
    list.push({
      id: 'wish-progress',
      tag: '心愿清单',
      label: nextWish ? `下一站 · ${nextWish.title}` : '心愿全部达成 ✨',
      dateLabel: `已完成 ${done}/${wishes.length}`,
      daysLeft: wishes.length - done,
      rightText: `${done}/${wishes.length}`,
      rightSub: '已完成',
      pct,
      ...TICKET_THEMES[3],
    });
  }

  // 5. Journey summary milestone card (keeps stack rich even with few capsules/wishes)
  if (days > 0) {
    const years = Math.floor(days / 365);
    const pct = Math.max(12, Math.min(100, Math.round(((days % 365) / 365) * 100)));
    list.push({
      id: 'journey-summary',
      tag: '时光档案',
      label: years > 0 ? `已相伴 ${years} 年 · ${placeCount} 座城` : `已记录 ${eventCount} 段回忆`,
      dateLabel: startDate ? `自 ${startDate.slice(0, 10).replaceAll('-', '.')}` : '',
      daysLeft: eventCount,
      rightText: String(eventCount),
      rightSub: '段回忆',
      pct,
      ...TICKET_THEMES[4],
    });
  }

  if (list.length === 0) {
    list.push({
      id: 'default',
      tag: '里程碑',
      label: '下一个纪念日',
      dateLabel: '去设置添加',
      daysLeft: 0,
      pct: 100,
      ...TICKET_THEMES[0],
    });
  }
  return list;
}

export function MilestoneTicketDeck({
  startDate,
  wishes = [],
  capsules = [],
  days = 0,
  eventCount = 0,
  placeCount = 0,
}: {
  startDate: string;
  wishes?: Wish[];
  capsules?: Capsule[];
  days?: number;
  eventCount?: number;
  placeCount?: number;
}) {
  const items = useMemo(
    () => buildMilestoneTickets(startDate, wishes, capsules, days, eventCount, placeCount),
    [startDate, wishes, capsules, days, eventCount, placeCount]
  );
  const [idx, setIdx] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flyDir, setFlyDir] = useState<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const busyRef = useRef(false);

  const safeIdx = mod(idx, items.length);
  const progress = Math.min(1, Math.abs(dragY) / 70);

  function triggerFlip(dir: number) {
    if (busyRef.current || items.length <= 1) return;
    busyRef.current = true;
    setIsDragging(false);
    setFlyDir(dir);
    setTimeout(() => {
      setIdx(i => mod(i + (dir < 0 ? 1 : -1), items.length));
      setFlyDir(null);
      setDragY(0);
      busyRef.current = false;
    }, 520);
  }

  useEffect(() => {
    if (items.length <= 1 || isDragging) return;
    const timer = setInterval(() => {
      if (!busyRef.current) triggerFlip(-1);
    }, 5200);
    return () => clearInterval(timer);
  }, [items.length, isDragging, safeIdx]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (busyRef.current || items.length <= 1) return;
    startYRef.current = e.clientY;
    setIsDragging(true);
    setDragY(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || startYRef.current === null) return;
    setDragY(e.clientY - startYRef.current);
  }

  function onPointerEnd() {
    if (startYRef.current === null) return;
    const dy = dragY;
    startYRef.current = null;
    setIsDragging(false);
    if (Math.abs(dy) < 6) {
      triggerFlip(-1);
    } else if (Math.abs(dy) > 22) {
      triggerFlip(dy < 0 ? -1 : 1);
    } else {
      setDragY(0);
    }
  }

  const stackOffsets = items.length >= 3 ? [2, 1, 0] : items.length === 2 ? [1, 0] : [0];

  return (
    <div
      className="relative flex-1 min-w-0 h-[62px] select-none"
      style={{ touchAction: 'pan-x', contain: 'layout style' }}
      title={items.length > 1 ? '自动轮播中 · 上下拖甩或轻点切换' : undefined}
    >
      {stackOffsets.map(offset => {
        const item = items[mod(safeIdx + offset, items.length)];
        const isTop = offset === 0;

        let transform = '';
        let opacity = 1;
        let transition = 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease';

        if (isTop) {
          if (flyDir !== null) {
            transform = `translate3d(${flyDir * 14}px, ${flyDir * 88}px, 0) rotate(${flyDir * 10}deg) scale(0.94)`;
            opacity = 0;
            transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 460ms ease';
          } else if (isDragging) {
            transform = `translate3d(${dragY * 0.08}px, ${dragY}px, 0) rotate(${-1 + dragY * 0.12}deg)`;
            opacity = Math.max(0.4, 1 - Math.abs(dragY) / 140);
            transition = 'none';
          } else {
            transform = 'translate3d(0, 0, 0) rotate(-1deg) scale(1)';
          }
        } else if (offset === 1) {
          const p = flyDir !== null ? 1 : progress;
          transform = `translate3d(${4 * (1 - p)}px, ${3 * (1 - p)}px, 0) rotate(${2.8 * (1 - p) - 1 * p}deg) scale(${0.95 + 0.05 * p})`;
          opacity = 0.8 + 0.2 * p;
        } else {
          const p = flyDir !== null ? 1 : progress;
          transform = `translate3d(${-3 + 7 * p}px, ${5 - 2 * p}px, 0) rotate(${-3.2 + 6 * p}deg) scale(${0.91 + 0.04 * p})`;
          opacity = 0.48 + 0.32 * p;
        }

        const displayRight = item.rightText ?? (item.daysLeft === 0 ? '今天' : String(item.daysLeft));
        const displaySub = item.rightSub !== undefined ? item.rightSub : (item.daysLeft === 0 ? '' : '天后');

        return (
          <div
            key={item.id}
            onPointerDown={isTop ? onPointerDown : undefined}
            onPointerMove={isTop ? onPointerMove : undefined}
            onPointerUp={isTop ? onPointerEnd : undefined}
            onPointerCancel={isTop ? onPointerEnd : undefined}
            className={`lm-ms-ticket absolute inset-y-[3px] inset-x-0 flex items-stretch overflow-hidden ${
              isTop && items.length > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            style={{
              zIndex: 10 - offset,
              backgroundImage: `var(--lm-paper-grain), ${item.tint}`,
              transform,
              opacity,
              transition,
            }}
          >
            {/* Left mood color spine */}
            <span aria-hidden className="w-[4px] shrink-0" style={{ background: item.accent }} />

            {/* Info */}
            <div className="flex-1 min-w-0 flex flex-col justify-center px-2.5 gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="text-[9px] font-semibold px-1.5 py-[1px] rounded-full shrink-0 leading-tight"
                  style={{ color: item.accent, background: 'rgba(255,255,255,0.82)', border: `0.5px solid ${item.accent}44` }}
                >
                  {item.tag}
                </span>
                <span className="text-[11px] font-semibold text-lm-ink truncate leading-none">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1 flex-1 rounded-full bg-lm-accent/15 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${item.pct}%`, background: item.accent }}
                  />
                </div>
                <span className="text-[10px] text-[#6B584C] shrink-0 tabular-nums leading-none">
                  {item.dateLabel}
                </span>
              </div>
            </div>

            {/* Tear-off dashed divider with semicircular notches */}
            <span aria-hidden className="lm-ms-stub-divider shrink-0" />

            {/* Right countdown stub */}
            <div className="w-[56px] shrink-0 flex flex-col items-center justify-center leading-none">
              <span
                className="text-[16px] font-bold tabular-nums font-display"
                style={{ color: item.accent }}
              >
                {displayRight}
              </span>
              {displaySub && (
                <span className="text-[9.5px] text-[#6B584C] mt-0.5">{displaySub}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
