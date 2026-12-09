/** Путь к статике с учётом base (GitHub Pages — /StarterMine/). */
export function asset(path: string): string {
  // import.meta.env существует только под Vite; вне сборки (SSR-тесты) — '/'
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = env?.BASE_URL || '/';
  return `${base}${path.replace(/^\//, '')}`;
}
