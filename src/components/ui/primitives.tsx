import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useInView, usePrefersReducedMotion } from '../../hooks/useAppHooks';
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
      <p className={`eyebrow flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''} ${isDark ? 'text-mist-300' : 'text-sea-400'}`}>
        <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className={`mt-4 font-display text-3xl leading-[1.15] font-bold sm:text-4xl lg:text-[2.75rem] ${isDark ? 'text-paper' : 'text-sea'}`}>
        {title}
      </h2>
      {lead ? (
        <p className={`mt-5 text-base leading-relaxed sm:text-lg ${isDark ? 'text-mist-300' : 'text-ink/75'}`}>{lead}</p>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- DemoBadge */

export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span
      title={DEMO_NOTICE}
      className={`inline-flex items-center rounded-md border border-accent/45 bg-accent/10 px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-accent uppercase ${className}`}
    >
      demo
    </span>
  );
}

/* ------------------------------------------------------------------- Reveal */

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

export function Counter({
  value,
  suffix = '',
  duration = 1100,
  className = '',
}: {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.3);
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setN(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduced]);

  return (
    <span ref={ref} className={`num ${className}`}>
      {n}
      {suffix}
    </span>
  );
}
