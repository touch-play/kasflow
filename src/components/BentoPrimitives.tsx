import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface CornerArrowButtonProps {
  onClick: () => void;
  label?: string;
  dark?: boolean;
}

export const CornerArrowButton: React.FC<CornerArrowButtonProps> = ({
  onClick,
  label = 'Lihat detail',
  dark = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 ${
      dark
        ? 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
        : 'bg-[#F0F5F2] dark:bg-[#222D26] hover:bg-[#181E1A] hover:text-white dark:hover:bg-[#1E8E52] text-[#181E1A] dark:text-slate-200 border border-[#E2EBE5] dark:border-[#2C3B32]'
    }`}
  >
    <ArrowUpRight size={17} />
  </button>
);

interface CircularProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  percentage,
  size = 132,
  strokeWidth = 11,
  color = '#1E8E52',
  trackColor,
  label,
  sublabel,
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor || 'currentColor'}
          strokeWidth={strokeWidth}
          className={trackColor ? '' : 'text-[#E5EFE9] dark:text-[#243129]'}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="text-2xl font-extrabold tracking-tight text-[#181E1A] dark:text-white tabular-nums leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 leading-tight">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export interface BarSegment {
  label: string;
  pct: number;
  tone: 'dark' | 'accent' | 'soft' | 'danger' | 'warning';
}

interface SegmentedBentoBarProps {
  segments: BarSegment[];
  heightClass?: string;
}

const TONE_CLASS: Record<BarSegment['tone'], string> = {
  dark: 'bg-[#181E1A] dark:bg-slate-100',
  accent: 'bg-[#1E8E52]',
  soft: 'bg-[#86EFAC] dark:bg-[#1E8E52]/45',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
};

export const SegmentedBentoBar: React.FC<SegmentedBentoBarProps> = ({
  segments,
  heightClass = 'h-3.5',
}) => {
  const totalPct = Math.min(100, segments.reduce((sum, s) => sum + Math.max(0, s.pct), 0));
  const remainingPct = Math.max(0, 100 - totalPct);

  return (
    <div className={`w-full ${heightClass} rounded-full overflow-hidden flex gap-1 bg-transparent`}>
      {segments.map((seg, i) => {
        if (seg.pct <= 0) return null;
        return (
          <div
            key={`${seg.label}-${i}`}
            title={`${seg.label}: ${Math.round(seg.pct)}%`}
            className={`h-full rounded-full transition-all duration-500 ${TONE_CLASS[seg.tone]}`}
            style={{ width: `${Math.min(100, seg.pct)}%` }}
          />
        );
      })}
      {remainingPct > 0 && (
        <div
          title={`Sisa: ${Math.round(remainingPct)}%`}
          className="h-full rounded-full bg-hatched transition-all duration-500"
          style={{ width: `${remainingPct}%` }}
        />
      )}
    </div>
  );
};
