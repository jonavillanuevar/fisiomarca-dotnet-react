import { CheckCircle2, CircleAlert, Info } from 'lucide-react'
import type { ReactNode } from 'react'

type AlertTone = 'error' | 'success' | 'info'

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  error: {
    box: 'fm-alert fm-alert-danger',
    icon: <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  success: {
    box: 'fm-alert fm-alert-success',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  info: {
    box: 'fm-alert fm-alert-info',
    icon: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
}

/** Aviso para errores y confirmaciones dentro de los formularios de cuenta. */
export function FormAlert({ tone = 'error', children }: { tone?: AlertTone; children: ReactNode }) {
  const { box, icon } = tones[tone]

  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={box}>
      {icon}
      <span>{children}</span>
    </div>
  )
}
