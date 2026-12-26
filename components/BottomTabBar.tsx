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
        className={`relative flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors duration-300 ${active ? 'text-lm-accent-deep' : 'text-lm-ink-strong/40'}`}
      >
        <span
          className={`flex items-center justify-center w-10 h-[26px] rounded-full transition-all duration-300 ${
            active ? 'lm-glass-pill' : ''
          }`}
        >
          <tab.Icon className={`w-[18px] h-[18px] leading-none transition-transform duration-300 ${active ? 'scale-110' : ''}`} />
        </span>
        <span className={`text-[10px] leading-none transition-all duration-300 ${active ? 'font-semibold' : ''}`}>{tab.label}</span>
      </Link>
    );
  }

  return (
    <nav className="lm-glass-bar-bottom fixed bottom-0 left-0 right-0 z-40 md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around items-center h-14 max-w-lg mx-auto px-1">
        {LEFT_TABS.map(renderTab)}

        <div className="flex items-center justify-center flex-1 h-full">
          <button
            type="button"
            onClick={onAdd}
            aria-label="记下此刻"
            className="w-12 h-12 -mt-4 rounded-full flex items-center justify-center text-white ring-[3px] ring-lm-bg/90 active:scale-95 transition-transform"
            style={{
              background: 'linear-gradient(135deg, var(--lm-accent), var(--lm-accent-deep))',
              boxShadow: '0 6px 18px rgba(173,124,87,0.36)'
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
