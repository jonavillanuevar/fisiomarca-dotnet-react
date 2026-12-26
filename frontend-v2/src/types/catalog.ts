/** Servicio del catálogo público (coincide con ServiceCatalogItem de la API). */
export interface ServiceCatalogItem {
  id: number
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  categoryId: number | null
  categoryName: string | null
}

/** Categoría del catálogo público (coincide con CategoryItem de la API). */
export interface CategoryItem {
  id: number
  name: string
  description: string | null
  imageUrl: string | null
}
