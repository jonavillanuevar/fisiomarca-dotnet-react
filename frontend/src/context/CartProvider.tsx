import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartContext, type CartItem, type CartServiceInput } from './cart-context'

const STORAGE_KEY = 'fisiomarca.cart.v1'

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((item) => {
      if (!item || typeof item !== 'object') return []
      const candidate = item as Record<string, unknown>
      if (
        typeof candidate.id !== 'number' ||
        typeof candidate.name !== 'string' ||
        typeof candidate.price !== 'number'
      ) {
        return []
      }

      return [
        {
          id: candidate.id,
          name: candidate.name,
          price: candidate.price,
          imageUrl: typeof candidate.imageUrl === 'string' ? candidate.imageUrl : null,
          categoryName: typeof candidate.categoryName === 'string' ? candidate.categoryName : null,
        },
      ]
    })
  } catch {
    return []
  }
}

/**
 * Carrito de servicios sin cantidades: agregar un servicio que ya está en el carrito no lo duplica.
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

  const add = useCallback((service: CartServiceInput) => {
    setItems((previous) => {
      if (previous.some((item) => item.id === service.id)) {
        return previous
      }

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
  }, [])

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
      has,
      add,
      remove,
      clear,
    }),
    [items, has, add, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
