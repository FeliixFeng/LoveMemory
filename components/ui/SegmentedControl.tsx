'use client';

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'sm',
  fullWidth = false,
  ariaLabel,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  ariaLabel?: string;
}) {
  const activeIdx = Math.max(0, options.findIndex(o => o.value === value));
  const count = options.length;
  const padClass = size === 'md' ? 'py-2 px-3 text-xs' : 'py-1.5 px-3 text-xs';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`lm-seg ${fullWidth ? 'w-full' : ''}`}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="lm-seg-thumb"
        style={{
          width: `calc((100% - 6px) / ${count})`,
          transform: `translateX(${activeIdx * 100}%)`,
        }}
      />
      {options.map(opt => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={`lm-seg-btn ${padClass} rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lm-accent/40`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
