export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-paper" role="status" aria-label="Загрузка страницы">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-pulse rounded-lg bg-sea" aria-hidden="true" />
        <p className="eyebrow text-mist">Загрузка…</p>
      </div>
    </div>
  );
}
