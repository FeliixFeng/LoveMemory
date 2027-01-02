'use client';

import { useMemo, useRef, useState } from 'react';
import type { Countdown } from '../lib/types';
import { findNearestMilestone, localTodayStr } from '../lib/flashback';

export type TicketItem = {
  id: string;
  label: string;
  dateLabel: string;
  daysLeft: number;
  pct: number;
  accent: string;
  tint: string;
};

const TICKET_THEMES = [
  { accent: '#E18A9C', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FDF2F5 100%)' },
  { accent: '#D9926E', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FCF2EB 100%)' },
  { accent: '#9E8EC4', tint: 'linear-gradient(155deg, #FFFDFB 0%, #F4F1FA 100%)' },
  { accent: '#C79C66', tint: 'linear-gradient(155deg, #FFFDFB 0%, #FBF4E9 100%)' },
];

function mod(n: number, m: number) {
  return m <= 0 ? 0 : ((n % m) + m) % m;
}

export function buildMilestoneTickets(startDate: string, countdowns: Countdown[]): TicketItem[] {
  const todayStr = localTodayStr();
  const list: TicketItem[] = [];
  const milestone = findNearestMilestone(startDate, todayStr);
  if (milestone) {
    list.push({
      id: `ms-${milestone.targetDate}`,
      label: milestone.label,
      dateLabel: milestone.targetDate.replaceAll('-', '.'),
      daysLeft: milestone.daysLeft,
      pct: Math.max(8, milestone.progress),
      ...TICKET_THEMES[0],
    });
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);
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
      label: c.label || '倒计时',
      dateLabel,
      daysLeft,
      pct,
      ...TICKET_THEMES[(list.length) % TICKET_THEMES.length],
    });
  });

  if (list.length === 0) {
    list.push({
      id: 'default',
      label: '下一个纪念日',
      dateLabel: '去设置添加',
      daysLeft: 0,
      pct: 100,
      ...TICKET_THEMES[0],
    });
  }
  return list;
}

/* 可竖甩的撕票存根式里程碑叠卡（一横一竖双叠卡之「竖」）：
   - 左侧彩色脊线 + 中间上下半圆缺口虚线撕口 + 右侧大衬线倒计时存根
   - 上下拖动跟手倾斜飘飞，轻点自动翻到下一张 */
export function MilestoneTicketDeck({
  startDate,
  countdowns,
}: {
  startDate: string;
  countdowns: Countdown[];
}) {
  const items = useMemo(
    () => buildMilestoneTickets(startDate, countdowns),
    [startDate, countdowns]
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
    }, 210);
  }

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
      className="relative flex-1 min-w-0 h-[58px] select-none"
      style={{ touchAction: 'pan-x' }}
      title={items.length > 1 ? '上下拖甩或轻点切换里程碑' : undefined}
    >
      {stackOffsets.map(offset => {
        const item = items[mod(safeIdx + offset, items.length)];
        const isTop = offset === 0;

        let transform = '';
        let opacity = 1;
        let transition = 'transform 380ms cubic-bezier(0.32, 1.36, 0.56, 1), opacity 250ms ease';

        if (isTop) {
          if (flyDir !== null) {
            transform = `translate3d(${flyDir * 12}px, ${flyDir * 108}px, 0) rotate(${flyDir * 14}deg) scale(0.92)`;
            opacity = 0;
            transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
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

        return (
          <div
            key={`${item.id}-${offset}`}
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
              <span className="text-[11px] font-semibold text-lm-ink truncate leading-none">
                {item.label}
              </span>
              <div className="flex items-center gap-2">
                <div className="h-1 flex-1 rounded-full bg-lm-accent/15 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${item.pct}%`, background: item.accent }}
                  />
                </div>
                <span className="text-[10px] text-lm-muted shrink-0 tabular-nums leading-none">
                  {item.dateLabel}
                </span>
              </div>
            </div>

            {/* Tear-off dashed divider with semicircular notches */}
            <span aria-hidden className="lm-ms-stub-divider shrink-0" />

            {/* Right countdown stub */}
            <div className="w-[52px] shrink-0 flex flex-col items-center justify-center leading-none">
              <span
                className="text-[17px] font-bold tabular-nums font-display"
                style={{ color: item.accent }}
              >
                {item.daysLeft === 0 ? '今天' : item.daysLeft}
              </span>
              {item.daysLeft !== 0 && (
                <span className="text-[10px] text-lm-muted mt-0.5">天后</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
