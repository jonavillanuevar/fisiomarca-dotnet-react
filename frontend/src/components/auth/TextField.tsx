import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string
  label: string
  error?: string
  hint?: string
}

/** Campo de formulario con etiqueta, ayuda y error accesibles. */
export function TextField({ id, label, error, hint, className = '', ...inputProps }: TextFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60"
      >
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`mt-2 w-full rounded-[2px] border px-4 py-3 text-sm font-medium text-ink transition placeholder:text-ink/35 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60 ${
          error
            ? 'border-red-300 bg-red-50/40 focus:border-red-500'
            : 'border-ink/20 bg-mist/70 focus:border-ink'
        } ${className}`}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-ink/55">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
