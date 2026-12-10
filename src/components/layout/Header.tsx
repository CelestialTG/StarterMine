import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AppLink as Link } from '../ui/AppLink';
import { Menu, X } from 'lucide-react';
import { nav } from '../../data/demo';
import { Logo } from '../ui/Logo';

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-100 rounded-lg bg-accent px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Перейти к содержанию
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-sea transition-shadow duration-200 ease-out ${
          scrolled ? 'shadow-pop' : ''
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-5 pt-[env(safe-area-inset-top)] sm:px-8 lg:h-[72px] lg:px-10">
          <Logo variant="dark" compact />

          <nav aria-label="Основная навигация" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    viewTransition
                    className={({ isActive }) =>
                      `relative flex min-h-11 items-center rounded-lg px-3.5 text-[15px] font-semibold transition-colors duration-150 ease-out ${
                        isActive ? 'text-paper' : 'text-paper/70 hover:bg-white/8 hover:text-paper'
                      } after:absolute after:right-3.5 after:bottom-1.5 after:left-3.5 after:h-0.5 after:rounded-full after:bg-accent after:opacity-0 after:transition-opacity after:duration-150 ${
                        isActive ? 'after:opacity-100' : ''
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/apply/form" className="btn btn-primary hidden !min-h-11 !px-5 text-sm sm:inline-flex">
              Подать демо
            </Link>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-paper transition-colors hover:bg-white/10 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Мобильное меню */}
        <div
          id="mobile-menu"
          className={`overflow-hidden border-t border-white/10 bg-sea transition-[grid-template-rows,opacity] duration-300 ease-drawer lg:hidden ${
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          } grid`}
        >
          <div className="overflow-hidden">
            <nav aria-label="Мобильная навигация" className="px-5 pt-3 pb-6 sm:px-8">
              <ul className="flex flex-col gap-1">
                {nav.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      viewTransition
                      className={({ isActive }) =>
                        `flex min-h-12 items-center rounded-xl px-4 text-lg font-semibold transition-colors ${
                          isActive ? 'bg-white/10 text-paper' : 'text-paper/75 hover:bg-white/8 hover:text-paper'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <Link to="/apply/form" className="btn btn-primary mt-5 w-full">
                Подать демо
              </Link>
            </nav>
          </div>
        </div>
      </header>
    </>
  );
}
