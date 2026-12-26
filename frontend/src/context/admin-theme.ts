import { createContext, useContext } from 'react'

export type AdminTheme = 'light' | 'dark'

export interface AdminThemeContextValue {
  theme: AdminTheme
  toggleTheme: () => void
}

export const AdminThemeContext = createContext<AdminThemeContextValue | null>(null)

export function useAdminTheme(): AdminThemeContextValue {
  const context = useContext(AdminThemeContext)

  if (!context) {
    throw new Error('useAdminTheme debe usarse dentro de <AdminLayout>.')
  }

  return context
}
