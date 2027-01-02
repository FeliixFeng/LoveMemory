'use client';

import { useEffect, useState } from 'react';
import type { HeroSlide } from '../lib/constants';
import { getMoodPalette } from '../lib/mood-palette';
import { SafeImage } from './SafeImage';

/* 三层固定 GPU 背景栈（实机拖拽零掉帧）：
   1. 底层：复用现有 hero1–hero6 超大模糊低透明光影（双图零闪灰交叉淡入）
   2. 中层：按当前拍立得图标绑定 5 组温柔情绪色光（750ms 平滑过渡）+ 暖白纱罩
   3. 表层：4.5% 极轻棉纸颗粒纹理（零额外请求） */
export function AmbientBackdrop({
  heroImages,
  activeIconId,
}: {
  heroImages: (string | HeroSlide)[];
  activeIconId: string;
}) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<number, boolean>>({});
  const nextIdx = heroImages.length > 1 ? (heroIdx + 1) % heroImages.length : heroIdx;

  useEffect(() => {
    if (heroImages.length <= 1) return;
    const t = setInterval(() => {
      setHeroIdx(curr => {
        const candidate = (curr + 1) % heroImages.length;
        if (!loadedMap[candidate]) return curr;
        setPrevIdx(curr);
        return candidate;
      });
    }, 8000);
    return () => clearInterval(t);
  }, [heroImages.length, loadedMap]);

  useEffect(() => {
    if (prevIdx === null) return;
    const timer = setTimeout(() => setPrevIdx(null), 1700);
    return () => clearTimeout(timer);
  }, [prevIdx]);

  function markLoaded(idx: number) {
    setLoadedMap(prev => (prev[idx] ? prev : { ...prev, [idx]: true }));
  }

  const palette = getMoodPalette(activeIconId);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-lm-bg">
      {/* Layer 1: Existing hero photos softly blurred at low opacity */}
      <div
        className="absolute -inset-12"
        style={{
          filter: 'blur(40px) saturate(1.24)',
          opacity: 0.30,
          transform: 'translateZ(0)',
        }}
      >
        {heroImages.map((img, i) => {
          const isCurrent = heroIdx === i;
          const isPrev = prevIdx === i && prevIdx !== heroIdx;
          const isNext = nextIdx === i && nextIdx !== heroIdx;
          if (!isCurrent && !isPrev && !isNext) return null;
          const style = {
            opacity: isCurrent || isPrev ? 1 : 0,
            zIndex: isCurrent ? 1 : isPrev ? 0 : -1,
            transition: isCurrent ? 'opacity 1.6s ease-in-out' : 'none',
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
      </div>

      {/* Layer 2: Mood-bound ambient color glow (transitions gently on card flip) */}
      <div
        className="absolute -inset-10"
        style={{
          background: palette.ambient,
          filter: 'blur(28px)',
          transition: 'background 750ms ease',
          transform: 'translateZ(0)',
        }}
      />

      {/* Warm cream veil keeping text & Polaroids razor sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 80% at 50% 45%, rgba(251,248,244,0.38) 0%, rgba(251,248,244,0.60) 72%, rgba(251,248,244,0.74) 100%)',
        }}
      />

      {/* Layer 3: Ultra-light matte cotton-paper grain */}
      <div className="lm-paper-grain-overlay absolute inset-0" />
    </div>
  );
}
