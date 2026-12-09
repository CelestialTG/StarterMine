import type { CSSProperties, ReactNode } from 'react';
import { useInView, usePrefersReducedMotion } from '../../hooks/useAppHooks';

/* --------------------------------------------------------------- Кольцо */

export function Donut({
  value,
  caption,
  center,
  size = 180,
  stroke = 16,
  trackColor = 'rgba(16, 45, 53, 0.12)',
  color = 'var(--color-sea-400)',
}: {
  value: number;
  caption: ReactNode;
  center: ReactNode;
  size?: number;
  stroke?: number;
  trackColor?: string;
  color?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const reduced = usePrefersReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = inView ? c * (1 - value / 100) : c;

  return (
    <div ref={ref} className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${caption}: ${value}%`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{
              transition: reduced ? 'none' : 'stroke-dashoffset 1.6s var(--ease-out)',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold text-sea num">{center}</span>
        </div>
      </div>
      <p className="max-w-40 text-center text-sm font-medium text-ink/70">{caption}</p>
    </div>
  );
}

/* ---------------------------------------------------------- Линейный график */

export interface LineSeries {
  key: string;
  color: string;
  dashed?: boolean;
  data: number[];
}

export function LineChart({
  labels,
  series,
  yCaption,
}: {
  labels: string[];
  series: LineSeries[];
  yCaption?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);
  const reduced = usePrefersReducedMotion();

  const W = 720;
  const H = 300;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allMax = Math.max(...series.flatMap((s) => s.data), 1);
  const yMax = Math.ceil(allMax / 2) * 2 + 2;
  const ticks = 4;

  const x = (i: number) => padL + (plotW * i) / (labels.length - 1);
  const y = (v: number) => padT + plotH - (plotH * v) / yMax;

  const primary = series[0];
  const linePath = (data: number[]) =>
    data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const areaPath = `${linePath(primary.data)} L ${x(labels.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <div ref={ref} className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={yCaption ?? 'График'}>
        <defs>
          <linearGradient id="lc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primary.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={primary.color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {Array.from({ length: ticks + 1 }, (_, t) => {
          const v = (yMax / ticks) * t;
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={W - padR}
                y1={y(v)}
                y2={y(v)}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="1"
              />
              <text x={padL - 10} y={y(v) + 4} textAnchor="end" className="fill-mist text-[13px]">
                {v}
              </text>
            </g>
          );
        })}

        {labels.map((l, i) => (
          <text key={l} x={x(i)} y={H - 12} textAnchor="middle" className="fill-mist text-[13px]">
            {l}
          </text>
        ))}

        <path d={areaPath} fill="url(#lc-area)" opacity={inView || reduced ? 1 : 0} style={{ transition: reduced ? 'none' : 'opacity 1.2s var(--ease-out) 0.2s' }} />

        {series.map((s) => (
          <path
            key={s.key}
            d={linePath(s.data)}
            fill="none"
            stroke={s.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={s.dashed ? '7 7' : undefined}
            style={{
              strokeDashoffset: 0,
              opacity: inView || reduced ? 1 : 0,
              transition: reduced ? 'none' : 'opacity 1s var(--ease-out)',
            }}
          />
        ))}

        {series.map((s) =>
          s.data.map((v, i) => (
            <circle
              key={`${s.key}-${i}`}
              cx={x(i)}
              cy={y(v)}
              r="4.5"
              fill="#fff"
              stroke={s.color}
              strokeWidth="2.5"
              style={{
                opacity: inView || reduced ? 1 : 0,
                transition: reduced ? 'none' : `opacity 0.5s var(--ease-out) ${0.35 + i * 0.07}s`,
              }}
            />
          )),
        )}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-2 text-sm text-ink/70">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: s.color }}
              aria-hidden="true"
            />
            {s.key}
          </span>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------- Столбчатое сравнение */

export function BarCompare({
  rows,
}: {
  rows: { metric: string; current: number; previous: number }[];
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);
  const reduced = usePrefersReducedMotion();
  const max = Math.max(...rows.flatMap((r) => [r.current, r.previous]));

  return (
    <div ref={ref} className="flex flex-col gap-6">
      {rows.map((row) => (
        <div key={row.metric}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold text-ink">{row.metric}</span>
            <span className="num text-sm text-ink/60">
              <span className="font-bold text-sea">{row.current}</span>
              <span className="mx-1.5 text-mist">vs</span>
              {row.previous}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-3 rounded-full bg-sea/10">
              <div
                className="h-full rounded-full bg-sea"
                style={{
                  width: inView || reduced ? `${(row.current / max) * 100}%` : '0%',
                  transition: reduced ? 'none' : 'width 1s var(--ease-out)',
                }}
              />
            </div>
            <div className="h-3 rounded-full bg-mist/15">
              <div
                className="h-full rounded-full bg-mist/60"
                style={{
                  width: inView || reduced ? `${(row.previous / max) * 100}%` : '0%',
                  transition: reduced ? 'none' : 'width 1s var(--ease-out) 0.12s',
                }}
              />
            </div>
          </div>
        </div>
      ))}
      <div className="flex items-center gap-6 text-sm text-ink/60">
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-sea" aria-hidden="true" />
          Текущий вайп
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-mist/60" aria-hidden="true" />
          Предыдущий вайп
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Прогресс */

export function Progress({
  label,
  value,
  tone = 'sea',
}: {
  label: string;
  value: number;
  tone?: 'sea' | 'accent';
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const reduced = usePrefersReducedMotion();

  return (
    <div ref={ref}>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-sm font-medium text-ink/80">{label}</span>
        <span className="num text-sm font-bold text-sea">{value}%</span>
      </div>
      <div className={`h-2.5 rounded-full ${tone === 'accent' ? 'bg-accent/15' : 'bg-sea/10'}`}>
        <div
          className={`h-full rounded-full ${tone === 'accent' ? 'bg-accent' : 'bg-sea'}`}
          style={{
            width: inView || reduced ? `${value}%` : '0%',
            transition: reduced ? 'none' : 'width 1.1s var(--ease-out)',
          }}
        />
      </div>
    </div>
  );
}

export function chartCard(extra: CSSProperties = {}): CSSProperties {
  return { ...extra };
}
