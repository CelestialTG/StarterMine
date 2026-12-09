import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * Вкладки с клавиатурной навигацией (←/→, Home/End) и roving tabindex.
 */
export function Tabs({ items, defaultId }: { items: TabItem[]; defaultId?: string }) {
  const [activeId, setActiveId] = useState(defaultId ?? items[0].id);
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = items.findIndex((t) => t.id === activeId);
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    setActiveId(items[next].id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  };

  const active = items.find((t) => t.id === activeId) ?? items[0];

  return (
    <div>
      <div
        ref={listRef}
        role="tablist"
        aria-label="Разделы"
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-2 rounded-2xl border border-paper-300 bg-white p-1.5"
      >
        {items.map((tab) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              className={`min-h-11 flex-1 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out ${
                selected ? 'bg-sea text-paper' : 'text-ink/70 hover:bg-paper-200 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel-${active.id}`}
        aria-labelledby={`${baseId}-tab-${active.id}`}
        className="mt-6 focus-visible:outline-2"
        tabIndex={0}
      >
        {active.content}
      </div>
    </div>
  );
}
