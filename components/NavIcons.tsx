/* 导航用细线 SVG 图标 —— 替换系统 UI 的 emoji（各平台渲染不一、色彩杂乱）。
   风格与卡片箭头/加号一致：stroke currentColor，圆头圆角，不引第三方库。
   注意：事件类别 emoji（🍚✈🎂）是内容色点，不走这里。 */

type IconProps = { className?: string };

function base(className?: string) {
  return {
    className: className || 'w-[17px] h-[17px]',
    fill: 'none' as const,
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24'
  };
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

export function CameraIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.2a1 1 0 0 0 .83-.45l.94-1.4A1 1 0 0 1 9.3 4.7h5.4a1 1 0 0 1 .83.45l.94 1.4a1 1 0 0 0 .83.45h2.2A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" />
      <circle cx="12" cy="12.8" r="3.4" />
    </svg>
  );
}

export function AlbumIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="3" y="6.5" width="15" height="13.5" rx="2.2" />
      <path d="M6.5 6.5V5.2A1.7 1.7 0 0 1 8.2 3.5h11.1A1.7 1.7 0 0 1 21 5.2v11.1a1.7 1.7 0 0 1-1.7 1.7H18" />
      <circle cx="13.8" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
      <path d="m3.5 17.4 4.4-4.3a1 1 0 0 1 1.42 0l2.88 2.85 1.55-1.5a1 1 0 0 1 1.42 0l2.38 2.35" />
    </svg>
  );
}

export function MapIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="m9 5.5-5 2v11l5-2 6 2 5-2v-11l-5 2z" />
      <path d="M9 5.5v11M15 7.5v11" />
    </svg>
  );
}

export function HeartIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 20s-7.5-4.6-7.5-9.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20z" />
    </svg>
  );
}

export function MoreIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PinIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12 21s-6.5-5.6-6.5-10.4A6.5 6.5 0 0 1 12 4.1a6.5 6.5 0 0 1 6.5 6.5C18.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.4" r="2.4" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" />
      <circle cx="12" cy="15.3" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function UnlockIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.1-1.8" />
      <circle cx="12" cy="15.3" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function EditIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M12.5 5.5 18.5 11.5" />
      <path d="M4 20h4l11.2-11.2a1.7 1.7 0 0 0 0-2.4l-1.6-1.6a1.7 1.7 0 0 0-2.4 0L4 16v4z" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />
    </svg>
  );
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <svg {...base(className)}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5" />
      <path d="M20 3.5v5h-5" />
    </svg>
  );
}
