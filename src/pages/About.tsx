import { AppLink as Link } from '../components/ui/AppLink';
import { ArrowRight, Check, Compass, Users } from 'lucide-react';
import { DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { advantageIcons, playstyleIcons } from '../lib/icons';
import { about, clan, DEMO_NOTICE, developmentPath, hierarchy } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

export default function About() {
  usePageMeta(
    'О клане — WORX TEAM',
    'История, принципы, цели, стиль игры и структура клана WRX. Демонстрационные данные.',
  );

  return (
    <>
      <PageHeader
        eyebrow="О клане"
        title="Команда, построенная на принципах"
        lead={clan.description}
        meta={
          <span className="text-sm text-mist-300">
            Основан: {clan.founded}
          </span>
        }
      />

      {/* ============================ ИСТОРИЯ ============================ */}
      <Section tone="light">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <SectionTitle
              eyebrow="История"
              title="Как формировался WRX"
            />
            <div className="mt-8 flex flex-col gap-5">
              {about.history.map((paragraph, i) => (
                <div key={i} className="flex gap-4">
                  <span
                    className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sea font-display text-xs font-bold text-paper num"
                    aria-hidden="true"
                  >
                    0{i + 1}
                  </span>
                  <p className="text-base leading-relaxed text-ink/75">{paragraph}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex items-center gap-3">
              <DemoBadge />
              <p className="text-sm text-ink/60">{DEMO_NOTICE}</p>
            </div>
          </div>

          <Reveal delay={120}>
            <div className="card h-full p-8">
              <h3 className="font-display text-xl font-semibold text-sea">Ключевые факты</h3>
              <dl className="mt-6 flex flex-col gap-5">
                {[
                  { label: 'Основан', value: clan.founded },
                  { label: 'Формат игры', value: 'Организованные вайпы, командные операции' },
                  { label: 'Язык общения', value: 'Русский' },
                  { label: 'Подход к набору', value: 'Демо-проверка + собеседование' },
                ].map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-6 border-b border-paper-300 pb-4 last:border-b-0 last:pb-0">
                    <dt className="text-sm font-medium text-mist">{row.label}</dt>
                    <dd className="text-right text-sm font-semibold text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* ============================ ПРИНЦИПЫ ============================ */}
      <Section tone="mist">
        <SectionTitle
          eyebrow="Основные принципы"
          title="На чём стоит WRX"
          lead="Принципы определяют, как проходят операции и как участники общаются друг с другом."
        />
        <div className="mt-12 grid gap-x-14 sm:grid-cols-2">
          {about.principles.map((p) => (
            <article key={p.id} className="border-t border-ink/12 py-6">
              <h3 className="font-display text-lg font-semibold text-sea">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{p.text}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* ============================ ЦЕЛИ И СТИЛЬ ИГРЫ ============================ */}
      <Section tone="light">
        <div className="grid gap-14 lg:grid-cols-2">
          <Reveal>
            <SectionTitle eyebrow="Цели" title="К чему мы идём" />
            <ul className="mt-8 flex flex-col gap-4">
              {about.goals.map((goal) => (
                <li key={goal} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sea/10 text-sea">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="text-base leading-relaxed text-ink/80">{goal}</p>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={100}>
            <SectionTitle eyebrow="Стиль игры" title="Как мы играем" />
            <div className="mt-8 flex flex-col gap-4">
              {about.playstyle.map((item) => {
                const Icon = playstyleIcons[item.icon] ?? Compass;
                return (
                  <div key={item.label} className="flex items-center gap-4 rounded-2xl border border-paper-300 bg-white p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sea/8 text-sea">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">{item.label}</p>
                      <p className="mt-0.5 text-sm text-ink/65">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </Section>

      {/* ============================ ИНФОГРАФИКА: СТРУКТУРА ============================ */}
      <Section tone="sea" id="structure">
        <SectionTitle
          eyebrow="Структура и иерархия"
          title="Устройство клана"
          lead="Четыре уровня ответственности — от руководства до обеспечения. У каждой роли своя зона работы."
          tone="dark"
        />

        <div className="mt-12 flex flex-col">
          {hierarchy.map((tier, ti) => (
            <div key={tier.level} className="relative border-t border-white/15 pt-6 pb-8">
              {ti < hierarchy.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-full left-1/2 h-4 w-px -translate-x-1/2 bg-white/25"
                />
              ) : null}
              <p className="text-sm font-semibold text-accent">{tier.level}</p>
              <div className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                {tier.roles.map((role) => (
                  <div key={role.title}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-display text-base font-semibold text-paper">{role.title}</p>
                      <span className="text-sm font-bold text-mist-300 num">×{role.count}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-mist-300">{role.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex items-center gap-3">
          <DemoBadge className="border-accent/60 bg-accent/20 text-white" />
          <p className="text-sm text-mist-300">{DEMO_NOTICE}</p>
        </div>
      </Section>

      {/* ============================ ПУТЬ РАЗВИТИЯ ============================ */}
      <Section tone="light">
        <SectionTitle
          eyebrow="Развитие"
          title="Путь участника"
          lead="Схема развития: каждый новобранец может вырасти до офицера, если готов брать на себя ответственность."
        />
        <ol className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
          {developmentPath.map((step, i) => (
            <li key={step.stage} className="relative border-t border-ink/15 pt-6">
              <span
                className="font-display text-4xl font-extrabold text-sea/15 num"
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-sea">{step.stage}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/70">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* ============================ ПРЕИМУЩЕСТВА ============================ */}
      <Section tone="mist">
        <SectionTitle
          eyebrow="Наши преимущества"
          title="Почему с нами комфортно играть"
        />
        <div className="mt-12 grid gap-x-14 sm:grid-cols-2">
          {about.advantages.map((item) => {
            const Icon = advantageIcons[item.icon] ?? Users;
            return (
              <article key={item.title} className="border-t border-ink/12 py-6">
                <h3 className="flex items-center gap-3 font-display text-lg font-semibold text-sea">
                  <Icon className="h-5 w-5 shrink-0 text-sea-400" aria-hidden="true" />
                  {item.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{item.text}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-4 rounded-2xl border border-sea/15 bg-white p-8">
          <p className="flex-1 text-lg font-semibold text-sea">Готов изучить устав и попробовать свои силы?</p>
          <Link to="/charter" className="btn btn-secondary">
            Читать устав
          </Link>
          <Link to="/apply/form" className="btn btn-primary">
            Подать демо
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>
    </>
  );
}
