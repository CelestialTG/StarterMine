import { AppLink as Link } from '../components/ui/AppLink';
import { ArrowRight, Check, Compass, Users } from 'lucide-react';
import { DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { advantageIcons, playstyleIcons } from '../lib/icons';
import { about, clan, DEMO_NOTICE, developmentPath, hierarchy } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

export default function About() {
  usePageMeta(
    'О клане — YZI RUST',
    'История, принципы, цели, стиль игры и структура клана YZI. Демонстрационные данные.',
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
              title="Как формировался YZI"
            />
            <div className="mt-8 flex flex-col gap-5">
              {about.history.map((paragraph, i) => (
                <Reveal key={i} delay={i * 80}>
                  <div className="flex gap-4">
                    <span
                      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sea font-display text-xs font-bold text-paper num"
                      aria-hidden="true"
                    >
                      0{i + 1}
                    </span>
                    <p className="text-base leading-relaxed text-ink/75">{paragraph}</p>
                  </div>
                </Reveal>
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
          title="На чём стоит YZI"
          lead="Принципы — не лозунги, а рабочие правила: они определяют, как проходят операции и как участники общаются друг с другом."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {about.principles.map((p, i) => (
            <Reveal key={p.id} delay={i * 60}>
              <article className="card hover-lift h-full p-7">
                <h3 className="font-display text-lg font-semibold text-sea">{p.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/70">{p.text}</p>
              </article>
            </Reveal>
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

        <div className="mt-12 flex flex-col gap-4">
          {hierarchy.map((tier, ti) => (
            <Reveal key={tier.level} delay={ti * 90}>
              <div className="relative">
                {ti < hierarchy.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-full left-1/2 h-4 w-px -translate-x-1/2 bg-white/25"
                  />
                ) : null}
                <div className="rounded-2xl border border-white/12 bg-white/6 p-5 sm:p-6">
                  <p className="eyebrow text-accent">{tier.level}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {tier.roles.map((role) => (
                      <div key={role.title} className="rounded-xl border border-white/12 bg-ink/40 px-5 py-4">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="font-display text-base font-semibold text-paper">{role.title}</p>
                          <span className="rounded-md bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent num">
                            ×{role.count}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-mist-300">{role.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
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
        <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {developmentPath.map((step, i) => (
            <Reveal key={step.stage} delay={i * 80}>
              <li className="card relative h-full p-7">
                <span
                  className="font-display text-5xl font-extrabold text-sea/10 num"
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-sea">{step.stage}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink/70">{step.text}</p>
                {i < developmentPath.length - 1 ? (
                  <ArrowRight
                    className="absolute top-1/2 -right-3 hidden h-5 w-5 text-mist lg:block"
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* ============================ ПРЕИМУЩЕСТВА ============================ */}
      <Section tone="mist">
        <SectionTitle
          eyebrow="Наши преимущества"
          title="Почему с нами комфортно играть"
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {about.advantages.map((item, i) => {
            const Icon = advantageIcons[item.icon] ?? Users;
            return (
              <Reveal key={item.title} delay={i * 70}>
                <article className="card hover-lift flex h-full gap-5 p-7">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sea text-paper">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-sea">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">{item.text}</p>
                  </div>
                </article>
              </Reveal>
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
