'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HomeIcon, AlbumIcon, MapIcon, HeartIcon } from './NavIcons';

const LEFT_TABS = [
  { href: '/', Icon: HomeIcon, label: '首页' },
  { href: '/album', Icon: AlbumIcon, label: '相册' },
];

const RIGHT_TABS = [
  { href: '/footprint', Icon: MapIcon, label: '足迹' },
  { href: '/wishes', Icon: HeartIcon, label: '纪念' },
];

export function BottomTabBar({ onAdd }: { onAdd: () => void }) {
  const pathname = usePathname();

  function renderTab(tab: { href: string; Icon: React.ComponentType<{ className?: string }>; label: string }) {
    const active = pathname === tab.href || (tab.href === '/wishes' && pathname === '/capsule');
    return (
      <Link
        key={tab.href}
        href={tab.href}
        className={`relative flex flex-col items-center justify-center gap-[3.5px] flex-1 h-full transition-colors duration-250 active:scale-[0.94] ${active ? 'text-lm-accent-deep' : 'text-lm-ink-strong/55 hover:text-lm-ink-strong/80'}`}
      >
        <span
          className={`flex items-center justify-center w-12 h-[28px] rounded-full transition-all duration-300 ${
            active ? 'lm-glass-pill' : ''
          }`}
        >
          <tab.Icon className={`w-[18px] h-[18px] leading-none transition-transform duration-300 ${active ? 'scale-[1.06]' : ''}`} />
        </span>
        <span className={`text-[10px] leading-none tracking-[0.03em] transition-all duration-300 ${active ? 'font-semibold' : 'font-medium'}`}>{tab.label}</span>
      </Link>
    );
  }

  return (
    <nav className="lm-glass-bar-bottom fixed bottom-0 left-0 right-0 z-40 md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around items-center h-[60px] max-w-lg mx-auto px-2">
        {LEFT_TABS.map(renderTab)}

        <div className="flex items-center justify-center flex-1 h-full">
          <button
            type="button"
            onClick={onAdd}
            aria-label="记下此刻"
            className="lm-fab-warm w-[52px] h-[52px] -mt-4 rounded-full flex items-center justify-center ring-[4px] ring-[#FBF8F4]"
          >
            <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth={2.15} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
            </svg>
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
