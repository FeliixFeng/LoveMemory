'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './SiteLayoutClient';
import { AmbientBackdrop } from './AmbientBackdrop';
import { PolaroidDeck } from './PolaroidDeck';
import { HorizontalTimeline } from './HorizontalTimeline';
import { CountdownStickerStack, MilestoneTicketDeck } from './MilestoneTicketDeck';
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
  '余生请多指教',
  '和你在一起，每天都很特别',
  '把平凡的日子过成诗',
  '风很温柔，你也是',
  '慢慢来，我们还有很多个四季',
  '世界很大，刚好遇见你',
  '愿我们永远并肩看日落',
  '今天的风，好像也带着你的味道',
  '想和你在每个普通晚上吃晚饭',
  '所有的小确幸，都是关于你',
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
  const [prevQuoteIdx, setPrevQuoteIdx] = useState<number | null>(null);

  const quoteList = useMemo(() => {
    const custom = (data.loveQuotes || []).map(q => q.content?.trim()).filter(Boolean) as string[];
    const merged = [...custom];
    for (const q of FALLBACK_QUOTES) {
      if (!merged.includes(q)) merged.push(q);
    }
    return merged;
  }, [data.loveQuotes]);

  function switchQuoteNext() {
    if (quoteList.length <= 1) return;
    setQuoteIdx(curr => {
      setPrevQuoteIdx(curr);
      return (curr + 1) % quoteList.length;
    });
  }

  useEffect(() => {
    if (prevQuoteIdx === null) return;
    const t = setTimeout(() => setPrevQuoteIdx(null), 650);
    return () => clearTimeout(t);
  }, [prevQuoteIdx]);

  // Soft whisper-like auto crossfade for quotes every 6.5s
  useEffect(() => {
    if (quoteList.length <= 1) return;
    const timer = setInterval(() => {
      setQuoteIdx(curr => {
        setPrevQuoteIdx(curr);
        return (curr + 1) % quoteList.length;
      });
    }, 6500);
    return () => clearInterval(timer);
  }, [quoteList.length]);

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
          <p className="text-xs text-[#6B584C] mb-4">网络连接似乎有问题</p>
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
        className="relative z-10 max-w-lg md:max-w-3xl lg:max-w-5xl mx-auto px-4 md:px-6 lg:px-8 pt-[max(0.65rem,env(safe-area-inset-top))] md:pt-[74px] pb-[calc(5.1rem_+_env(safe-area-inset-bottom))] md:pb-5 h-[100svh] md:h-[100dvh] max-h-[100svh] md:max-h-[100dvh] overflow-x-hidden overflow-y-auto md:overflow-hidden flex flex-col justify-between gap-2 md:gap-3"
        style={{ overflowAnchor: 'none' }}
      >
        {/* Main stage: Mobile top-weighted single-column stack / Desktop centered 2-column spread */}
        <div className="flex-1 flex flex-col justify-start pt-1 lg:pt-0 lg:justify-center lg:grid lg:grid-cols-12 lg:items-center gap-3 md:gap-4 lg:gap-10 min-h-0">
          {/* Header / Left Column */}
          <section className="lg:col-span-5 flex flex-col justify-center gap-2 lg:gap-4 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {/* Editorial eyebrow bar matching inner pages (— OUR STORY 珍藏回忆 · 峰 · 欣) */}
                <div className="flex items-center gap-1.5 mb-1.5 min-w-0">
                  <span aria-hidden className="w-3.5 h-px bg-[#D98295]/80 shrink-0" />
                  <span className="text-[10px] tracking-[0.22em] uppercase text-[#B56577] font-display shrink-0">
                    OUR STORY
                  </span>
                  <span className="text-[11px] font-medium font-serif-cn text-[#4E382B] shrink-0">
                    珍藏回忆
                  </span>
                  {namesLabel && (
                    <span className="px-1.5 py-[1px] rounded-full bg-white/62 border border-white/85 text-[10px] font-medium text-[#7A5042] shrink-0 shadow-[0_1px_4px_-2px_rgba(61,40,28,0.12)]">
                      {namesLabel}
                    </span>
                  )}
                </div>

                {/* Days counter: warm mocha-rosewood serif (not harsh black), baseline aligned */}
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="text-[13px] md:text-[15px] font-medium tracking-[0.04em] text-[#7A5D50] font-hand">
                    相伴
                  </span>
                  <span
                    className="text-[44px] md:text-[58px] lg:text-[72px] font-bold tracking-[-0.02em] text-[#4E362E] tabular-nums font-display"
                    style={{ textShadow: '0 2px 12px rgba(214,138,154,0.18)' }}
                  >
                    {animDays}
                  </span>
                  <span className="text-[16px] md:text-[18px] font-medium font-hand text-[#C06B7E]">
                    天
                  </span>
                </div>

                {/* Soft handwritten quote ribbon (fixed width so crossfade never jumps) */}
                <button
                  type="button"
                  onClick={switchQuoteNext}
                  className="lm-quote-ribbon mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-full w-[232px] lg:w-[300px] cursor-pointer overflow-hidden"
                  title="轻点换一句"
                >
                  <span aria-hidden className="text-[14px] leading-none text-[#DC879A] font-display -mt-0.5 shrink-0">“</span>
                  <span className="flex-1 inline-grid items-center min-w-0 text-center">
                    {prevQuoteIdx !== null && prevQuoteIdx !== quoteIdx && (
                      <span
                        key={`prev-${prevQuoteIdx}`}
                        aria-hidden
                        className="col-start-1 row-start-1 text-[13px] md:text-[14.5px] font-hand tracking-[0.04em] text-[#5C4033] truncate leading-snug pointer-events-none"
                        style={{ animation: 'quoteFadeOut 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
                      >
                        {quoteList[prevQuoteIdx % quoteList.length]}
                      </span>
                    )}
                    <span
                      key={`curr-${quoteIdx}`}
                      className="col-start-1 row-start-1 text-[13px] md:text-[14.5px] font-hand tracking-[0.04em] text-[#5C4033] truncate leading-snug"
                      style={{ animation: prevQuoteIdx !== null ? 'quoteFadeIn 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards' : undefined }}
                    >
                      {currentQuote}
                    </span>
                  </span>
                  <span aria-hidden className="text-[14px] leading-none text-[#DC879A] font-display -mt-0.5 shrink-0">”</span>
                </button>
              </div>

              {/* Mobile & Tablet only: Stacked tilted countdown stickers strictly from Settings */}
              <CountdownStickerStack countdowns={data.countdowns || []} startDate={data.startDate} />
            </div>

            {/* Desktop hairline divider */}
            <div aria-hidden className="hidden lg:block w-14 h-px bg-lm-accent/45" />

            {/* Desktop only: Milestone ticket deck + Encounter button */}
            <div className="hidden lg:flex items-center gap-3.5 max-w-[390px]">
              <MilestoneTicketDeck
                startDate={data.startDate}
                wishes={data.wishes || []}
                capsules={data.capsules || []}
                days={days}
                eventCount={data.events.length}
                placeCount={placeCount}
              />
              <EncounterButton onTrigger={handleEncounter} disabled={data.events.length === 0} />
            </div>

            {/* Desktop only: Compact 3-cell editorial stat plaque */}
            <div className="hidden lg:grid grid-cols-3 gap-2 max-w-[390px] pt-1">
              {[
                { val: data.events.length, label: '段回忆' },
                { val: data.photos.length, label: '张照片' },
                { val: placeCount, label: '座城市' },
              ].map(item => (
                <div
                  key={item.label}
                  className="rounded-xl px-3 py-2.5 bg-white/46 backdrop-blur-md border border-white/75 shadow-[0_2px_10px_-6px_rgba(61,40,28,0.12)]"
                >
                  <span className="block text-[22px] font-bold text-lm-ink-strong tabular-nums font-display leading-none">
                    {item.val}
                  </span>
                  <span className="block text-[10.5px] font-medium text-[#6B5344] mt-1 leading-none">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Center / Right Column: Polaroid Deck */}
          <section className="lg:col-span-7 flex-1 lg:flex-none flex flex-col items-center justify-center py-0.5 lg:py-0 min-h-0">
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
        <section className="flex flex-col gap-2 md:gap-3 shrink-0">
          {data.events.length > 0 && (
            <HorizontalTimeline
              events={data.events}
              selectedId={events.selectedEventId}
              onSelect={events.setSelectedEventId}
              scrollRef={timelineScrollRef}
            />
          )}

          {/* Mobile & Tablet: Vertical Milestone Ticket Deck + Encounter Button */}
          <div className="flex lg:hidden items-center gap-3 isolate overflow-visible px-0.5">
            <MilestoneTicketDeck
              startDate={data.startDate}
              wishes={data.wishes || []}
              capsules={data.capsules || []}
              days={days}
              eventCount={data.events.length}
              placeCount={placeCount}
            />
            <EncounterButton onTrigger={handleEncounter} disabled={data.events.length === 0} />
          </div>

          {/* Mobile & Tablet: Compact 1-row summary stats with stronger contrast */}
          <p className="lg:hidden text-center text-[11px] font-medium text-[#6B5344] tabular-nums tracking-[0.04em]">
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
