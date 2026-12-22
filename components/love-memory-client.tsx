'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Photo } from '../lib/types';
import { useAuth } from './SiteLayoutClient';
import { HeroSection } from './HeroSection';
import { HorizontalTimeline } from './HorizontalTimeline';
import { EmptyState } from './EmptyState';
import { EventPreviewCard } from './EventPreviewCard';
import { EventDetail } from './EventDetail';
import { EventModal } from './EventModal';
import { MemoryFlashback } from './MemoryFlashback';
import { StatsSection } from './StatsSection';
import { FloatingAddButton } from './FloatingAddButton';
import { Lightbox } from './Lightbox';
import { Toast } from './Toast';
import { ConfirmDialog } from './modals/ConfirmDialog';
import { useAppData } from '../hooks/useAppData';
import { usePhotoUpload } from '../hooks/usePhotoUpload';
import { useEventCRUD } from '../hooks/useEventCRUD';
import { useExpenseCRUD } from '../hooks/useExpenseCRUD';
import { apiFetch } from '../app/lib/api-client';

/* 数字滚动。三个坑，缺一个就会「卡在 0」：
   1. 起始值要从 ref 读，且 **ref 只在动画结束时才更新** —— 否则动画被
      打断（StrictMode 双跑、target 变化）后重启时 diff 已经是 0，直接
      return，数字就永远停在上一帧（常见是 0）。
   2. `diff === 0` 也要 `setVal(target)` 兜底，不能只 return。
   3. 用 rAF 而不是 setInterval：切到后台标签页时 setInterval 会被节流，
      动画拖很久才落到终值。 */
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
  const { tokenRef, setShowPin, pendingOp, withAuth, setFloatingButton } = useAuth();
  const { data, setData, mutate, loading, loadError, toast, setToast, loadData, saveSettings, days, nextDays, heroImages } = useAppData();
  const [confirm, setConfirm] = useState<{ title: string; message: string; danger?: boolean; onConfirm: () => void } | null>(null);

  const animDays = useAnimatedNum(days);

  const onAuthRequired = (op: () => void) => {
    pendingOp.current = op;
    setShowPin(true);
  };

  const photos = usePhotoUpload(data, setData, saveSettings, setToast, onAuthRequired);
  const events = useEventCRUD(data, setData, mutate, setToast, onAuthRequired);
  const expenses = useExpenseCRUD(data, setData, mutate, onAuthRequired);

  const heroRef = useRef<HTMLInputElement>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const heroContainerRef = useRef<HTMLDivElement>(null);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventSavingLabel, setEventSavingLabel] = useState('');

  // 封面与时间轴是一体的：整块 hero 接管垂直滚轮，转成时间轴横向滚动
  useLayoutEffect(() => {
    const container = heroContainerRef.current;
    if (!container) return;

    function handleWheel(e: WheelEvent) {
      // 缩放（Ctrl/⌘ + 滚轮）直接放行
      if (e.ctrlKey || e.metaKey) return;
      // 触控板横向手势交给原生
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      // 只在页面顶部接管：一旦开始下滚看正文，就恢复普通滚动
      if (window.scrollY > 8) return;

      const el = timelineScrollRef.current;
      if (!el) return;

      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;

      // deltaMode === 1 表示以「行」为单位（部分 Firefox / 鼠标），换算成像素
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const atStart = el.scrollLeft <= 0;
      const atEnd = el.scrollLeft >= max - 1;

      // 边界释放：时间轴滚到头，就把控制权还给页面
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

  useEffect(() => {
    setFloatingButton(<FloatingAddButton onClick={() => withAuth(events.openEventCreate)} />);
    return () => setFloatingButton(null);
  }, [withAuth]);

  if (loading) return <main className="flex min-h-[60vh] items-center justify-center"><div className="lm-card rounded-full px-6 py-3 text-sm font-medium text-lm-body"><span className="mr-2">💕</span>加载中...</div></main>;

  if (loadError) return (
    <main className="flex min-h-[60vh] items-center justify-center">
      <div className="lm-card rounded-2xl p-6 text-center">
        <span aria-hidden className="w-8 h-px mx-auto mb-3 block bg-lm-accent/40" />
        <p className="text-sm text-lm-ink mb-1 font-bold">加载失败</p>
        <p className="text-xs text-lm-body/50 mb-4">网络连接似乎有问题</p>
        <button onClick={() => loadData()} className="px-5 py-2 bg-lm-accent-deep text-white rounded-xl text-sm font-medium active:scale-95 transition-transform">重新加载</button>
      </div>
    </main>
  );

  return (
    <>
      <main className="max-w-lg md:max-w-3xl lg:max-w-6xl mx-auto pt-16 pb-[calc(5rem_+_env(safe-area-inset-bottom))] md:pb-8 px-0 md:px-8 flex flex-col gap-4">
        <div ref={heroContainerRef} className="px-4 lg:px-0">
          <HeroSection
            heroImages={heroImages}
            animDays={animDays} nextDays={nextDays} startDate={data.startDate}
            quotes={data.loveQuotes} countdowns={data.countdowns}
            onHeroUpload={photos.onHeroUpload} heroRef={heroRef}
          >
            <HorizontalTimeline events={data.events} selectedId={events.selectedEventId} onSelect={events.setSelectedEventId} scrollRef={timelineScrollRef} />
          </HeroSection>
        </div>

        {data.events.length > 0 ? (
          <EventPreviewCard
            event={events.selectedEvent}
            photos={events.selectedPhotos}
            expenses={events.selectedExpenses}
            onExpand={() => events.setEventDetailId(events.selectedEventId)}
            onEdit={() => withAuth(() => { if (events.selectedEvent) events.openEventEdit(events.selectedEvent); })}
            onViewPhoto={(p, i) => photos.setViewPhoto({ photos: p, index: i })}
            onAddPhoto={() => withAuth(() => photos.fileRef.current?.click())}
            onSwipeLeft={() => {
              const idx = data.events.findIndex(e => String(e.id) === events.selectedEventId);
              if (idx < data.events.length - 1) events.setSelectedEventId(String(data.events[idx + 1].id));
            }}
            onSwipeRight={() => {
              const idx = data.events.findIndex(e => String(e.id) === events.selectedEventId);
              if (idx > 0) events.setSelectedEventId(String(data.events[idx - 1].id));
            }}
          />
        ) : (
          <EmptyState onAdd={() => withAuth(events.openEventCreate)} />
        )}

        <MemoryFlashback
          startDate={data.startDate}
          events={data.events}
          photos={data.photos}
          onSelectAndOpen={id => {
            events.setSelectedEventId(id);
            events.setEventDetailId(id);
          }}
        />

        <StatsSection events={data.events} photos={data.photos} expenses={data.expenses} days={days} />

        <footer className="px-6 pt-2 pb-2 text-center">
          <p className="text-[10px] text-lm-body/20">💕 LoveMemory · Made with ❤️ for us</p>
        </footer>
      </main>

      {events.eventModal && (
        <EventModal
          editEvent={events.editEvent} draft={events.eventDraft} setDraft={events.setEventDraft}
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
          onDelete={() => setConfirm({ title: '确认删除事件', message: '事件会删除，账单会一起删掉；照片会保留在相册的「其他照片」里，不会丢失。确定吗？', onConfirm: () => { void events.deleteEvent(); setConfirm(null); } })}
          onClose={() => { if (!eventSaving) events.setEventModal(false); }}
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
          onDeletePhoto={p => withAuth(() => setConfirm({ title: '确认删除照片', message: '删除后无法恢复，确定要删除吗？', onConfirm: () => { void photos.onDelPhoto(p); setConfirm(null); } }))}
          onReorderPhotos={(from, to) => withAuth(() => {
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
          })}
          onSetCover={p => withAuth(() => {
            if (!events.eventDetailId) return;
            void events.setEventCover(events.eventDetailId, p ? (p.displayUrl || p.url) : '');
          })}
          onAddExpense={(d) => expenses.addExpense(events.eventDetailId!, d)}
          onDeleteExpense={id => withAuth(() => setConfirm({ title: '确认删除账单', message: '确定要删除这条账单吗？', onConfirm: () => { void expenses.deleteExpense(id); setConfirm(null); } }))}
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

      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} danger={confirm.danger} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
      <Toast message={toast} />
      <input ref={photos.fileRef} type="file" multiple accept="image/*" className="hidden" onChange={e => photos.onPhotoUpload(e, events.eventDetailId ?? events.selectedEventId)} />
    </>
  );
}
