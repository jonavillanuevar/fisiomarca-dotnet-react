/** Datos de contacto y redes de la clínica (tomados de la web original). */
export const CLINIC = {
  name: 'FisioMarca',
  descriptor: 'Centro de fisioterapia integral',
  phoneDisplay: '995 252 525',
  phoneHref: 'tel:+51995252525',
  whatsappDisplay: '+51 923 153 028',
  whatsappNumber: '51923153028',
  address: 'Los Olivos, Lima – Perú',
  mapsUrl: 'https://www.google.com/maps?q=FISIO%20MARCA',
  schedule: 'Lunes a viernes · 7:00 a.m. – 7:00 p.m.',
  sessionDuration: 'Sesiones de 45 minutos',
  instagram: 'https://www.instagram.com/fisiomarca/',
  facebook: 'https://www.facebook.com/profile.php?id=61555033215537',
  tiktok: 'https://www.tiktok.com/@fisiomarca',
} as const

/**
 * Construye un enlace wa.me con un mensaje precargado.
 * No se envían mensajes automáticos: la persona decide enviarlo desde su WhatsApp.
 */
export function whatsAppUrl(message: string): string {
  return `https://wa.me/${CLINIC.whatsappNumber}?text=${encodeURIComponent(message)}`
}

/**
 * Enlace wa.me para el teléfono de un cliente (por defecto Perú, +51).
 * Normaliza espacios, guiones y prefijos; nunca envía mensajes automáticamente.
 */
export function whatsAppUrlForPhone(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (!digits.startsWith('51')) digits = `51${digits}`

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export const WHATSAPP_GENERAL_MESSAGE =
  'Hola FisioMarca, quiero información sobre sus servicios y reservas.'
