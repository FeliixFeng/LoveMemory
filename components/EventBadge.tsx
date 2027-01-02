import { getIcon3dUrl } from '../lib/utils';

/* 事件类别图标的统一容器 —— 暖底小圆徽章（时间轴玻璃圆盘语言的缩小版）。
   优先渲染跨平台一致的 Fluent 3D PNG，无 iconId 时回退 emoji。 */
export function EventBadge({
  emoji, iconId, size = 'sm', className = ''
}: { emoji?: string; iconId?: string; size?: 'sm' | 'lg'; className?: string }) {
  const dim = size === 'lg' ? 'w-12 h-12 text-xl rounded-2xl' : 'w-6 h-6 text-[13px] rounded-lg';
  const imgDim = size === 'lg' ? 'w-8 h-8' : 'w-[18px] h-[18px]';
  return (
    <span
      aria-hidden
      className={`${dim} inline-flex items-center justify-center shrink-0 leading-none select-none ${className}`}
      style={{
        background: 'linear-gradient(140deg, rgba(204,146,102,0.18), rgba(173,124,87,0.08))',
        border: '1px solid rgba(173,124,87,0.16)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.85)'
      }}
    >
      {iconId ? (
        <img
          src={getIcon3dUrl(iconId)}
          alt=""
          className={`${imgDim} object-contain drop-shadow-[0_1px_2px_rgba(44,36,32,0.16)]`}
          draggable={false}
        />
      ) : (
        emoji
      )}
    </span>
  );
}
