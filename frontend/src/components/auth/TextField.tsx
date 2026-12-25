import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string
  label: string
  error?: string
  hint?: string
}

/** Campo de formulario con etiqueta, ayuda y error accesibles, al estilo del proyecto original. */
export function TextField({ id, label, error, hint, className = '', ...inputProps }: TextFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`form-control${error ? ' is-invalid' : ''} ${className}`}
      />
      {hint && !error && (
        <p id={hintId} className="fm-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="fm-field-error">
          {error}
        </p>
      )}
    </div>
  )
}
