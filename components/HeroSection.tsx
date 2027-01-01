'use client';

import { useEffect, useState, useMemo } from 'react';
import { LoveQuote, Countdown } from '../lib/types';
import { HeroSlide } from '../lib/constants';
import { fmt } from '../lib/utils';
import { SafeImage } from './SafeImage';

export function HeroSection({
  heroImages, animDays, nextDays, startDate, quotes, countdowns,
  onHeroUpload, heroRef, children
}: {
  heroImages: (string | HeroSlide)[]; animDays: number; nextDays: number; startDate: string;
  quotes: LoveQuote[];
  countdowns: Countdown[];
  onHeroUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  heroRef: React.RefObject<any>;
  children?: React.ReactNode;
}) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<number, boolean>>({});
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [countdownIdx, setCountdownIdx] = useState(0);

  const nextIdx = heroImages.length > 1 ? (heroIdx + 1) % heroImages.length : heroIdx;

  // Seamless crossfade with zero grey flash:
  // keep prevIdx solidly at opacity:1 underneath while heroIdx fades in on top,
  // and only advance once nextIdx has finished loading.
  useEffect(() => {
    if (heroImages.length <= 1) return;
    const t = setInterval(() => {
      setHeroIdx(curr => {
        const candidate = (curr + 1) % heroImages.length;
        if (!loadedMap[candidate]) return curr;
        setPrevIdx(curr);
        return candidate;
      });
    }, 6000);
    return () => clearInterval(t);
  }, [heroImages.length, loadedMap]);

  // Unmount prevIdx only after the 1.5s crossfade completes
  useEffect(() => {
    if (prevIdx === null) return;
    const timer = setTimeout(() => setPrevIdx(null), 1600);
    return () => clearTimeout(timer);
  }, [prevIdx]);

  function markLoaded(idx: number) {
    setLoadedMap(prev => (prev[idx] ? prev : { ...prev, [idx]: true }));
  }

  useEffect(() => {
    if (quotes.length <= 1) return;
    const t = setInterval(() => setQuoteIdx(i => (i + 1) % quotes.length), 4500);
    return () => clearInterval(t);
  }, [quotes.length]);

  useEffect(() => {
    if (countdowns.length <= 1) return;
    const t = setInterval(() => setCountdownIdx(i => (i + 1) % countdowns.length), 3500);
    return () => clearInterval(t);
  }, [countdowns.length]);

  // Calculate days remaining for each countdown
  const countdownDays = useMemo(() => {
    return countdowns.map(c => {
      if (!c.date) return Infinity;
      const now = new Date();
      const target = new Date(`${c.date}T00:00:00`);
      // Find next occurrence (this year or next)
      let next = new Date(now.getFullYear(), target.getMonth(), target.getDate());
      if (next.getTime() < now.getTime()) next.setFullYear(next.getFullYear() + 1);
      return Math.ceil((next.getTime() - now.getTime()) / 86400000);
    });
  }, [countdowns]);

  return (
    <section className="relative rounded-3xl overflow-hidden shadow-lg bg-[#2C2420] h-[clamp(360px,50svh,420px)] md:h-[clamp(350px,46svh,430px)] lg:h-[clamp(430px,52svh,500px)]" style={{ animation: 'fadeIn 0.45s cubic-bezier(0.22,1,0.36,1)' }}>
      {/* Image layer - prevIdx holds solidly underneath, heroIdx fades in on top, nextIdx preloads hidden */}
      {heroImages.map((img, i) => {
        const isCurrent = heroIdx === i;
        const isPrev = prevIdx === i && prevIdx !== heroIdx;
        const isNext = nextIdx === i && nextIdx !== heroIdx;
        if (!isCurrent && !isPrev && !isNext) return null;
        const style = {
          opacity: isCurrent || isPrev ? 1 : 0,
          zIndex: isCurrent ? 1 : isPrev ? 0 : -1,
          transition: isCurrent ? 'opacity 1.5s ease-in-out' : 'none'
        };
        if (typeof img === 'string') {
          return (
            <SafeImage
              key={i}
              src={img}
              alt=""
              fill
              sizes="100vw"
              loading="eager"
              decoding="async"
              unoptimized
              onLoad={() => markLoaded(i)}
              className="object-cover"
              style={style}
            />
          );
        }
        return (
          <picture key={i}>
            <source media="(max-width: 767px)" srcSet={img.mobile} />
            <SafeImage
              src={img.web}
              alt=""
              fill
              sizes="100vw"
              loading="eager"
              decoding="async"
              unoptimized
              onLoad={() => markLoaded(i)}
              className="object-cover"
              style={style}
            />
          </picture>
        );
      })}

      {/* Top soft vignette for countdown ticket legibility */}
      <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-black/28 to-transparent z-[1]" />

      {/* 文字区暗斑：只在中央文字块后面聚焦压一层，提升亮日落/雪山封面的白字对比度 */}
      <div
        aria-hidden
        className="absolute inset-0 z-[2]"
        style={{ background: 'radial-gradient(ellipse 68% 54% at 50% 34%, rgba(0,0,0,0.46), rgba(0,0,0,0.18) 56%, transparent 80%)' }}
      />

      {/* Countdown ticket - top right (minimal translucent glass, no system emojis) */}
      {nextDays > 0 && (
        <div className="absolute top-3 right-3 md:top-4 md:right-4 z-10">
          <div
            className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-2xl text-center border border-white/25 min-w-[68px] md:min-w-[78px]"
            style={{
              background: 'linear-gradient(145deg, rgba(255,255,255,0.18), rgba(255,255,255,0.06) 55%, rgba(255,240,228,0.10))',
              backdropFilter: 'blur(14px) saturate(1.3)',
              WebkitBackdropFilter: 'blur(14px) saturate(1.3)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.38), 0 4px 14px rgba(0,0,0,0.14)'
            }}
          >
            {countdowns.length > 0 ? (
              <>
                <div className="text-[10px] tracking-[0.04em] text-white/84 mb-0.5 truncate max-w-[84px]">
                  {countdowns[countdownIdx]?.label || '倒计时'}
                </div>
                <div className="text-[19px] md:text-[21px] font-semibold text-white leading-none tabular-nums" style={{ fontFamily: 'var(--lm-font-display)', textShadow: '0 2px 10px rgba(0,0,0,0.45)' }}>
                  {countdownDays[countdownIdx] === Infinity ? '--' : countdownDays[countdownIdx]}
                </div>
                <div className="text-[10px] tracking-[0.08em] text-white/70 mt-0.5">天后</div>
              </>
            ) : (
              <>
                <div className="text-[10px] tracking-[0.04em] text-white/84 mb-0.5">纪念日</div>
                <div className="text-[19px] md:text-[21px] font-semibold text-white leading-none tabular-nums" style={{ fontFamily: 'var(--lm-font-display)', textShadow: '0 2px 10px rgba(0,0,0,0.45)' }}>
                  {nextDays}
                </div>
                <div className="text-[10px] tracking-[0.08em] text-white/70 mt-0.5">天后</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Info overlay - editorial poster stack */}
      <div className="absolute inset-0 flex flex-col items-center text-white text-center z-[4] px-6 pointer-events-none pt-12 md:pt-10">
        <span
          className="text-[10px] md:text-[11px] font-medium text-white/80 tracking-[0.38em] uppercase"
          style={{ fontFamily: 'var(--lm-font-display)', textShadow: '0 1px 8px rgba(0,0,0,0.4)' }}
        >
          TOGETHER FOR
        </span>
        <div className="flex items-baseline mt-1.5">
          <span
            className="text-[58px] md:text-[74px] font-semibold leading-[0.95] tracking-[-0.02em] tabular-nums"
            style={{ fontFamily: 'var(--lm-font-serif)', textShadow: '0 4px 20px rgba(0,0,0,0.48), 0 0 40px rgba(0,0,0,0.2)' }}
          >
            {animDays}
          </span>
          <span
            className="text-[17px] md:text-[20px] font-light italic text-white/75 ml-2.5 mb-1 tracking-[0.04em]"
            style={{ fontFamily: 'var(--lm-font-display)', textShadow: '0 2px 12px rgba(0,0,0,0.45)' }}
          >
            Days
          </span>
        </div>

        <span aria-hidden className="w-8 h-px bg-white/40 my-3 rounded-full" />

        {quotes.length > 0 && (
          <p
            className="text-[12px] md:text-[13.5px] text-white/90 tracking-[0.06em] max-w-[85%] truncate"
            style={{ fontFamily: 'var(--lm-font-serif)', textShadow: '0 2px 12px rgba(0,0,0,0.55)' }}
          >
            {quotes[quoteIdx]?.content}
          </p>
        )}

        <div
          className="flex items-center gap-2.5 mt-2.5 text-[10.5px] md:text-[11px] tracking-[0.14em] text-white/75 uppercase tabular-nums"
          style={{ fontFamily: 'var(--lm-font-display)', textShadow: '0 1px 8px rgba(0,0,0,0.5)' }}
        >
          <span>{fmt(startDate)}</span>
          <span aria-hidden className="w-1 h-1 rounded-full bg-white/50" />
          <span className="tracking-[0.08em]">下次纪念 {nextDays} 天</span>
        </div>
      </div>

      {/* Timeline overlay - bottom of image */}
      {children && (
        <div className="absolute bottom-0 left-0 right-0 z-[3] bg-gradient-to-t from-black/60 via-black/24 to-transparent pt-12 pb-3">
          {children}
        </div>
      )}

      <input ref={heroRef} type="file" accept="image/*" className="hidden" onChange={onHeroUpload} />
    </section>
  );
}
