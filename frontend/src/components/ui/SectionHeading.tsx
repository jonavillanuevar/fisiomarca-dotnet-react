import type { ReactNode } from 'react'

interface SectionHeadingProps {
  eyebrow: string
  title: string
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
          className={`text-xs font-bold uppercase tracking-[0.2em] ${
            dark ? 'text-teal' : 'text-primary'
          }`}
        >
          {eyebrow}
        </p>
        <h2
          className={`mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl ${
            dark ? 'text-white' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 text-base leading-relaxed ${
              dark ? 'text-white/65' : 'text-ink/65'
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
