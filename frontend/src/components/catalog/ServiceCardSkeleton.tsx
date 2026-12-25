/** Esqueleto con la forma de la tarjeta original de servicio. */
export function ServiceCardSkeleton() {
  return (
    <div className="svc-card" aria-hidden="true">
      <div className="svc-imgwrap">
        <div className="h-[200px] w-full animate-pulse rounded-[18px] bg-[#e3ecfa]" />
      </div>
      <div className="svc-body">
        <div className="mb-3 h-5 w-2/3 animate-pulse rounded-md bg-[#e8eef7]" />
        <div className="mb-2 h-3.5 w-full animate-pulse rounded-md bg-[#eef2f7]" />
        <div className="mb-2 h-3.5 w-5/6 animate-pulse rounded-md bg-[#eef2f7]" />
        <div className="mb-2 h-3.5 w-2/3 animate-pulse rounded-md bg-[#eef2f7]" />
        <div className="svc-bottom">
          <div className="h-7 w-24 animate-pulse rounded-md bg-[#e8eef7]" />
          <div className="h-11 w-full animate-pulse rounded-[14px] bg-[#e3ecfa]" />
        </div>
      </div>
    </div>
  )
}
