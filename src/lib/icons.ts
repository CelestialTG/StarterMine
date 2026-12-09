import {
  ClipboardList,
  Crosshair,
  Flame,
  GraduationCap,
  Hammer,
  Network,
  Radio,
  Shield,
  type LucideIcon,
} from 'lucide-react';

/** Иконки для карточек преимуществ */
export const advantageIcons: Record<string, LucideIcon> = {
  sitemap: Network,
  clipboard: ClipboardList,
  graduation: GraduationCap,
  flame: Flame,
};

/** Иконки для стиля игры */
export const playstyleIcons: Record<string, LucideIcon> = {
  crosshair: Crosshair,
  shield: Shield,
  hammer: Hammer,
  radio: Radio,
};
