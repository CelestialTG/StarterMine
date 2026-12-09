import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  content: ReactNode;
}

/**
 * Раскрывающиеся блоки (устав). Высота анимируется через grid-rows,
 * шеврон — transform/opacity. Клавиатура: стандартный button.
 */
export function Accordion({ items, defaultOpenId }: { items: AccordionItem[]; defaultOpenId?: string }) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
  const baseId = useId();

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const open = openId === item.id;
        const panelId = `${baseId}-${item.id}`;
        return (
          <div
            key={item.id}
            className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
              open ? 'border-sea/30 bg-white shadow-card' : 'border-paper-300 bg-white/70 hover:border-sea/25'
            }`}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenId(open ? null : item.id)}
              className="flex w-full items-start gap-4 px-5 py-5 text-left sm:px-7 sm:py-6"
            >
              <span className="mt-0.5 min-w-8 font-display text-sm font-bold text-accent num" aria-hidden="true">
                {item.meta}
              </span>
              <span className="flex-1">
                <span className="block font-display text-base font-semibold text-sea sm:text-lg">{item.title}</span>
              </span>
              <ChevronDown
                className={`mt-1 h-5 w-5 shrink-0 text-mist transition-transform duration-200 ease-out ${open ? 'rotate-180 text-sea' : ''}`}
                aria-hidden="true"
              />
            </button>
            <div
              id={panelId}
              className={`grid transition-[grid-template-rows] duration-300 ease-drawer ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="overflow-hidden">
                <div className="px-5 pb-6 sm:px-7">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
