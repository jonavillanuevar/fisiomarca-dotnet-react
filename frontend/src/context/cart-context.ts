import { createContext, useContext } from 'react'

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
  has: (serviceId: number) => boolean
  add: (service: CartServiceInput) => void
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
