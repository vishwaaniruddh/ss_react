import { create } from 'zustand'
import { API_BASE_URL } from '@/utils/api'

let lastCheckAt = 0

export function getAdminBaseUrl() {
  const envUrl = import.meta.env?.VITE_ADMIN_BASE_URL
  if (envUrl) return envUrl.replace(/\/+$/, '')

  if (typeof window !== 'undefined') {
    const { hostname, port, pathname } = window.location
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && (port === '5174' || port === '5173')) {
      return 'http://localhost/ss/new_admin'
    }
    if (pathname.startsWith('/ss/')) {
      return '/ss/new_admin'
    }
  }
  return '/new_admin'
}

const useAdminAuth = create((set) => ({
  isAdmin: false,
  canEditProducts: false,
  adminUser: null,
  checked: false,

  checkAdminSession: async (force = false) => {
    const now = Date.now()
    if (!force && now - lastCheckAt < 5000) return
    lastCheckAt = now

    try {
      const res = await fetch(`${API_BASE_URL}/admin-session.php`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      })
      if (!res.ok) {
        set({ isAdmin: false, canEditProducts: false, adminUser: null, checked: true })
        return
      }
      const data = await res.json()
      if (data?.status === 'success' && data?.authenticated === true) {
        const canEdit = Boolean(data.admin?.can_edit_products)
        set({ isAdmin: true, canEditProducts: canEdit, adminUser: data.admin || null, checked: true })
      } else {
        set({ isAdmin: false, canEditProducts: false, adminUser: null, checked: true })
      }
    } catch {
      set({ isAdmin: false, canEditProducts: false, adminUser: null, checked: true })
    }
  },

  getAdminEditUrl: (product) => {
    const adminBase = getAdminBaseUrl()
    const baseHref = typeof window !== 'undefined' ? window.location.href.split('#')[0] : ''
    const returnUrl = baseHref ? `${baseHref}#product-${product.id}` : ''
    const params = new URLSearchParams({
      controller: 'product',
      action: 'edit',
      id: String(product.id),
      type: String(product.type || 'jewellery'),
    })
    if (returnUrl) {
      params.set('return_url', returnUrl)
    }
    return `${adminBase}/index.php?${params.toString()}`
  },
}))

export default useAdminAuth
