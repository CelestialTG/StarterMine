import {
  Activity,
  Crosshair,
  GraduationCap,
  Shield,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Counter, DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { Tabs } from '../components/ui/Tabs';
import { BarCompare, Donut, LineChart, Progress } from '../components/ui/charts';
import { achievements, DEMO_NOTICE, heroStats, opsTimeline, stats, wipeComparison } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

const achievementIcons: Record<string, LucideIcon> = {
  shield: Shield,
  crosshair: Crosshair,
  growth: TrendingUp,
  graduation: GraduationCap,
};

function OverviewTab() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-10 sm:grid-cols-2">
        <div className="card flex flex-wrap items-center justify-center gap-8 p-8">
          <Donut
            value={stats.successRate}
            center={`${stats.successRate}%`}
            caption="Успешных операций (19 из 24)"
            color="var(--color-sea-400)"
          />
          <Donut
            value={stats.activity}
            center={`${stats.activity}%`}
            caption="Средняя активность состава"
            color="var(--color-accent)"
            trackColor="rgba(220, 53, 69, 0.12)"
          />
        </div>

        <div className="card flex flex-col justify-center gap-7 p-8">
          <Progress label="Готовность к рейдам" value={stats.raidReadiness} />
          <Progress label="Командная слаженность" value={stats.teamworkScore} />
          <Progress label="Рост состава за вайп" value={stats.growth} tone="accent" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Операций на участника', value: stats.avgOpsPerMember, suffix: '' },
          { label: 'Совместный опыт', value: 2, suffix: ' года' },
          { label: 'Успешных операций', value: stats.successfulOperations, suffix: '' },
          { label: 'Всего операций', value: stats.operations, suffix: '' },
        ].map((card, i) => (
          <Reveal key={card.label} delay={i * 60}>
            <div className="card p-6">
              <p className="text-sm font-medium text-ink/65">{card.label}</p>
              <p className="mt-2 font-display text-3xl font-bold text-sea">
                <Counter value={card.value} suffix={card.suffix} />
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function OperationsTab() {
  return (
    <div className="flex flex-col gap-8">
      <div className="card p-7 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-xl font-semibold text-sea">Динамика операций</h3>
          <div className="flex items-center gap-3">
            <Activity className="h-4 w-4 text-sea-400" aria-hidden="true" />
            <span className="text-sm text-ink/65">Май — Декабрь (DEMO-период)</span>
          </div>
        </div>
        <div className="mt-7 text-ink">
          <LineChart
            labels={opsTimeline.map((d) => d.month)}
            yCaption="Количество операций по месяцам"
            series={[
              { key: 'Проведено операций', color: '#2A6172', data: opsTimeline.map((d) => d.ops) },
              { key: 'Успешные', color: '#DC3545', data: opsTimeline.map((d) => d.success) },
            ]}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-sea/15 bg-sea/5 p-6">
        <p className="text-sm leading-relaxed text-ink/70">
          Пик активности — осень: 4 операции в месяц. Доля успешных стабильно высокая, провалы
          приходятся на сложные ночные штурмы. {DEMO_NOTICE}
        </p>
      </div>
    </div>
  );
}

function ComparisonTab() {
  return (
    <div className="flex flex-col gap-8">
      <div className="card p-7 sm:p-9">
        <h3 className="font-display text-xl font-semibold text-sea">Текущий вайп против предыдущего</h3>
        <p className="mt-2 text-sm text-ink/65">
          Сравнение ключевых показателей за два игровых сезона.
        </p>
        <div className="mt-8">
          <BarCompare rows={wipeComparison.map((r) => ({ ...r }))} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {wipeComparison.map((row, i) => {
          const delta = row.current - row.previous;
          return (
            <Reveal key={row.metric} delay={i * 70}>
              <div className="card p-6">
                <p className="text-sm font-medium text-ink/65">{row.metric}</p>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold text-sea num">{row.current}</span>
                  <span className="rounded-md bg-sea/10 px-2 py-0.5 text-xs font-bold text-sea num">
                    +{delta}
                  </span>
                </p>
                <p className="mt-1 text-xs text-mist">было: {row.previous}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

export default function Stats() {
  usePageMeta(
    'Статистика и достижения — YZI RUST',
    'Демонстрационная статистика клана YZI: операции, активность, состав и достижения.',
  );

  return (
    <>
      <PageHeader
        eyebrow="Статистика"
        title="Цифры и достижения"
        lead="Наглядная картина жизни клана: активность, операции, динамика и сравнение сезонов."
      />

      {/* Крупные показатели */}
      <Section tone="light" className="!pt-14">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {heroStats.map((stat, i) => (
            <Reveal key={stat.id} delay={i * 70}>
              <div className="card hover-lift p-7">
                <div className="flex items-start justify-between">
                  <p className="text-sm font-medium text-ink/65">{stat.label}</p>
                  <DemoBadge />
                </div>
                <p className="mt-3 font-display text-[2.6rem] leading-none font-extrabold text-sea">
                  <Counter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mt-2 text-xs text-mist">Демонстрационный показатель</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Вкладки: обзор / операции / сравнение */}
        <div className="mt-14">
          <Tabs
            items={[
              { id: 'overview', label: 'Обзор', content: <OverviewTab /> },
              { id: 'operations', label: 'Операции', content: <OperationsTab /> },
              { id: 'comparison', label: 'Сравнение вайпов', content: <ComparisonTab /> },
            ]}
            defaultId="overview"
          />
        </div>
      </Section>

      {/* Достижения */}
      <Section tone="mist">
        <SectionTitle
          eyebrow="Достижения"
          title="Чем мы гордимся"
          lead="Демонстрационные достижения — примеры того, как будет устроен этот раздел."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {achievements.map((item, i) => {
            const Icon = achievementIcons[item.icon] ?? Trophy;
            return (
              <Reveal key={item.id} delay={i * 70}>
                <article className="card hover-lift flex h-full flex-col p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/12 text-accent">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-semibold text-sea">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink/70">{item.text}</p>
                  <div className="mt-auto pt-5">
                    <DemoBadge />
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <p className="mt-10 text-sm text-ink/60">{DEMO_NOTICE}</p>
      </Section>
    </>
  );
}
