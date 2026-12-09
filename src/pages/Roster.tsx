import { useMemo, useState } from 'react';
import { Activity, Clock, Star, Target, Users } from 'lucide-react';
import { DemoBadge, Reveal, Section } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import {
  DEMO_NOTICE,
  members,
  roleLabels,
  statusLabels,
  type MemberRole,
  type MemberStatus,
} from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

const roleOrder: MemberRole[] = ['leader', 'deputy', 'officer', 'raider', 'fighter', 'support'];

const statusStyles: Record<MemberStatus, string> = {
  active: 'bg-sea-400',
  leave: 'bg-mist',
  inactive: 'bg-paper-300',
};

function MemberCard({
  nickname,
  role,
  status,
  specialization,
  stats,
}: (typeof members)[number]) {
  const initials = nickname.replace('Player ', 'P');
  return (
    <article className="card hover-lift flex h-full flex-col p-6">
      <div className="flex items-start gap-4">
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#102D35_0%,#2A6172_100%)] font-display text-lg font-bold text-paper"
          aria-hidden="true"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-lg font-semibold text-sea">{nickname}</h3>
            <DemoBadge />
          </div>
          <p className="mt-1 flex items-center gap-2 text-sm">
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-bold tracking-wide uppercase ${
                role === 'leader' || role === 'deputy'
                  ? 'bg-accent/12 text-accent'
                  : 'bg-sea/10 text-sea'
              }`}
            >
              {roleLabels[role]}
            </span>
            <span className="flex items-center gap-1.5 text-ink/60">
              <span
                className={`inline-block h-2 w-2 rounded-full ${statusStyles[status]}`}
                aria-hidden="true"
              />
              {statusLabels[status]}
            </span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm text-ink/70">{specialization}</p>

      <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-paper-200 p-3.5">
        <div className="text-center">
          <dt className="flex items-center justify-center gap-1 text-[11px] text-mist">
            <Clock className="h-3 w-3" aria-hidden="true" /> Часы
          </dt>
          <dd className="mt-1 font-display text-base font-bold text-sea num">{stats.hours}</dd>
        </div>
        <div className="border-x border-paper-300 text-center">
          <dt className="flex items-center justify-center gap-1 text-[11px] text-mist">
            <Target className="h-3 w-3" aria-hidden="true" /> Операции
          </dt>
          <dd className="mt-1 font-display text-base font-bold text-sea num">{stats.ops}</dd>
        </div>
        <div className="text-center">
          <dt className="flex items-center justify-center gap-1 text-[11px] text-mist">
            <Star className="h-3 w-3" aria-hidden="true" /> Рейтинг
          </dt>
          <dd className="mt-1 font-display text-base font-bold text-sea num">{stats.rating}</dd>
        </div>
      </dl>
    </article>
  );
}

export default function Roster() {
  usePageMeta('Состав клана — YZI RUST', 'Карточки игроков, роли и демонстрационная статистика состава YZI.');
  const [filter, setFilter] = useState<MemberRole | 'all'>('all');

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) map.set(m.role, (map.get(m.role) ?? 0) + 1);
    return map;
  }, []);

  const filtered = filter === 'all' ? members : members.filter((m) => m.role === filter);

  const filters: { id: MemberRole | 'all'; label: string }[] = [
    { id: 'all', label: `Все · ${members.length}` },
    ...roleOrder.map((r) => ({ id: r, label: `${roleLabels[r]} · ${counts.get(r) ?? 0}` })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Состав"
        title="Игроки YZI"
        lead="Демонстрационные карточки состава: роли, активность и специализация. Реальный состав будет опубликован позднее."
      />

      <Section tone="light" className="!pt-12">
        <div
          role="group"
          aria-label="Фильтр по ролям"
          className="flex flex-wrap gap-2.5 rounded-2xl border border-paper-300 bg-white p-3"
        >
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150 ease-out ${
                  active
                    ? 'bg-sea text-paper'
                    : 'bg-paper-200 text-ink/75 hover:bg-sea/10 hover:text-sea'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/8 p-4">
          <Users className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-ink/80">
            <strong>Внимание:</strong> все игроки на этой странице — вымышленные демонстрационные
            обозначения (Player 01, Player 02…). Это <strong>не реальные участники</strong> клана. {DEMO_NOTICE}
          </p>
        </div>

        <p className="mt-6 flex items-center gap-2 text-sm text-ink/60">
          <Activity className="h-4 w-4 text-sea-400" aria-hidden="true" />
          Показано карточек: <strong className="text-sea num">{filtered.length}</strong>
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m, i) => (
            <Reveal key={m.id} delay={Math.min(i, 5) * 60}>
              <MemberCard {...m} />
            </Reveal>
          ))}
        </div>
      </Section>
    </>
  );
}
