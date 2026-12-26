import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CartContext,
  MAX_CART_ITEMS,
  type AddToCartResult,
  type CartItem,
  type CartServiceInput,
} from './cart-context'

const STORAGE_KEY = 'fisiomarca.cart.v1'

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    const seen = new Set<number>()
    const items: CartItem[] = []

    for (const item of parsed) {
      if (items.length >= MAX_CART_ITEMS) break
      if (!item || typeof item !== 'object') continue
      const candidate = item as Record<string, unknown>
      if (
        typeof candidate.id !== 'number' ||
        typeof candidate.name !== 'string' ||
        typeof candidate.price !== 'number' ||
        seen.has(candidate.id)
      ) {
        continue
      }

      seen.add(candidate.id)
      items.push({
        id: candidate.id,
        name: candidate.name,
        price: candidate.price,
        imageUrl: typeof candidate.imageUrl === 'string' ? candidate.imageUrl : null,
        categoryName: typeof candidate.categoryName === 'string' ? candidate.categoryName : null,
      })
    }

    return items
  } catch {
    return []
  }
}

/**
 * Carrito de servicios sin cantidades y con máximo de 3 servicios por cita:
 * agregar un servicio que ya está en el carrito no lo duplica y, si ya hay 3, no se agrega.
 * Se guarda en localStorage para sobrevivir a la recarga; el precio definitivo siempre lo calcula la API.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readStoredCart)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Sin localStorage el carrito funciona igual durante la sesión actual.
    }
  }, [items])

  const add = useCallback(
    (service: CartServiceInput): AddToCartResult => {
      if (items.some((item) => item.id === service.id)) {
        return 'already-in-cart'
      }

      if (items.length >= MAX_CART_ITEMS) {
        return 'limit-reached'
      }

      setItems((previous) => {
        if (previous.some((item) => item.id === service.id)) return previous
        if (previous.length >= MAX_CART_ITEMS) return previous

        return [
          ...previous,
          {
            id: service.id,
            name: service.name,
            price: service.price,
            imageUrl: service.imageUrl ?? null,
            categoryName: service.categoryName ?? null,
          },
        ]
      })

      return 'added'
    },
    [items],
  )

  const remove = useCallback((serviceId: number) => {
    setItems((previous) => previous.filter((item) => item.id !== serviceId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const has = useCallback((serviceId: number) => items.some((item) => item.id === serviceId), [items])

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      total: items.reduce((sum, item) => sum + item.price, 0),
      isFull: items.length >= MAX_CART_ITEMS,
      has,
      add,
      remove,
      clear,
    }),
    [items, has, add, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
