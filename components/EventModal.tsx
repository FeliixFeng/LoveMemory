'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Event } from '../lib/types';
import { ICONS, MOODS } from '../lib/constants';
import { ALL_CITIES, resolveCity, resolvePlace } from '../lib/place';
import { calcTripDays, getIcon3dUrl, suggestIconId } from '../lib/utils';
import { Overlay } from './ui/Overlay';
import { AlbumIcon, CameraIcon, PinIcon } from './NavIcons';
import { InAppCameraModal } from './InAppCameraModal';
import { EventBadge } from './EventBadge';

type PendingPhoto = {
  id: string;
  file: File;
  previewUrl: string;
};

type ExpandedChip = null | 'date' | 'place' | 'mood';

export type EventDraft = {
  title: string;
  date: string;
  endDate: string;
  desc: string;
  icon: string;
  location: string;
  city: string;
  mood: string;
};

function shortDateLabel(date: string, endDate: string): string {
  if (!date) return '选日期';
  const fmtOne = (d: string) => {
    const dt = new Date(`${d}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return d;
    return `${dt.getMonth() + 1}月${dt.getDate()}日`;
  };
  if (endDate && endDate > date) {
    return `${fmtOne(date)} - ${fmtOne(endDate)}`;
  }
  return fmtOne(date);
}

export function EventModal({
  editEvent, draft, setDraft, homeCity = '', initialPendingFiles, saving = false, savingLabel = '', onSave, onDelete, onClose
}: {
  editEvent: Event | null;
  draft: EventDraft;
  setDraft: (fn: (d: EventDraft) => EventDraft) => void;
  homeCity?: string;
  initialPendingFiles?: File[];
  saving?: boolean;
  savingLabel?: string;
  onSave: (pendingFiles: File[]) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const resolvedCity = resolveCity(draft.city);
  const [iconOpen, setIconOpen] = useState(false);
  const [iconManual, setIconManual] = useState(Boolean(editEvent));
  const [expanded, setExpanded] = useState<ExpandedChip>(null);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityManual, setCityManual] = useState(Boolean(editEvent));
  const [showEndDate, setShowEndDate] = useState(Boolean(draft.endDate));
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>(() => {
    if (editEvent || !initialPendingFiles?.length) return [];
    return initialPendingFiles.map((file, idx) => ({
      id: `init-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file)
    }));
  });
  const [cameraOpen, setCameraOpen] = useState(false);
  const albumInputRef = useRef<HTMLInputElement>(null);
  const pendingUrlsRef = useRef<string[]>(pendingPhotos.map(p => p.previewUrl));

  useEffect(() => {
    setCityManual(Boolean(editEvent));
    setShowEndDate(Boolean(editEvent?.endDate));
    setCityPickerOpen(false);
    setCityQuery('');
    setExpanded(null);
    setIconOpen(false);
    setIconManual(Boolean(editEvent));
  }, [editEvent?.id]);

  useEffect(() => {
    return () => {
      for (const url of pendingUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      pendingUrlsRef.current = [];
    };
  }, []);

  function appendFiles(files: File[]) {
    if (!files.length) return;
    const added: PendingPhoto[] = files.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      pendingUrlsRef.current.push(previewUrl);
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl
      };
    });
    setPendingPhotos(prev => [...prev, ...added]);
  }

  function addPendingFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    e.target.value = '';
    appendFiles(files);
  }

  function removePendingPhoto(id: string) {
    setPendingPhotos(prev => {
      const target = prev.find(p => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        pendingUrlsRef.current = pendingUrlsRef.current.filter(u => u !== target.previewUrl);
      }
      return prev.filter(p => p.id !== id);
    });
  }

  const currentIcon = ICONS.find(i => i.id === draft.icon) || ICONS[0];
  const currentMood = MOODS.find(m => m.id === draft.mood) || null;
  const tripDays = calcTripDays(draft.date, draft.endDate);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return ALL_CITIES.slice(0, 24);
    return ALL_CITIES.filter(
      item => item.city.toLowerCase().includes(q) || item.province.toLowerCase().includes(q)
    ).slice(0, 32);
  }, [cityQuery]);

  function selectCity(cityName: string) {
    setCityManual(true);
    setDraft(d => ({ ...d, city: cityName }));
    setCityPickerOpen(false);
    setCityQuery('');
  }

  function toggleChip(chip: Exclude<ExpandedChip, null>) {
    setIconOpen(false);
    setExpanded(prev => (prev === chip ? null : chip));
  }

  const placeLabel = draft.location.trim() || resolvedCity?.city || '';

  return (
    <Overlay
      onClose={onClose}
      layer="modal"
      panelClassName="w-full sm:max-w-md bg-lm-bg rounded-t-3xl sm:rounded-3xl max-h-[86dvh] overflow-hidden flex flex-col sm:shadow-2xl"
    >
      <div className="w-10 h-1 bg-lm-line rounded-full mx-auto mt-3 shrink-0 sm:hidden" />

      {/* Minimal Header */}
      <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
        <span className="text-[12px] font-medium text-lm-body/55 tracking-[0.04em]">
          {editEvent ? '编辑回忆' : '新回忆'}
        </span>
        <div className="flex items-center gap-1.5">
          {editEvent && (
            <button
              type="button"
              onClick={onDelete}
              className="px-2.5 py-1 rounded-full text-[11px] text-red-500/80 hover:text-red-600 hover:bg-red-50/70 transition-colors"
            >
              删除
            </button>
          )}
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
      </div>

      {/* Main Clean Writing Canvas */}
      <div className="flex-1 overflow-y-auto px-5 pb-4 space-y-4">
        {/* Title + icon badge */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setExpanded(null);
              setIconOpen(o => !o);
            }}
            title="点击更换图标"
            aria-expanded={iconOpen}
            className="relative shrink-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/50 active:scale-95 transition-transform"
          >
            <EventBadge iconId={currentIcon.id} size="lg" />
            <span
              aria-hidden
              className="absolute -right-1 -bottom-1 w-[17px] h-[17px] rounded-full bg-white border border-lm-line/80 shadow-xs flex items-center justify-center text-lm-body/60"
            >
              <svg
                className={`w-2.5 h-2.5 transition-transform duration-200 ${iconOpen ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 9l7 7 7-7" />
              </svg>
            </span>
          </button>
          <input
            type="text"
            name="memory-title"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            data-form-type="other"
            data-lpignore="true"
            data-1p-ignore
            placeholder="这一刻叫什么名字…"
            value={draft.title}
            onChange={e => {
              const title = e.target.value;
              const suggested = !editEvent && !iconManual ? suggestIconId(title) : null;
              setDraft(d => ({ ...d, title, ...(suggested ? { icon: suggested } : {}) }));
            }}
            className="flex-1 min-w-0 bg-transparent text-[21px] sm:text-[22px] font-bold font-serif-cn leading-snug text-lm-ink outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/30 rounded-lg placeholder:text-lm-body/28 placeholder:font-normal py-0.5 px-1 -mx-1"
          />
        </div>

        {/* Icon picker (collapsed by default, 6+6 balanced for 12 curated icons) */}
        {iconOpen && (
          <div className="p-3 rounded-2xl bg-white/75 border border-lm-line/55 animate-[fadeIn_0.18s_ease-out]">
            <div className="grid grid-cols-6 gap-1.5">
              {ICONS.map(ic => {
                const on = draft.icon === ic.id;
                return (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => {
                      setIconManual(true);
                      setDraft(d => ({ ...d, icon: ic.id }));
                      setIconOpen(false);
                    }}
                    title={ic.label}
                    aria-pressed={on}
                    className={`aspect-square rounded-[10px] flex items-center justify-center text-[15px] border transition-[background-color,border-color,box-shadow] ${
                      on
                        ? 'bg-gradient-to-br from-lm-accent/30 to-lm-accent-deep/15 border-lm-accent/60 shadow-[0_2px_8px_rgba(204,146,102,0.25)]'
                        : 'bg-white/70 border-transparent hover:border-lm-line hover:bg-white'
                    }`}
                  >
                    <img
                      src={getIcon3dUrl(ic.id)}
                      alt={ic.label}
                      className="w-7 h-7 object-contain drop-shadow-[0_1px_2px_rgba(44,36,32,0.16)]"
                      draggable={false}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Photos (clean strip when creating new event) */}
        {!editEvent && (
          <div>
            <input
              ref={albumInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={addPendingFiles}
            />

            {cameraOpen && (
              <InAppCameraModal
                onCapture={(file) => {
                  appendFiles([file]);
                  setCameraOpen(false);
                }}
                onFallbackAlbum={() => {
                  setCameraOpen(false);
                  albumInputRef.current?.click();
                }}
                onClose={() => setCameraOpen(false)}
              />
            )}

            {pendingPhotos.length > 0 ? (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {pendingPhotos.map((item, idx) => (
                  <div
                    key={item.id}
                    className="relative w-[72px] h-[72px] shrink-0 rounded-xl overflow-hidden bg-lm-line/20 border border-lm-line/50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute left-1 bottom-1 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px] leading-none">
                        封面
                      </span>
                    )}
                    {!saving && (
                      <button
                        type="button"
                        aria-label="移除照片"
                        onClick={() => removePendingPhoto(item.id)}
                        className="absolute right-1 top-1 w-5 h-5 rounded-full bg-black/55 text-white text-[11px] leading-none flex items-center justify-center hover:bg-black/75 transition-colors"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {!saving && (
                  <button
                    type="button"
                    onClick={() => albumInputRef.current?.click()}
                    aria-label="继续添加照片"
                    className="w-[72px] h-[72px] shrink-0 rounded-xl border border-dashed border-lm-accent/35 bg-white/60 text-lm-accent/80 hover:bg-white hover:border-lm-accent/60 flex flex-col items-center justify-center gap-0.5 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" d="M12 5v14m7-7H5" />
                    </svg>
                    <span className="text-[10px]">选图</span>
                  </button>
                )}
                {!saving && (
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    aria-label="继续拍照"
                    className="w-[72px] h-[72px] shrink-0 rounded-xl border border-dashed border-lm-accent/35 bg-white/60 text-lm-accent/80 hover:bg-white hover:border-lm-accent/60 flex flex-col items-center justify-center gap-0.5 transition-colors"
                  >
                    <CameraIcon className="w-4 h-4" />
                    <span className="text-[10px]">拍照</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setCameraOpen(true)}
                  className="lm-glass-chip inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-lm-ink/80 disabled:opacity-50"
                >
                  <CameraIcon className="w-3.5 h-3.5 text-lm-accent" />
                  <span>拍照</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => albumInputRef.current?.click()}
                  className="lm-glass-chip inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-lm-ink/80 disabled:opacity-50"
                >
                  <AlbumIcon className="w-3.5 h-3.5 text-lm-accent" />
                  <span>从相册选</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Free-form journal note (no heavy label box) */}
        <textarea
          name="memory-note"
          autoComplete="off"
          data-form-type="other"
          data-lpignore="true"
          data-1p-ignore
          placeholder="写两句当时的心情或小故事…（选填）"
          value={draft.desc}
          onChange={e => setDraft(d => ({ ...d, desc: e.target.value }))}
          rows={3}
          className="w-full px-3.5 py-2.5 rounded-2xl bg-white/75 border border-lm-line/55 resize-none outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/30 text-[13.5px] leading-[1.8] text-lm-ink placeholder:text-lm-body/32 focus:bg-white focus:border-lm-accent/45 transition-[background-color,border-color,box-shadow]"
        />

        {/* Compact single-row metadata chips: Date / Place / Mood */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => toggleChip('date')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] tabular-nums transition-[background-color,border-color,color] border ${
              expanded === 'date'
                ? 'bg-lm-accent/15 border-lm-accent/50 text-lm-accent-deep font-medium'
                : 'bg-white/75 border-lm-line/65 text-lm-ink/80 hover:border-lm-accent/40'
            }`}
          >
            <span>{shortDateLabel(draft.date, draft.endDate)}</span>
            {tripDays > 1 && <span className="text-[10px] text-lm-accent-deep/80">· {tripDays}天</span>}
          </button>

          <button
            type="button"
            onClick={() => toggleChip('place')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11.5px] max-w-[160px] transition-[background-color,border-color,color] border ${
              expanded === 'place' || placeLabel
                ? 'bg-lm-accent/12 border-lm-accent/40 text-lm-accent-deep font-medium'
                : 'bg-white/75 border-lm-line/65 text-lm-body/65 hover:border-lm-accent/40 hover:text-lm-ink'
            }`}
          >
            <PinIcon className="w-3 h-3 shrink-0" />
            <span className="truncate">{placeLabel || '添加地点'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleChip('mood')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11.5px] transition-[background-color,border-color,color] border ${
              expanded === 'mood' || currentMood
                ? 'bg-lm-accent/12 border-lm-accent/40 text-lm-accent-deep font-medium'
                : 'bg-white/75 border-lm-line/65 text-lm-body/65 hover:border-lm-accent/40 hover:text-lm-ink'
            }`}
          >
            {currentMood ? (
              <>
                <span className="text-[13px] leading-none">{currentMood.emoji}</span>
                <span>{currentMood.label}</span>
              </>
            ) : (
              <span>+ 心情</span>
            )}
          </button>
        </div>

        {/* Progressive disclosure panel — only ONE secondary editor visible at a time */}
        {expanded === 'date' && (
          <div className="p-3.5 rounded-2xl bg-white/80 border border-lm-line/60 space-y-2.5 animate-[fadeIn_0.18s_ease-out]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-lm-body/60 shrink-0">开始日期</span>
              <input
                type="date"
                value={draft.date}
                onChange={e => setDraft(d => ({
                  ...d,
                  date: e.target.value,
                  endDate: d.endDate && e.target.value > d.endDate ? '' : d.endDate
                }))}
                className="bg-lm-bg/80 border border-lm-line/60 rounded-xl px-2.5 py-1.5 text-[12px] text-lm-ink outline-none tabular-nums focus:border-lm-accent"
              />
            </div>

            {showEndDate ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-lm-body/60 shrink-0">结束日期</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    min={draft.date}
                    value={draft.endDate}
                    onChange={e => setDraft(d => ({ ...d, endDate: e.target.value }))}
                    className="bg-lm-bg/80 border border-lm-line/60 rounded-xl px-2.5 py-1.5 text-[12px] text-lm-ink outline-none tabular-nums focus:border-lm-accent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowEndDate(false);
                      setDraft(d => ({ ...d, endDate: '' }));
                    }}
                    className="px-2 py-1 text-[10.5px] text-lm-body/50 hover:text-lm-ink"
                  >
                    单日
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowEndDate(true)}
                className="text-[11px] text-lm-accent-deep hover:underline"
              >
                + 设为跨天旅程
              </button>
            )}
          </div>
        )}

        {expanded === 'place' && (
          <div className="p-3.5 rounded-2xl bg-white/80 border border-lm-line/60 space-y-2.5 animate-[fadeIn_0.18s_ease-out]">
            <input
              type="text"
              name="memory-place"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              data-form-type="other"
              data-lpignore="true"
              data-1p-ignore
              placeholder="具体地名（餐厅 / 景点 / 家里…）"
              value={draft.location}
              onChange={e => {
                const nextLoc = e.target.value;
                if (cityManual) {
                  setDraft(d => ({ ...d, location: nextLoc }));
                } else {
                  const guessed = resolvePlace(nextLoc)?.city || '';
                  setDraft(d => ({ ...d, location: nextLoc, city: guessed }));
                }
              }}
              className="w-full bg-lm-bg/70 border border-lm-line/60 rounded-xl px-3 py-2 text-[12.5px] text-lm-ink outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/30 placeholder:text-lm-body/35 focus:border-lm-accent"
            />

            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              {resolvedCity ? (
                <>
                  <span className="text-lm-accent-deep/85 truncate">
                    地图定位：{resolvedCity.city} · {resolvedCity.province}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCityPickerOpen(o => !o)}
                      className="text-lm-accent hover:underline"
                    >
                      更改
                    </button>
                    <button
                      type="button"
                      onClick={() => selectCity('')}
                      className="text-lm-body/50 hover:text-lm-ink"
                    >
                      日常
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-lm-body/45 truncate">
                    日常记忆（不上地图）
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {homeCity && (
                      <button
                        type="button"
                        onClick={() => selectCity(homeCity)}
                        className="px-2 py-0.5 rounded-full bg-lm-accent/12 text-lm-accent-deep"
                      >
                        {homeCity}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCityPickerOpen(o => !o)}
                      className="px-2 py-0.5 rounded-full bg-white border border-lm-line/70 text-lm-body/70"
                    >
                      {cityPickerOpen ? '收起' : '选城市'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {cityPickerOpen && (
              <div className="pt-2 border-t border-lm-line/40 space-y-2">
                <input
                  type="text"
                  name="memory-city-search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore
                  value={cityQuery}
                  onChange={e => setCityQuery(e.target.value)}
                  placeholder="搜城市或省份…"
                  className="w-full bg-white border border-lm-line/60 rounded-xl px-2.5 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/30 focus:border-lm-accent"
                />
                <div className="max-h-32 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-1.5 pr-1">
                  {filteredCities.map(item => {
                    const active = draft.city === item.city;
                    return (
                      <button
                        key={item.city}
                        type="button"
                        onClick={() => selectCity(item.city)}
                        className={`px-2 py-1.5 rounded-lg text-left transition-[background-color,border-color,color] border ${
                          active
                            ? 'bg-lm-accent/15 border-lm-accent/50 text-lm-accent-deep font-medium'
                            : 'bg-white border-transparent hover:border-lm-line text-lm-ink'
                        }`}
                      >
                        <div className="text-[11px] truncate">{item.city}</div>
                        <div className="text-[10px] text-lm-body/45 truncate">{item.province}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {expanded === 'mood' && (
          <div className="p-3 rounded-2xl bg-white/80 border border-lm-line/60 flex gap-1.5 flex-wrap animate-[fadeIn_0.18s_ease-out]">
            {MOODS.map(m => {
              const on = draft.mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setDraft(d => ({ ...d, mood: d.mood === m.id ? '' : m.id }));
                    setExpanded(null);
                  }}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-1 pl-1.5 pr-2.5 h-7 rounded-full text-[11px] whitespace-nowrap transition-[background-color,border-color,color] ${
                    on
                      ? 'lm-fab-warm font-medium'
                      : 'bg-lm-bg/80 text-lm-body/70 border border-lm-line/50 hover:bg-white hover:text-lm-ink'
                  }`}
                >
                  <span className="text-[13px] leading-none">{m.emoji}</span>
                  {m.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="shrink-0 px-5 py-3.5 border-t border-lm-line/45 bg-lm-bg/95 backdrop-blur-xl flex gap-2.5 sm:justify-end pb-[calc(env(safe-area-inset-bottom)_+_0.875rem)] sm:pb-3.5">
        <button
          type="button"
          disabled={saving}
          onClick={onClose}
          className="flex-1 sm:flex-none h-10 px-6 rounded-full text-[13px] text-lm-body/70 hover:text-lm-ink hover:bg-white/75 disabled:opacity-50 transition-colors"
        >
          取消
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => onSave(pendingPhotos.map(p => p.file))}
          className="lm-fab-warm flex-1 sm:flex-none h-10 px-7 rounded-full text-[13px] font-medium disabled:opacity-70 inline-flex items-center justify-center gap-1.5"
        >
          {saving && (
            <svg className="w-3.5 h-3.5 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z" />
            </svg>
          )}
          <span>
            {saving
              ? (savingLabel || '保存中…')
              : editEvent
                ? '保存修改'
                : pendingPhotos.length > 0
                  ? `保存回忆 (${pendingPhotos.length})`
                  : '保存回忆'}
          </span>
        </button>
      </div>
    </Overlay>
  );
}
