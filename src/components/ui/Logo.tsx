import { AppLink as Link } from './AppLink';

/**
 * Логотип WRX / WORX TEAM: свободная угловая «W»-марка с красным
 * срезом + шрифтовой логотип. Собственная векторная идентичность,
 * без чужих логотипов и без «буквы в квадрате».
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
  const inkColor = variant === 'dark' ? '#F5F6F4' : '#102D35';

  const mark = (
    <svg viewBox="0 0 32 32" className={compact ? 'h-8 w-8' : 'h-10 w-10'} aria-hidden="true">
      {/* угловая W */}
      <path
        d="M2 3 L7 3 L10.2 16.6 L13.4 10 L16.6 16.6 L19.8 3 L24.8 3 L20.6 25 L15.8 25 L13.4 19 L11 25 L6.2 25 Z"
        fill={inkColor}
      />
      {/* красный срез — единственный акцент */}
      <path d="M2 28.2 L24.8 28.2 L24.8 30.4 L2 30.4 Z" fill="#DC3545" />
    </svg>
  );

  const text = (
    <span className="flex flex-col leading-none">
      <span
        className={`font-display text-xl font-extrabold tracking-tight ${variant === 'dark' ? 'text-paper' : 'text-sea'}`}
      >
        WRX
      </span>
      <span className={`mt-1 text-[10px] font-semibold ${variant === 'dark' ? 'text-mist-300' : 'text-mist'}`}>
        WORX TEAM
      </span>
    </span>
  );

  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-lg" aria-label="WORX TEAM — на главную">
      {mark}
      {text}
    </Link>
  );
}
