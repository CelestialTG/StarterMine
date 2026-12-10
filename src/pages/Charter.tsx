import { ArrowRight, FileEdit } from 'lucide-react';
import { Accordion } from '../components/ui/Accordion';
import { DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { charter, DEMO_NOTICE, disciplineSystem } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

export default function Charter() {
  usePageMeta(
    'Устав клана — WORX TEAM',
    'Демонстрационный устав WRX: 10 разделов, правила поведения, дисциплинарная система.',
  );

  const accordionItems = charter.map((cat) => ({
    id: cat.id,
    meta: String(cat.number).padStart(2, '0'),
    title: (
      <span>
        {cat.title}
        <span className="mt-1 block text-sm font-medium text-mist">{cat.summary}</span>
      </span>
    ),
    content: (
      <>
        <ul className="flex flex-col gap-2.5">
          {cat.rules.map((rule) => (
            <li key={rule} className="flex items-start gap-3 text-sm leading-relaxed text-ink/75">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              {rule}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-center gap-2.5">
          <DemoBadge />
          <p className="text-xs text-ink/55">Редакция раздела — демонстрационная.</p>
        </div>
      </>
    ),
  }));

  return (
    <>
      <PageHeader
        eyebrow="Устав"
        title="Устав клана WRX"
        lead="Десять разделов, которые определяют жизнь клана: поведение, дисциплина, операции, ресурсы и ответственность."
      />

      {/* ============================ ДИСЦИПЛИНАРНАЯ СИСТЕМА ============================ */}
      <Section tone="mist" className="!pt-14">
        <SectionTitle
          eyebrow="Система дисциплины"
          title="Как разбираются нарушения"
          lead="Прозрачная цепочка от предупреждения до окончательного решения — без «серых зон»."
        />
        <Reveal>
          <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {disciplineSystem.map((step, i) => (
              <li key={step.step} className="relative">
                <div className="card h-full p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/12 font-display text-sm font-bold text-accent num">
                    {step.step}
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold text-sea">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.text}</p>
                </div>
                {i < disciplineSystem.length - 1 ? (
                  <ArrowRight
                    className="absolute top-1/2 -right-3 hidden h-5 w-5 text-mist lg:block"
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            ))}
          </ol>
        </Reveal>
        <div className="mt-8 flex items-center gap-3">
          <DemoBadge />
          <p className="text-sm text-ink/60">
            Система дисциплины — демонстрационная (DEMO). Реальный порядок будет утверждён руководством.
          </p>
        </div>
      </Section>

      {/* ============================ РАЗДЕЛЫ УСТАВА ============================ */}
      <Section tone="light">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle
            eyebrow="Разделы"
            title="Полный текст устава"
            lead="Нажми на раздел, чтобы раскрыть его содержимое."
          />
          <div className="flex items-center gap-2.5 rounded-xl border border-sea/15 bg-white px-4 py-3 text-sm text-ink/70">
            <FileEdit className="h-4 w-4 text-sea-400" aria-hidden="true" />
            Редактируется в <code className="rounded bg-paper-200 px-1.5 py-0.5 text-xs text-sea">src/data/demo.ts</code>
          </div>
        </div>

        <div className="mt-10">
          <Accordion items={accordionItems} defaultOpenId="general" />
        </div>

        <div className="mt-10 rounded-2xl border border-paper-300 bg-white p-6">
          <p className="text-sm leading-relaxed text-ink/70">
            {DEMO_NOTICE} Устав подготовлен как демонстрационный образец: его можно заменить настоящей
            редакцией, изменив данные в файле конфигурации — структура страницы сохранится.
          </p>
        </div>
      </Section>
    </>
  );
}
