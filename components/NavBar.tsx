'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HomeIcon, AlbumIcon, MapIcon, HeartIcon, MoreIcon, LockIcon, UnlockIcon } from './NavIcons';

const NAV_LINKS = [
  { href: '/', label: '首页', Icon: HomeIcon },
  { href: '/album', label: '相册', Icon: AlbumIcon },
  { href: '/footprint', label: '足迹', Icon: MapIcon },
  { href: '/wishes', label: '纪念', Icon: HeartIcon },
  { href: '/more', label: '更多', Icon: MoreIcon },
];

export function NavBar({ isAuthenticated, onSettings, onPin, onAdd, coupleNames }: { isAuthenticated: boolean; onSettings?: () => void; onPin?: () => void; onAdd?: () => void; coupleNames?: string[] }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  /* 设置里填了名字就显示「敏 · 芮」，没填回退 OUR STORY */
  const namesLabel = (coupleNames || []).filter(Boolean).join(' · ');

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      if (y < 48) setHidden(false);
      else if (y > lastY.current + 4) setHidden(true);
      else if (y < lastY.current - 4) setHidden(false);
      lastY.current = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`lm-glass-bar-top fixed top-0 left-0 right-0 z-40 transition-transform duration-300 ease-out ${pathname === '/' ? 'hidden md:block' : ''} ${hidden ? '-translate-y-full md:translate-y-0' : ''}`}>
      <div className="max-w-lg md:max-w-3xl lg:max-w-6xl mx-auto flex items-center px-4 py-2.5">
        {/* Desktop: logo + links (left-aligned) */}
        <div className="hidden md:flex items-center gap-2 min-w-0">
          <Link href="/" className="shrink-0">
            <span className="text-base font-bold text-gradient font-serif-cn">珍藏回忆</span>
          </Link>
          {namesLabel && (
            <span className="text-[10px] tracking-[0.18em] text-lm-accent/80 font-display shrink-0">{namesLabel}</span>
          )}
          <span className="w-px h-4 bg-lm-accent/35 mx-1" />
          <div
            className="lm-seg"
            style={{ gridTemplateColumns: `repeat(${NAV_LINKS.length}, minmax(0, 1fr))` }}
          >
            {(() => {
              const activeIdx = NAV_LINKS.findIndex(l => l.href === pathname);
              if (activeIdx === -1) return null;
              return (
                <span
                  aria-hidden
                  className="lm-seg-thumb"
                  style={{
                    width: `calc((100% - 6px) / ${NAV_LINKS.length})`,
                    transform: `translateX(${activeIdx * 100}%)`,
                  }}
                />
              );
            })()}
            {NAV_LINKS.map(link => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-selected={active}
                  className="lm-seg-btn px-3 py-1.5 text-xs rounded-full flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/40"
                >
                  <link.Icon className={`w-[15px] h-[15px] leading-none transition-transform duration-200 ${active ? 'scale-[1.06]' : ''}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Mobile: balanced spacer so centered title stays dead-center */}
        <div className="w-[70px] shrink-0 md:hidden" aria-hidden />

        {/* Mobile: centered title */}
        <div className="flex md:hidden flex-1 flex-col items-center">
          <Link href="/">
            <span className="text-lg font-bold text-gradient font-serif-cn">珍藏回忆</span>
          </Link>
          <span className="text-[10px] text-lm-accent tracking-[0.2em] uppercase font-display leading-none mt-0.5">{namesLabel || 'OUR STORY'}</span>
        </div>

        {/* Desktop: spacer */}
        <div className="hidden md:block flex-1" />

        {/* Right: quick add (desktop), more (mobile), date & auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto md:ml-0">
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="lm-header-cta hidden md:inline-flex shrink-0"
            >
              <span className="lm-header-cta-orb">
                <svg className="w-[13px] h-[13px]" fill="none" stroke="currentColor" strokeWidth={2.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
                </svg>
              </span>
              <span className="text-xs font-semibold tracking-[0.02em]">记下此刻</span>
            </button>
          )}
          <span className="hidden md:block w-px h-4 bg-lm-line/80 mx-1" aria-hidden />
          <div className="hidden md:flex flex-col items-end mr-1">
            <span className="text-[10px] font-medium tracking-[0.16em] text-lm-accent/85 uppercase font-display leading-none mb-0.5">TODAY</span>
            <span suppressHydrationWarning className="text-[11.5px] font-semibold text-lm-ink tabular-nums leading-none">{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <Link
            href="/more"
            aria-label="更多与设置"
            className={`md:hidden w-8 h-8 rounded-full flex items-center justify-center ${pathname === '/more' ? 'lm-glass-pill text-lm-accent-deep' : 'lm-glass-icon-btn'}`}
          >
            <MoreIcon className="w-4 h-4" />
          </Link>
          <button
            suppressHydrationWarning
            onClick={onPin}
            aria-label={isAuthenticated ? '锁定编辑' : '验证 PIN 解锁'}
            className={`w-8 h-8 rounded-full flex items-center justify-center ${isAuthenticated ? 'bg-[#EFF4F0]/95 border border-[#BDD0C0] text-[#3F6A48] shadow-xs active:scale-[0.93] transition-transform' : 'lm-glass-icon-btn'}`}
          >
            {isAuthenticated ? <UnlockIcon className="w-[15px] h-[15px]" /> : <LockIcon className="w-[15px] h-[15px]" />}
          </button>
          {onSettings && (
            <button type="button" onClick={onSettings} aria-label="打开设置" className="lm-glass-icon-btn w-8 h-8 rounded-full flex items-center justify-center">
              <MoreIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
