import type { ReactNode } from 'react';
import { DemoBadge, Container } from './primitives';

/**
 * Тёмная шапка внутренней страницы: заголовок, лид, декоративная сетка.
 */
export function PageHeader({
  eyebrow,
  title,
  lead,
  meta,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="relative isolate overflow-hidden bg-sea pt-28 pb-16 text-paper lg:pt-36 lg:pb-20">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-[0.16] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(120%_100%_at_80%_0%,black,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-32 -z-10 h-96 w-96 rounded-full bg-accent/12 blur-3xl"
      />
      <Container>
        <p className="eyebrow flex items-center gap-3 text-mist-300">
          <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.1rem,5.5vw,3.6rem)] leading-[1.08] font-extrabold">
          {title}
        </h1>
        {lead ? <p className="mt-5 max-w-2xl text-lg leading-relaxed text-paper/80">{lead}</p> : null}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <DemoBadge className="border-accent/60 bg-accent/20 text-white" />
          {meta}
        </div>
      </Container>
    </header>
  );
}
