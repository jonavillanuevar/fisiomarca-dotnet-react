/** Esqueleto con la forma de la tarjeta v2 de servicio. */
export function ServiceCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-[1.9rem] border border-line bg-white"
      aria-hidden="true"
    >
      <div className="m-3 mb-0 aspect-[4/3] animate-pulse rounded-[1.5rem] bg-mist" />
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="h-5 w-2/3 animate-pulse rounded-full bg-mist" />
        <div className="h-3.5 w-full animate-pulse rounded-full bg-mist" />
        <div className="h-3.5 w-5/6 animate-pulse rounded-full bg-mist" />
        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-5">
          <div className="h-7 w-24 animate-pulse rounded-full bg-mist" />
          <div className="h-9 w-36 animate-pulse rounded-full bg-mist" />
        </div>
      </div>
    </div>
  )
}
