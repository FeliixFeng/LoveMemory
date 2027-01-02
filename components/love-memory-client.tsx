'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './SiteLayoutClient';
import { AmbientBackdrop } from './AmbientBackdrop';
import { PolaroidDeck } from './PolaroidDeck';
import { HorizontalTimeline } from './HorizontalTimeline';
import { MilestoneTicketDeck, buildMilestoneTickets } from './MilestoneTicketDeck';
import { EncounterButton } from './EncounterButton';
import { EmptyState } from './EmptyState';
import { EventDetail } from './EventDetail';
import { EventModal } from './EventModal';
import { Lightbox } from './Lightbox';
import { Toast } from './Toast';
import { ConfirmDialog } from './modals/ConfirmDialog';
import { useAppData } from '../hooks/useAppData';
import { usePhotoUpload } from '../hooks/usePhotoUpload';
import { useEventCRUD } from '../hooks/useEventCRUD';
import { useExpenseCRUD } from '../hooks/useExpenseCRUD';
import { apiFetch } from '../app/lib/api-client';
import { resolveEventIconId } from '../lib/utils';
import { collectPlaces } from '../lib/place';

const FALLBACK_QUOTES = [
  '和你在一起，每天都很特别',
  '把平凡的日子过成诗',
  '世界再大，刚好遇见你',
];

/* 数字滚动。起始值只在动画结束时更新，防止 StrictMode 双跑卡在 0。 */
function useAnimatedNum(target: number, duration = 900) {
  const [val, setVal] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = fromRef.current;
    if (from === target) {
      setVal(target);
      return;
    }

    const t0 = performance.now();
    function tick(now: number) {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      if (p >= 1) {
        setVal(target);
        fromRef.current = target;
      } else {
        setVal(Math.round(from + (target - from) * eased));
        rafRef.current = requestAnimationFrame(tick);
      }
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return val;
}

export function LoveMemoryClient() {
  const { setShowPin, pendingOp, withAuth, openQuickAdd } = useAuth();
  const { data, setData, mutate, loading, loadError, toast, setToast, loadData, saveSettings, days, heroImages } = useAppData();
  const [confirm, setConfirm] = useState<{ title: string; message: string; danger?: boolean; onConfirm: () => void } | null>(null);

  const animDays = useAnimatedNum(days);

  const onAuthRequired = (op: () => void) => {
    pendingOp.current = op;
    setShowPin(true);
  };

  const photos = usePhotoUpload(data, setData, saveSettings, setToast, onAuthRequired);
  const events = useEventCRUD(data, setData, mutate, setToast, onAuthRequired);
  const expenses = useExpenseCRUD(data, setData, mutate, onAuthRequired);

  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const homeStageRef = useRef<HTMLDivElement>(null);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventSavingLabel, setEventSavingLabel] = useState('');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [ticketIdx, setTicketIdx] = useState(0);

  const quoteList = useMemo(() => {
    const custom = (data.loveQuotes || []).map(q => q.content?.trim()).filter(Boolean) as string[];
    return custom.length > 0 ? custom : FALLBACK_QUOTES;
  }, [data.loveQuotes]);

  const tickets = useMemo(
    () => buildMilestoneTickets(data.startDate, data.countdowns || []),
    [data.startDate, data.countdowns]
  );

  const activeTicket = tickets[ticketIdx % tickets.length];

  const placeCount = useMemo(
    () => collectPlaces(data.events || []).length,
    [data.events]
  );

  const namesLabel = useMemo(
    () => (data.coupleNames || []).filter(Boolean).join(' · '),
    [data.coupleNames]
  );

  const activeIconId = useMemo(() => {
    const target = events.selectedEvent || data.events[0];
    if (!target) return 'heart';
    return resolveEventIconId(target.icon, target.title);
  }, [events.selectedEvent, data.events]);

  // 滚轮转横向时间轴（桌面端单屏舞台体验）
  useLayoutEffect(() => {
    const container = homeStageRef.current;
    if (!container) return;

    function handleWheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (window.scrollY > 8) return;
      const el = timelineScrollRef.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const atStart = el.scrollLeft <= 0;
      const atEnd = el.scrollLeft >= max - 1;
      if ((delta > 0 && atEnd) || (delta < 0 && atStart)) return;
      e.preventDefault();
      el.scrollLeft = Math.min(max, Math.max(0, el.scrollLeft + delta));
    }

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [data.events]);

  // Set initial selected event
  useEffect(() => {
    if (data.events.length > 0 && !events.selectedEventId) {
      events.setSelectedEventId(String(data.events[0].id));
    }
  }, [data.events]);

  function handleEncounter() {
    const list = data.events;
    if (list.length === 0) return;
    if (list.length === 1) {
      events.setSelectedEventId(String(list[0].id));
      return;
    }
    const candidates = list.filter(e => String(e.id) !== events.selectedEventId);
    const pool = candidates.length > 0 ? candidates : list;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    events.setSelectedEventId(String(picked.id));
  }

  if (loading) {
    return (
      <main className="relative z-10 flex min-h-[60vh] items-center justify-center">
        <div className="lm-card rounded-full px-6 py-3 text-sm font-medium text-lm-body">
          <span className="mr-2">💕</span>加载中...
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="relative z-10 flex min-h-[60vh] items-center justify-center">
        <div className="lm-card rounded-2xl p-6 text-center">
          <span aria-hidden className="w-8 h-px mx-auto mb-3 block bg-lm-accent/40" />
          <p className="text-sm text-lm-ink mb-1 font-bold">加载失败</p>
          <p className="text-xs text-lm-body/50 mb-4">网络连接似乎有问题</p>
          <button
            onClick={() => loadData()}
            className="px-5 py-2 bg-lm-accent-deep text-white rounded-xl text-sm font-medium active:scale-95 transition-transform"
          >
            重新加载
          </button>
        </div>
      </main>
    );
  }

  const currentQuote = quoteList[quoteIdx % quoteList.length];

  return (
    <>
      <AmbientBackdrop heroImages={heroImages} activeIconId={activeIconId} />

      <main
        ref={homeStageRef}
        className="relative z-10 max-w-lg md:max-w-3xl lg:max-w-6xl mx-auto px-4 md:px-8 pt-16 md:pt-20 pb-[calc(5.6rem_+_env(safe-area-inset-bottom))] md:pb-6 min-h-[100dvh] flex flex-col justify-between gap-3 md:gap-4"
      >
        {/* Main stage: Mobile single-column stack / Desktop 2-column editorial spread */}
        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-3 md:gap-5 lg:gap-8 min-h-0">
          {/* Header / Left Column */}
          <section className="lg:col-span-5 flex flex-col justify-center gap-3 md:gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-[0.14em] text-lm-muted truncate">
                  珍藏回忆{namesLabel ? ` · ${namesLabel}` : ''}
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5 leading-none">
                  <span className="text-[46px] md:text-[58px] lg:text-[66px] font-bold tracking-tight text-lm-ink-strong tabular-nums font-display">
                    {animDays}
                  </span>
                  <span className="text-[15px] md:text-[17px] font-medium text-lm-body/75">天</span>
                </div>
                <button
                  type="button"
                  onClick={() => setQuoteIdx(i => (i + 1) % quoteList.length)}
                  className="mt-1.5 text-left text-[12px] md:text-[13px] text-lm-body/72 hover:text-lm-ink transition-colors max-w-[260px] lg:max-w-[340px] truncate block"
                  title="点击切换一句"
                >
                  — {currentQuote}
                </button>
              </div>

              {/* Right tilted countdown ticket sticker */}
              {activeTicket && (
                <button
                  type="button"
                  onClick={() => setTicketIdx(i => (i + 1) % tickets.length)}
                  className="lm-ticket-sticker shrink-0 px-3 py-2 text-center min-w-[76px] md:min-w-[84px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/50"
                  title={tickets.length > 1 ? '轻点切换倒计时' : undefined}
                >
                  <span className="block text-[10px] text-lm-body/70 truncate max-w-[72px] leading-tight">
                    {activeTicket.label}
                  </span>
                  <span
                    className="block text-[21px] md:text-[23px] font-bold tabular-nums font-display leading-tight mt-0.5"
                    style={{ color: activeTicket.accent }}
                  >
                    {activeTicket.daysLeft === 0 ? '今天' : activeTicket.daysLeft}
                  </span>
                  {activeTicket.daysLeft !== 0 && (
                    <span className="block text-[10px] text-lm-muted leading-none">天后</span>
                  )}
                </button>
              )}
            </div>

            {/* Desktop only: Milestone ticket deck + Encounter button + compact stats stay in left column */}
            <div className="hidden lg:flex items-center gap-3 pt-2">
              <MilestoneTicketDeck startDate={data.startDate} countdowns={data.countdowns || []} />
              <EncounterButton onTrigger={handleEncounter} disabled={data.events.length === 0} />
            </div>

            <div className="hidden lg:flex items-center gap-2 text-[12px] text-lm-muted/90 tabular-nums pt-1">
              <span>{data.events.length} 回忆</span>
              <span aria-hidden className="opacity-40">·</span>
              <span>{data.photos.length} 照片</span>
              <span aria-hidden className="opacity-40">·</span>
              <span>{placeCount} 城市</span>
            </div>
          </section>

          {/* Center / Right Column: Polaroid Deck */}
          <section className="lg:col-span-7 flex flex-col items-center justify-center py-1">
            {data.events.length > 0 ? (
              <PolaroidDeck
                events={data.events}
                photos={data.photos}
                selectedId={events.selectedEventId}
                onSelect={events.setSelectedEventId}
                onOpenDetail={id => events.setEventDetailId(id)}
                onAddPhoto={() => withAuth(() => photos.fileRef.current?.click())}
              />
            ) : (
              <div className="w-full">
                <EmptyState onAdd={openQuickAdd} />
              </div>
            )}
          </section>
        </div>

        {/* Bottom Area: Synced Horizontal Timeline + Mobile/Tablet Action Row & Stats */}
        <section className="flex flex-col gap-2.5 md:gap-3 shrink-0">
          {data.events.length > 0 && (
            <HorizontalTimeline
              events={data.events}
              selectedId={events.selectedEventId}
              onSelect={events.setSelectedEventId}
              scrollRef={timelineScrollRef}
            />
          )}

          {/* Mobile & Tablet: Vertical Milestone Ticket Deck + Encounter Button */}
          <div className="flex lg:hidden items-center gap-3">
            <MilestoneTicketDeck startDate={data.startDate} countdowns={data.countdowns || []} />
            <EncounterButton onTrigger={handleEncounter} disabled={data.events.length === 0} />
          </div>

          {/* Mobile & Tablet: Compact 1-row summary stats */}
          <p className="lg:hidden text-center text-[11px] text-lm-muted/85 tabular-nums tracking-[0.04em]">
            {data.events.length} 回忆
            <span aria-hidden className="mx-1.5 opacity-45">·</span>
            {data.photos.length} 照片
            <span aria-hidden className="mx-1.5 opacity-45">·</span>
            {placeCount} 城市
          </p>
        </section>
      </main>

      {events.eventModal && (
        <EventModal
          editEvent={events.editEvent}
          draft={events.eventDraft}
          setDraft={events.setEventDraft}
          homeCity={data.homeCity}
          saving={eventSaving}
          savingLabel={eventSavingLabel}
          onSave={async (pendingFiles) => {
            if (eventSaving) return;
            const hasPending = !events.editEvent && pendingFiles.length > 0;
            setEventSaving(true);
            setEventSavingLabel(hasPending ? '正在创建回忆…' : '保存中…');
            try {
              const saved = await events.saveEvent({ keepOpen: hasPending });
              if (!saved || !hasPending) return;
              setEventSavingLabel(`正在上传照片 (1/${pendingFiles.length})…`);
              const { uploaded, failedCount, authError } = await photos.uploadFilesToEvent(
                pendingFiles,
                String(saved.id),
                (idx, total, pct) => setEventSavingLabel(`上传中 ${idx}/${total} (${pct}%)`)
              );
              events.setEventModal(false);
              events.setEditEvent(null);
              if (authError) {
                setToast('事件已创建，请重新验证后在详情中补传照片');
              } else if (failedCount > 0) {
                setToast(`已创建并上传 ${uploaded.length} 张，${failedCount} 张失败，可在详情中补传`);
              } else {
                setToast(`已创建并上传 ${uploaded.length} 张照片`);
              }
            } finally {
              setEventSaving(false);
              setEventSavingLabel('');
            }
          }}
          onDelete={() =>
            setConfirm({
              title: '确认删除事件',
              message: '事件会删除，账单会一起删掉；照片会保留在相册的「其他照片」里，不会丢失。确定吗？',
              onConfirm: () => {
                void events.deleteEvent();
                setConfirm(null);
              },
            })
          }
          onClose={() => {
            if (!eventSaving) events.setEventModal(false);
          }}
        />
      )}

      {events.detailEvent && (
        <EventDetail
          event={events.detailEvent}
          photos={data.photos.filter(p => p.eventId === events.eventDetailId)}
          expenses={data.expenses.filter(e => e.eventId === events.eventDetailId)}
          onClose={() => events.setEventDetailId(null)}
          onEdit={() => withAuth(() => { if (events.detailEvent) events.openEventEdit(events.detailEvent); })}
          onAddPhoto={() => withAuth(() => photos.fileRef.current?.click())}
          onDeletePhoto={p =>
            withAuth(() =>
              setConfirm({
                title: '确认删除照片',
                message: '删除后无法恢复，确定要删除吗？',
                onConfirm: () => {
                  void photos.onDelPhoto(p);
                  setConfirm(null);
                },
              })
            )
          }
          onReorderPhotos={(from, to) =>
            withAuth(() => {
              const eventId = events.eventDetailId;
              if (!eventId) return;
              const eventPhotos = data.photos.filter(p => p.eventId === eventId);
              const otherPhotos = data.photos.filter(p => p.eventId !== eventId);
              const swapped = [...eventPhotos];
              [swapped[from], swapped[to]] = [swapped[to], swapped[from]];
              const orderedUrls = swapped.map(p => p.url);
              void mutate(
                prev => ({ ...prev, photos: [...otherPhotos, ...swapped] }),
                () => apiFetch('/api/photos/order', { method: 'PUT', body: { eventId, urls: orderedUrls } }),
                { errorMsg: '排序保存失败，请重试', onAuthRequired }
              );
            })
          }
          onSetCover={p =>
            withAuth(() => {
              if (!events.eventDetailId) return;
              void events.setEventCover(events.eventDetailId, p ? (p.displayUrl || p.url) : '');
            })
          }
          onAddExpense={(d) => expenses.addExpense(events.eventDetailId!, d)}
          onDeleteExpense={id =>
            withAuth(() =>
              setConfirm({
                title: '确认删除账单',
                message: '确定要删除这条账单吗？',
                onConfirm: () => {
                  void expenses.deleteExpense(id);
                  setConfirm(null);
                },
              })
            )
          }
          onViewPhoto={(p, i) => photos.setViewPhoto({ photos: p, index: i })}
          uploading={photos.uploading}
          uploadProgress={photos.uploadProgress}
          deleting={photos.deleting}
        />
      )}

      {photos.viewPhoto && (
        <Lightbox
          photos={photos.viewPhoto.photos}
          index={photos.viewPhoto.index}
          events={data.events}
          onClose={() => photos.setViewPhoto(null)}
          onPrev={() => photos.setViewPhoto(v => v && { ...v, index: (v.index - 1 + v.photos.length) % v.photos.length })}
          onNext={() => photos.setViewPhoto(v => v && { ...v, index: (v.index + 1) % v.photos.length })}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          danger={confirm.danger}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      <Toast message={toast} />
      <input
        ref={photos.fileRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={e => photos.onPhotoUpload(e, events.eventDetailId ?? events.selectedEventId)}
      />
    </>
  );
}
