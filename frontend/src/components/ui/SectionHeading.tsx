import type { ReactNode } from 'react'

interface SectionHeadingProps {
  eyebrow: string
  /** Admite JSX para resaltar una palabra con la serif de acento: `<em className="font-display font-normal italic text-primary">...</em>` */
  title: ReactNode
  description?: string
  align?: 'left' | 'center'
  action?: ReactNode
  dark?: boolean
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  action,
  dark = false,
}: SectionHeadingProps) {
  const centered = align === 'center'

  return (
    <div
      className={`flex flex-col gap-6 ${
        centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'
      }`}
    >
      <div className={`max-w-2xl ${centered ? 'mx-auto' : ''}`}>
        <p
          className={`inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] ${
            dark ? 'text-aqua' : 'text-ocean'
          }`}
        >
          <span
            aria-hidden="true"
            className="h-px w-7 bg-gradient-to-r from-teal to-coral"
          />
          {eyebrow}
        </p>
        <h2
          className={`mt-4 text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-4xl lg:text-[2.85rem] ${
            dark ? 'text-white' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 text-base leading-relaxed sm:text-lg ${
              dark ? 'text-white/60' : 'text-ink/60'
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
