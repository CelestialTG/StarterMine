import { AppLink as Link } from '../ui/AppLink';
import { Clock } from 'lucide-react';
import { clan, contacts, DEMO_NOTICE, nav } from '../../data/demo';
import { DemoBadge } from '../ui/primitives';
import { Logo as BrandLogo } from '../ui/Logo';

export function Footer() {
  return (
    <footer className="bg-sea-700 text-paper">
      <div className="mx-auto w-full max-w-[1200px] px-5 pt-16 pb-[calc(4rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-10">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <BrandLogo variant="dark" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-mist-300">{clan.description}</p>
            <div className="mt-5 flex items-center gap-3">
              <DemoBadge />
              <span className="text-xs text-mist-300">{DEMO_NOTICE}</span>
            </div>
          </div>

          <nav aria-label="Навигация в подвале">
            <h2 className="eyebrow text-mist-300">Разделы</h2>
            <ul className="mt-5 flex flex-col gap-2.5">
              {nav.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm font-medium text-paper/85 transition-colors duration-150 hover:text-paper"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="eyebrow text-mist-300">Контакты</h2>
            <p className="mt-5 text-sm leading-relaxed text-mist-300">{contacts.note}</p>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {contacts.links.map((link) => (
                <li key={link.id}>
                  <span
                    title="Ссылка появится позднее"
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-paper/70"
                  >
                    <Clock className="h-3.5 w-3.5 text-mist-300" aria-hidden="true" />
                    {link.label}
                    <span className="text-xs text-mist-300">скоро</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-mist-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {clan.fullName}. Демонстрационный проект.</p>
          <p>Состав, статистика, новости и контакты — демонстрационные (DEMO).</p>
        </div>
      </div>
    </footer>
  );
}
