import { AppLink as Link } from '../components/ui/AppLink';
import { ArrowLeft, Compass } from 'lucide-react';
import { Container } from '../components/ui/primitives';
import { usePageMeta } from '../hooks/useAppHooks';

export default function NotFound() {
  usePageMeta('Страница не найдена — WORX TEAM');

  return (
    <section className="flex min-h-[70vh] items-center bg-sea pt-28 pb-20 text-paper">
      <Container>
        <div className="max-w-xl">
          <p className="eyebrow flex items-center gap-3 text-mist-300">
            <Compass className="h-4 w-4 text-accent" aria-hidden="true" />
            Ошибка 404
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,7vw,4.5rem)] leading-none font-extrabold">
            Страница не найдена
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-paper/80">
            Похоже, ты свернул не туда — такого маршрута на сайте WRX нет. Вернись на главную и
            продолжи путь.
          </p>
          <Link to="/" className="btn btn-primary mt-9">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            На главную
          </Link>
        </div>
      </Container>
    </section>
  );
}
