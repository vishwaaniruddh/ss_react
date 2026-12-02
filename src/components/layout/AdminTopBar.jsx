import { LayoutDashboard, Package, Plus, LogOut, ShieldCheck } from 'lucide-react'
import useAdminAuth, { getAdminBaseUrl } from '@/store/useAdminAuth'

export default function AdminTopBar() {
  const isAdmin = useAdminAuth((s) => s.isAdmin)
  const adminUser = useAdminAuth((s) => s.adminUser)

  if (!isAdmin) return null

  const adminBase = getAdminBaseUrl()

  return (
    <div
      id="wp-style-admin-bar"
      className="fixed top-0 left-0 right-0 z-[60] h-8 px-3 sm:px-6 flex items-center justify-between text-xs select-none"
      style={{
        backgroundColor: '#1d2327',
        borderBottom: '1px solid rgba(201, 169, 110, 0.25)',
        color: '#f0f0f1',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Left: Admin Navigation */}
      <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar">
        <a
          href={`${adminBase}/index.php`}
          className="flex items-center gap-1.5 font-medium hover:text-[#c9a96e] transition-colors whitespace-nowrap"
        >
          <LayoutDashboard size={13} className="text-[#c9a96e]" />
          <span>Admin Dashboard</span>
        </a>

        <a
          href={`${adminBase}/index.php?controller=product&action=index`}
          className="flex items-center gap-1.5 text-zinc-300 hover:text-[#c9a96e] transition-colors whitespace-nowrap"
        >
          <Package size={13} />
          <span className="hidden sm:inline">Products</span>
        </a>

        <a
          href={`${adminBase}/index.php?controller=product&action=add`}
          className="flex items-center gap-1 text-zinc-300 hover:text-[#c9a96e] transition-colors whitespace-nowrap"
        >
          <Plus size={13} />
          <span className="hidden sm:inline">New Product</span>
        </a>
      </div>

      {/* Right: Logged-in Admin Info + Logout */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <span className="hidden md:inline-flex items-center gap-1.5 text-zinc-300">
          <ShieldCheck size={13} className="text-emerald-400" />
          <span>
            Howdy, <strong className="text-white font-medium">{adminUser?.username || 'admin'}</strong>
          </span>
        </span>
        <a
          href={`${adminBase}/index.php?controller=auth&action=logout`}
          className="flex items-center gap-1 text-zinc-300 hover:text-red-400 transition-colors whitespace-nowrap"
          title="Log out of Admin"
        >
          <LogOut size={12} />
          <span>Logout</span>
        </a>
      </div>
    </div>
  )
}
