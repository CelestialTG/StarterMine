import { Suspense, lazy } from 'react';
import { AppLink as Link } from '../components/ui/AppLink';
import { asset } from '../lib/paths';
import {
  ArrowRight,
  ClipboardList,
  Flame,
  GraduationCap,
  Network,
  ScrollText,
  Users,
} from 'lucide-react';
import { Container, Counter, DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { about, clan, DEMO_NOTICE, heroStats, news } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

const HeroScene = lazy(() => import('../components/three/HeroScene'));

const advantageIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  sitemap: Network,
  clipboard: ClipboardList,
  graduation: GraduationCap,
  flame: Flame,
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Home() {
  usePageMeta(
    'WORX TEAM — игровой клан Rust | Сила в единстве',
    'WRX — игровое сообщество Rust. Командная игра, дисциплина и развитие. Устав клана, состав, статистика и порядок вступления. Демонстрационный сайт.',
  );

  const latestNews = news.slice(0, 3);

  return (
    <>
      {/* ============================ ГЕРОЙ ============================ */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-sea text-paper">
        {/* Фон: атмосферный скриншот Rust */}
        <img
          src={asset('images/hero-bg.jpg')}
          alt="Заснеженный биом игры Rust — атмосферный фон сайта клана WRX"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          fetchPriority="high"
          decoding="async"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(11,33,41,0.82)_0%,rgba(16,45,53,0.62)_45%,rgba(11,33,41,0.92)_100%)]"
          aria-hidden="true"
        />

        {/* 3D-сцена: объёмный логотип WRX, обломки, пыль */}
        <Suspense fallback={null}>
          <HeroScene />
        </Suspense>

        <Container className="relative flex flex-1 flex-col justify-between pt-28 pb-10 lg:pt-32">
          <div className="max-w-3xl">
            <div className="hero-in flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-sm font-medium text-mist-300">{clan.fullName} · Rust</p>
              <DemoBadge className="border-accent/60 bg-accent/20 text-white" />
            </div>

            <h1 className="hero-in mt-7 font-display leading-[1.02] font-extrabold" style={{ '--reveal-delay': '90ms' } as React.CSSProperties}>
              <span className="block text-[clamp(3.2rem,10vw,7.5rem)] text-paper">WRX</span>
              <span className="mt-2 block text-[clamp(1.55rem,4.6vw,3.25rem)] tracking-tight text-mist-300">
                СИЛА В ЕДИНСТВЕ
              </span>
            </h1>

            <p
              className="hero-in mt-7 max-w-xl text-lg leading-relaxed text-paper/85 sm:text-xl"
              style={{ '--reveal-delay': '180ms' } as React.CSSProperties}
            >
              {clan.subtitle}
            </p>

            <div
              className="hero-in mt-9 flex flex-wrap items-center gap-3"
              style={{ '--reveal-delay': '270ms' } as React.CSSProperties}
            >
              <Link to="/about" className="btn btn-ghost">
                О клане
              </Link>
              <Link to="/apply/form" className="btn btn-primary">
                Подать демо
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Панель демонстрационной статистики */}
          <div
            className="hero-in mt-14 border-y border-white/20 bg-ink/70 px-1 py-6 sm:py-7"
            style={{ '--reveal-delay': '380ms' } as React.CSSProperties}
          >
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <p className="text-[13px] font-medium text-mist-300">Статистика сезона</p>
              <DemoBadge />
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
              {heroStats.map((stat) => (
                <div key={stat.id} className="border-l border-white/15 pl-4 odd:border-l-0 odd:pl-0 lg:border-l lg:pl-5 lg:first:border-l-0 lg:first:pl-0">
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="font-display text-3xl font-bold text-paper sm:text-4xl">
                      <Counter value={stat.value} suffix={stat.suffix} />
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-mist-300">{stat.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-xs text-mist-300">{DEMO_NOTICE}</p>
          </div>
        </Container>
      </section>

      {/* ============================ ПОЧЕМУ WRX ============================ */}
      <Section tone="light">
        <SectionTitle
          eyebrow="Почему WRX"
          title="Как устроена игра в WRX"
          lead="Устав написан и работает, роли распределены, к операциям готовятся заранее. Так было с первого вайпа."
        />
        <div className="mt-12 grid gap-x-14 sm:grid-cols-2">
          {about.advantages.map((item) => {
            const Icon = advantageIcons[item.icon] ?? Flame;
            return (
              <article key={item.title} className="flex gap-5 border-t border-ink/12 py-7">
                <Icon className="mt-1 h-6 w-6 shrink-0 text-sea-400" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-sea">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{item.text}</p>
                </div>
              </article>
            );
          })}
        </div>
      </Section>

      {/* ============================ О КЛАНЕ — ТИЗЕР ============================ */}
      <Section tone="mist">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="relative">
              <img
                src={asset('images/about.jpg')}
                alt="Деревянная база с укреплениями в игре Rust"
                className="aspect-[4/3] w-full rounded-xl object-cover shadow-pop"
                loading="lazy"
                decoding="async"
              />
              <div className="absolute -right-3 -bottom-3 rounded-xl border border-paper-300 bg-white px-5 py-4 shadow-card">
                <p className="flex items-center gap-2.5 text-sm font-semibold text-sea">
                  <Users className="h-5 w-5 text-accent" aria-hidden="true" />
                  {heroStats[0].value} участников
                  <DemoBadge />
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <SectionTitle
              eyebrow="О клане"
              title="От небольшой группы — к организованной команде"
              lead={clan.description}
            />
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {about.principles.slice(0, 5).map((p) => (
                <li key={p.id} className="border-t border-sea/12 pt-3 text-sm font-medium text-sea">
                  {p.title}
                </li>
              ))}
            </ul>
            <Link to="/about" className="btn btn-secondary mt-9">
              Подробнее о клане
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </Section>

      {/* ============================ НОВОСТИ — ТИЗЕР ============================ */}
      <Section tone="light">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle eyebrow="Новости" title="Что нового в WRX" />
          <Link to="/news" className="btn btn-secondary">
            Все новости
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {latestNews.map((item) => (
            <Link key={item.id} to="/news" className="group block h-full">
              <article className="card hover-lift flex h-full flex-col overflow-hidden">
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  className="aspect-[16/9] w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <span className="font-semibold text-sea">{item.category}</span>
                    <span className="text-mist" aria-hidden="true">·</span>
                    <time dateTime={item.date} className="text-mist">
                      {formatDate(item.date)}
                    </time>
                    <DemoBadge />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-sea">{item.title}</h3>
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink/70">{item.excerpt}</p>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </Section>

      {/* ============================ CTA ============================ */}
      <Section tone="ink" className="!py-20">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
          <Reveal>
            <p className="flex items-center gap-3 text-sm font-medium text-mist-300">
              <ScrollText className="h-4 w-4 text-accent" aria-hidden="true" />
              Набор открыт
            </p>
            <h2 className="mt-4 max-w-2xl font-display text-3xl leading-tight font-bold text-paper sm:text-4xl">
              Готов стать частью WRX?
            </h2>
            <p className="mt-4 max-w-xl text-paper/75">
              Прочитай устав, подготовь демо-запись и подай заявку — проверка проходит в демонстрационном формате.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <div className="flex flex-wrap gap-3">
              <Link to="/apply" className="btn btn-ghost">
                Как проходит отбор
              </Link>
              <Link to="/apply/form" className="btn btn-primary">
                Подать демо
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
