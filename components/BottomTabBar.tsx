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
        aria-selected={active}
        className="lm-seg-btn flex flex-col items-center justify-center gap-0.5 flex-1 h-[46px] rounded-[23px] text-[10px] leading-none tracking-[0.03em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/40"
      >
        <tab.Icon className={`w-[17px] h-[17px] leading-none transition-transform duration-200 ${active ? 'scale-[1.05]' : ''}`} />
        <span>{tab.label}</span>
      </Link>
    );
  }

  return (
    <nav className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 z-40 md:hidden pointer-events-none">
      <div className="lm-glass-dock pointer-events-auto relative overflow-visible grid grid-cols-5 items-center h-[56px] max-w-[420px] mx-auto px-[6px] rounded-[28px]">
        {/* Bright G3 Liquid Glass sliding thumb with spring physics */}
        {activeSlot !== null && (
          <span
            aria-hidden
            className="lm-dock-thumb"
            style={{
              width: 'calc((100% - 12px) / 5)',
              transform: `translateX(${activeSlot * 100}%)`,
            }}
          />
        )}

        {LEFT_TABS.map(renderTab)}

        {/* Center 3B Blush Rose orb: bottom edge flush with Dock, rising gracefully above */}
        <div className="relative z-20 flex items-end justify-center h-[56px] pb-[3px]">
          <button
            type="button"
            onClick={onAdd}
            aria-label="记下此刻"
            className="lm-blush-orb relative overflow-hidden w-[58px] h-[58px] shrink-0 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/50"
          >
            <svg className="w-[24px] h-[24px]" fill="none" stroke="currentColor" strokeWidth={2.3} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
            </svg>
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
