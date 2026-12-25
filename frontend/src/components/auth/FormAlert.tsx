import { CheckCircle2, CircleAlert, Info } from 'lucide-react'
import type { ReactNode } from 'react'

type AlertTone = 'error' | 'success' | 'info'

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  error: {
    box: 'border-red-200 bg-red-50 text-red-800',
    icon: <CircleAlert className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />,
  },
  success: {
    box: 'border-ink/20 bg-aqua/25 text-ink',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />,
  },
  info: {
    box: 'border-ink/20 bg-ink/[0.04] text-ink',
    icon: <Info className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />,
  },
}

/** Aviso plano para errores y confirmaciones dentro de los formularios de cuenta. */
export function FormAlert({ tone = 'error', children }: { tone?: AlertTone; children: ReactNode }) {
  const { box, icon } = tones[tone]

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-[2px] border px-4 py-3 text-sm font-semibold leading-relaxed ${box}`}
    >
      {icon}
      <span>{children}</span>
    </div>
  )
}
