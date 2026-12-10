import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { DEMO_NOTICE } from '../../data/demo';

/* ---------------------------------------------------------------- Container */

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10 ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------ Section */

type Tone = 'light' | 'mist' | 'dark' | 'ink' | 'sea';

const toneClasses: Record<Tone, string> = {
  light: 'bg-paper text-ink',
  mist: 'bg-paper-200 text-ink',
  dark: 'bg-sea text-paper',
  sea: 'bg-sea text-paper',
  ink: 'bg-ink text-paper',
};

export function Section({
  id,
  tone = 'light',
  className = '',
  children,
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`relative py-18 md:py-24 lg:py-28 ${toneClasses[tone]} ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}

/* ------------------------------------------------------------- SectionTitle */

/**
 * Заголовок секции. Ярлык — тихая строка с тонкой линейкой слева,
 * без «пилюли над заголовком» и без разрядки капса.
 */
export function SectionTitle({
  eyebrow,
  title,
  lead,
  align = 'left',
  tone = 'light',
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
}) {
  const isDark = tone === 'dark';
  return (
    <div className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      <p
        className={`flex items-center gap-3 text-[13px] font-medium ${align === 'center' ? 'justify-center' : ''} ${
          isDark ? 'text-mist-300' : 'text-mist'
        }`}
      >
        <span className={`inline-block h-px w-8 ${isDark ? 'bg-mist-300/50' : 'bg-mist'}`} aria-hidden="true" />
        {eyebrow}
      </p>
      <h2
        className={`mt-3 font-display text-3xl leading-[1.12] font-bold text-balance sm:text-4xl lg:text-[2.75rem] ${
          isDark ? 'text-paper' : 'text-sea'
        }`}
      >
        {title}
      </h2>
      {lead ? (
        <p className={`mt-5 text-base leading-relaxed sm:text-lg ${isDark ? 'text-mist-300' : 'text-ink/75'}`}>{lead}</p>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- DemoBadge */

/** Метка демонстрационных данных. Не пилюля, а скромный ярлык. */
export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span
      title={DEMO_NOTICE}
      className={`inline-flex items-center rounded-[3px] border border-accent/40 bg-accent/8 px-1.5 py-px text-[10px] font-semibold text-accent ${className}`}
    >
      демо
    </span>
  );
}

/* ------------------------------------------------------------------- Reveal */

/**
 * Лёгкое появление. Используется точечно (герой, заголовки секций),
 * а не на каждой карточке — чтобы движение не было фоновым шумом.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- Counter */

/**
 * Число статистики. Показывается сразу — без отсчёта от нуля.
 */
export function Counter({
  value,
  suffix = '',
  className = '',
}: {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  return (
    <span className={`num ${className}`}>
      {value}
      {suffix}
    </span>
  );
}
