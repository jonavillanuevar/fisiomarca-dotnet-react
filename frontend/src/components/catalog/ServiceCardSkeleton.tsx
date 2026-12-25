/** Esqueleto que se muestra mientras carga el catálogo. */
export function ServiceCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-sm shadow-ink/5"
      aria-hidden="true"
    >
      <div className="aspect-[4/3] animate-pulse bg-ink/10" />
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="h-5 w-2/3 animate-pulse rounded-full bg-ink/10" />
        <div className="h-3.5 w-full animate-pulse rounded-full bg-ink/10" />
        <div className="h-3.5 w-5/6 animate-pulse rounded-full bg-ink/10" />
        <div className="mt-auto flex items-center justify-between border-t border-ink/5 pt-4">
          <div className="h-6 w-16 animate-pulse rounded-full bg-ink/10" />
          <div className="h-9 w-28 animate-pulse rounded-full bg-ink/10" />
        </div>
      </div>
    </div>
  )
}
