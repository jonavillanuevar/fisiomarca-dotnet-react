import { createContext, useContext } from 'react'

/** Máximo de servicios que se pueden reservar juntos en una cita (3 × 45 min = 135 min). */
export const MAX_CART_ITEMS = 3

export type AddToCartResult = 'added' | 'already-in-cart' | 'limit-reached'

/** Servicio agregado al carrito. No hay cantidades: cada servicio aparece una sola vez. */
export interface CartItem {
  id: number
  name: string
  price: number
  imageUrl: string | null
  categoryName: string | null
}

export interface CartServiceInput {
  id: number
  name: string
  price: number
  imageUrl?: string | null
  categoryName?: string | null
}

export interface CartContextValue {
  items: CartItem[]
  count: number
  total: number
  isFull: boolean
  has: (serviceId: number) => boolean
  add: (service: CartServiceInput) => AddToCartResult
  remove: (serviceId: number) => void
  clear: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
export function useCart(): CartContextValue {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart debe usarse dentro de <CartProvider>.')
  }

  return context
}
