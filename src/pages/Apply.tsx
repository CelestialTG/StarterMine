import { AppLink as Link } from '../components/ui/AppLink';
import { ArrowRight, ClipboardCheck, Info, Video } from 'lucide-react';
import { DemoBadge, Reveal, Section, SectionTitle } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { demoRequirements, demoRequirementsNote, recruitStages } from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

export default function Apply() {
  usePageMeta(
    'Подача демо — вступить в YZI RUST',
    'Как проходит демонстрационная проверка потенциального участника YZI: этапы отбора и требования к демо.',
  );

  return (
    <>
      <PageHeader
        eyebrow="Набор"
        title="ВСТУПИ В YZI"
        lead="Мы ищем игроков, которым важны командная игра и дисциплина. Отбор проходит честно и прозрачно: от изучения устава до итогового решения."
      />

      {/* ============================ ЭТАПЫ ============================ */}
      <Section tone="light">
        <SectionTitle
          eyebrow="Процесс отбора"
          title="Шесть этапов до решения"
          lead="Демонстрационная проверка потенциального участника устроена как понятный маршрут — без скрытых условий."
        />
        <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recruitStages.map((stage, i) => (
            <Reveal key={stage.step} delay={i * 70}>
              <li className="card hover-lift relative h-full p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sea font-display text-base font-bold text-paper num">
                  {stage.step}
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-sea">{stage.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink/70">{stage.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* ============================ ТРЕБОВАНИЯ К ДЕМО ============================ */}
      <Section tone="ink">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <SectionTitle
              eyebrow="Требования к демо"
              title="Что показать в записи"
              lead="Короткий видеоматериал важнее длинного резюме: он показывает, как ты играешь на самом деле."
              tone="dark"
            />
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent/12 p-5">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-paper/85">{demoRequirementsNote}</p>
            </div>
          </Reveal>

          <Reveal delay={110}>
            <div className="rounded-2xl border border-white/12 bg-white/6 p-7">
              <p className="flex items-center gap-3 font-display text-lg font-semibold text-paper">
                <Video className="h-5 w-5 text-accent" aria-hidden="true" />
                Чек-лист подготовки
                <DemoBadge className="border-accent/60 bg-accent/20 text-white" />
              </p>
              <ul className="mt-6 flex flex-col gap-4">
                {demoRequirements.map((req) => (
                  <li key={req} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="text-base leading-relaxed text-paper/85">{req}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-5 rounded-2xl border border-white/12 bg-white/6 p-8">
          <div className="flex-1">
            <p className="font-display text-xl font-semibold text-paper">Всё готово? Отправляй заявку.</p>
            <p className="mt-2 text-sm text-mist-300">
              Заполнение занимает пару минут. Форма сейчас работает в демонстрационном режиме.
            </p>
          </div>
          <Link to="/apply/form" className="btn btn-primary">
            Перейти к форме
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>
    </>
  );
}
