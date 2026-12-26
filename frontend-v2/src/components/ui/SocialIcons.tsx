interface IconProps {
  className?: string
}

// lucide-react ya no incluye iconos de marcas, así que definimos estos tres SVG pequeños.

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm10 2H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm-5 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z" />
    </svg>
  )
}

export function FacebookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8h2.7l.4-3H13.5V9.1c0-.9.3-1.5 1.6-1.5h1.6V5a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4V11H8v3h2.5v8h3z" />
    </svg>
  )
}

export function TikTokIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.5 2h2c.2 2 1.5 3.7 3.5 4.1V8c-1.6-.1-3-.6-4-1.5v8.2a6.2 6.2 0 1 1-6.2-6.2c.4 0 .8 0 1.2.1v2.2c-.4-.2-.8-.2-1.2-.2a3.9 3.9 0 1 0 3.9 3.9V2z" />
    </svg>
  )
}
