'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HomeIcon, AlbumIcon, MapIcon, HeartIcon } from './NavIcons';

const LEFT_TABS = [
  { href: '/', Icon: HomeIcon, label: '首页', slot: 0 },
  { href: '/album', Icon: AlbumIcon, label: '相册', slot: 1 },
];

const RIGHT_TABS = [
  { href: '/footprint', Icon: MapIcon, label: '足迹', slot: 3 },
  { href: '/wishes', Icon: HeartIcon, label: '纪念', slot: 4 },
];

function resolveActiveSlot(pathname: string): number | null {
  if (pathname === '/') return 0;
  if (pathname === '/album') return 1;
  if (pathname === '/footprint') return 3;
  if (pathname === '/wishes' || pathname === '/capsule') return 4;
  return null;
}

export function BottomTabBar({ onAdd }: { onAdd: () => void }) {
  const pathname = usePathname();
  const activeSlot = resolveActiveSlot(pathname);

  function renderTab(tab: { href: string; Icon: React.ComponentType<{ className?: string }>; label: string; slot: number }) {
    const active = activeSlot === tab.slot;
    return (
      <Link
        key={tab.href}
        href={tab.href}
        className={`relative z-10 flex flex-col items-center justify-center gap-[3px] flex-1 h-[48px] rounded-[24px] transition-[color,transform] duration-200 active:scale-[0.94] ${active ? 'text-lm-accent-deep' : 'text-lm-ink-strong/55 hover:text-lm-ink-strong/80'}`}
      >
        <tab.Icon className={`w-[18px] h-[18px] leading-none transition-transform duration-200 ${active ? 'scale-[1.05]' : ''}`} />
        <span className={`text-[10px] leading-none tracking-[0.03em] transition-colors duration-200 ${active ? 'font-semibold' : 'font-medium'}`}>{tab.label}</span>
      </Link>
    );
  }

  return (
    <nav className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 z-40 md:hidden pointer-events-none">
      <div className="lm-glass-dock pointer-events-auto relative flex items-center h-[62px] max-w-[420px] mx-auto px-[7px] rounded-[31px]">
        {/* Sliding full-height active capsule — wraps both icon & label cleanly */}
        {activeSlot !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-[7px] left-[7px] w-[calc((100%_-_14px)/5)] h-[48px] px-[2px] transition-transform duration-300"
            style={{
              transform: `translateX(${activeSlot * 100}%)`,
              transitionTimingFunction: 'var(--lm-ease)',
            }}
          >
            <span className="lm-glass-pill block w-full h-full rounded-[24px]" />
          </div>
        )}

        {LEFT_TABS.map(renderTab)}

        <div className="relative z-10 flex items-center justify-center flex-1 h-[48px]">
          <button
            type="button"
            onClick={onAdd}
            aria-label="记下此刻"
            className="lm-fab-warm w-[44px] h-[44px] rounded-full flex items-center justify-center"
          >
            <svg className="w-[20px] h-[20px]" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
            </svg>
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
