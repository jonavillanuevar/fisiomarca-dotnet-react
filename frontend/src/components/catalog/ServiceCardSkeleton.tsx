/** Esqueleto que se muestra mientras carga el catálogo. */
export function ServiceCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-[3px] border border-ink/15 bg-white"
      aria-hidden="true"
    >
      <div className="relative aspect-[4/3] animate-pulse border-b border-ink/10 bg-ink/[0.07]">
        <div className="absolute left-3 top-3 h-6 w-24 rounded-[2px] bg-ink/15" />
        <div className="absolute bottom-3 left-3 h-9 w-24 rounded-[2px] bg-paper" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="h-3 w-32 animate-pulse rounded-[2px] bg-ink/[0.07]" />
        <div className="h-5 w-2/3 animate-pulse rounded-[2px] bg-ink/[0.07]" />
        <div className="h-3.5 w-full animate-pulse rounded-[2px] bg-ink/[0.07]" />
        <div className="h-3.5 w-5/6 animate-pulse rounded-[2px] bg-ink/[0.07]" />
        <div className="mt-auto pt-5">
          <div className="h-9 w-full animate-pulse rounded-[2px] bg-ink/[0.07]" />
        </div>
      </div>
    </div>
  )
}
