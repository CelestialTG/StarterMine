import { Link } from 'react-router-dom';

/**
 * Логотип YZI: геометрический монограмм-знак + шрифтовой логотип.
 * Векторный концепт из букв YZI — без сторонних логотипов.
 */
export function Logo({
  variant = 'dark',
  compact = false,
  to = '/',
}: {
  variant?: 'dark' | 'light';
  compact?: boolean;
  to?: string;
}) {
  const mark = (
    <svg viewBox="0 0 32 32" className={compact ? 'h-8 w-8' : 'h-10 w-10'} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill={variant === 'dark' ? '#F5F6F4' : '#0B2129'} />
      <path
        d="M8.5 7.5 L16 15.5 L23.5 7.5"
        fill="none"
        stroke={variant === 'dark' ? '#102D35' : '#F5F6F4'}
        strokeWidth="4.2"
        strokeLinecap="square"
      />
      <path
        d="M16 15.5 V22.5"
        fill="none"
        stroke={variant === 'dark' ? '#102D35' : '#F5F6F4'}
        strokeWidth="4.2"
        strokeLinecap="square"
      />
      <rect x="9" y="24.4" width="14" height="2.6" fill="#DC3545" />
    </svg>
  );

  const text = (
    <span className="flex flex-col leading-none">
      <span
        className={`font-display text-xl font-extrabold tracking-tight ${variant === 'dark' ? 'text-paper' : 'text-sea'}`}
      >
        YZI
      </span>
      <span className={`mt-0.5 text-[9px] font-bold tracking-[0.32em] ${variant === 'dark' ? 'text-mist-300' : 'text-mist'}`}>
        RUST CLAN
      </span>
    </span>
  );

  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-lg" aria-label="YZI RUST CLAN — на главную">
      {mark}
      {text}
    </Link>
  );
}
