import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string
  label: string
  error?: string
  hint?: string
}

/** Campo de formulario v2: etiqueta compacta, input píldora claro y error accesible. */
export function TextField({ id, label, error, hint, className = '', ...inputProps }: TextFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label htmlFor={id} className="v2-label">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`v2-input${error ? ' is-invalid' : ''} ${className}`}
      />
      {hint && !error && (
        <p id={hintId} className="v2-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="v2-field-error">
          {error}
        </p>
      )}
    </div>
  )
}
