import type { ReactNode } from 'react'

interface SectionHeadingProps {
  eyebrow: string
  /** Admite JSX para resaltar una palabra: `<em className="not-italic text-aqua">...</em>` en oscuro o `<em className="not-italic bg-aqua px-1.5 text-ink">...</em>` en claro. */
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
          className={`inline-flex items-center gap-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
            dark ? 'text-aqua' : 'text-ink'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-[2px] w-4 ${dark ? 'bg-aqua' : 'bg-ink'}`}
          />
          {eyebrow}
        </p>
        <h2
          className={`mt-4 font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.04em] [font-stretch:86%] sm:text-4xl lg:text-[2.85rem] ${
            dark ? 'text-paper' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 text-sm leading-relaxed sm:text-base ${
              dark ? 'text-paper/65' : 'text-ink/65'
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
