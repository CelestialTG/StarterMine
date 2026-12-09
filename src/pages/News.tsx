import { useMemo, useState } from 'react';
import { Newspaper } from 'lucide-react';
import { DemoBadge, Reveal, Section } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { DEMO_NOTICE, news } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function News() {
  usePageMeta('Новости — YZI RUST', 'Демонстрационная новостная лента клана YZI: набор, устав, структура и события.');

  const categories = useMemo(() => {
    const set = new Set(news.map((n) => n.category));
    return ['Все', ...Array.from(set)];
  }, []);

  const [category, setCategory] = useState('Все');
  const filtered = category === 'Все' ? news : news.filter((n) => n.category === category);

  return (
    <>
      <PageHeader
        eyebrow="Новости"
        title="Новости клана"
        lead="Хроника жизни YZI: набор, обновления устава, структуры и подготовка к игровым сезонам."
      />

      <Section tone="light" className="!pt-12">
        <div role="group" aria-label="Фильтр по категориям" className="flex flex-wrap gap-2.5">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150 ease-out ${
                  active
                    ? 'bg-sea text-paper'
                    : 'border border-paper-300 bg-white text-ink/75 hover:border-sea/30 hover:text-sea'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-7 md:grid-cols-2">
          {filtered.map((item, i) => (
            <Reveal key={item.id} delay={i * 80}>
              <article className="card hover-lift flex h-full flex-col overflow-hidden">
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  className="aspect-[16/9] w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="rounded-md bg-sea/8 px-2.5 py-1 font-semibold tracking-wide text-sea uppercase">
                      {item.category}
                    </span>
                    <time dateTime={item.date} className="text-mist">
                      {formatDate(item.date)}
                    </time>
                    <DemoBadge />
                  </div>
                  <h2 className="mt-3 font-display text-xl font-semibold text-sea">{item.title}</h2>
                  <p className="mt-3 leading-relaxed text-ink/70">{item.excerpt}</p>
                  <p className="mt-auto flex items-center gap-2 pt-5 text-xs text-mist">
                    <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                    Демонстрационная публикация
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-paper-300 bg-white p-6">
          <p className="text-sm leading-relaxed text-ink/70">{DEMO_NOTICE}</p>
        </div>
      </Section>
    </>
  );
}
