'use client';

import { useRef, useState } from 'react';

/* 轻柔 Web Audio 玻璃风铃「叮」（C6 + G6 双谐波，零音频文件） */
function playGlassChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctxRef.current) ctxRef.current = new AC();
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    [1046.5, 1568.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.0001, now + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.08 : 0.03, now + i * 0.035 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.035 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.38);
    });
  } catch {}
}

export function EncounterButton({
  onTrigger,
  disabled,
}: {
  onTrigger: () => void;
  disabled?: boolean;
}) {
  const audioRef = useRef<AudioContext | null>(null);
  const [spinDeg, setSpinDeg] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  function handleClick() {
    if (disabled) return;
    playGlassChime(audioRef);
    setSpinDeg(d => d + 360);
    setPulseKey(k => k + 1);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(12); } catch {}
    }
    onTrigger();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label="偶遇一条回忆"
      title="偶遇一条回忆"
      className={`lm-encounter-btn ${pulseKey > 0 ? 'is-pop' : ''} relative shrink-0 w-[52px] h-[52px] rounded-full flex flex-col items-center justify-center gap-[2px] text-[#8F3E54] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E18A9C]/50`}
    >
      {pulseKey > 0 && (
        <span key={pulseKey} aria-hidden className="lm-encounter-ring" />
      )}
      <svg
        className="relative z-10 w-[17px] h-[17px]"
        style={{
          transform: `rotate(${spinDeg}deg)`,
          transition: 'transform 620ms cubic-bezier(0.32, 1.48, 0.56, 1)',
        }}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
      >
        <path d="M12 3.2l2.1 5.6 5.7 2.2-5.7 2.2L12 18.8l-2.1-5.6L4.2 11l5.7-2.2z" />
        <path d="M19 4v2.6M20.3 5.3h-2.6" />
      </svg>
      <span className="relative z-10 text-[10px] leading-none font-semibold tracking-[0.04em]">偶遇</span>
    </button>
  );
}
