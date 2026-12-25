/** Esqueleto que se muestra mientras carga el catálogo. */
export function ServiceCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-ink/[0.06] bg-white shadow-[0_18px_40px_-30px_rgba(7,24,38,0.4)]"
      aria-hidden="true"
    >
      <div className="relative aspect-[4/3] animate-pulse bg-ink/[0.07]">
        <div className="absolute left-4 top-4 h-6 w-24 rounded-full bg-white/50" />
        <div className="absolute bottom-4 left-4 h-9 w-24 rounded-2xl bg-white/60" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="h-3 w-32 animate-pulse rounded-lg bg-ink/[0.07]" />
        <div className="h-5 w-2/3 animate-pulse rounded-lg bg-ink/[0.07]" />
        <div className="h-3.5 w-full animate-pulse rounded-lg bg-ink/[0.07]" />
        <div className="h-3.5 w-5/6 animate-pulse rounded-lg bg-ink/[0.07]" />
        <div className="mt-auto pt-5">
          <div className="h-9 w-full animate-pulse rounded-xl bg-ink/[0.07]" />
        </div>
      </div>
    </div>
  )
}
