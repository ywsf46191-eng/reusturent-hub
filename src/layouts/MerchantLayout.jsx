import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { labelForRole, themeClassForRole, useAuth } from '../context/AuthContext'
import { FiBell, FiPackage, FiCreditCard, FiStar, FiDollarSign } from 'react-icons/fi'
import { GiChefToque } from 'react-icons/gi'


function MerchantLogo({ size = 'sm' }) {
  const isLg = size === 'lg'
  return (
    <div className="flex items-center gap-1.5">
      
      <span
        className={`hidden md:inline font-extrabold tracking-tight text-[var(--text)] ${
          isLg ? 'text-2xl' : 'text-[15px]'
        }`}
      >
        RESTAURANT
      </span>
      <span
        className={`text-white font-bold bg-[var(--orange)] ${
          isLg ? 'text-xs px-2 py-1 rounded-lg' : 'text-[11px] px-1.5 py-0.5 rounded-md'
        }`}
      >
        HUB
      </span>
    </div>
  )
}

const PLACE_OWNER_FALLBACK = {
  restaurant: 'صاحب المطعم',
  mall: 'صاحب المول',
  store: 'صاحب المتجر',
}

export default function MerchantLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const roleLabel = labelForRole(user?.role)
  const ownerFallback = PLACE_OWNER_FALLBACK[user?.role] || PLACE_OWNER_FALLBACK.restaurant
  const themeClass = themeClassForRole(user?.role)

  const links = [
    { to: '/merchant', label: 'الطلبات', icon: FiPackage, end: true },
    { to: '/merchant/menu', label: 'القائمة', icon: GiChefToque },
    { to: '/merchant/payments', label: 'بيانات الدفع', icon: FiDollarSign },
    { to: '/merchant/subscription', label: 'الاشتراك', icon: FiCreditCard },
    { to: '/merchant/reviews', label: 'التقييمات', icon: FiStar },
  ]

  return (
    <div className={`min-h-screen flex flex-col bg-[var(--bg)]${themeClass}`}>    
      <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border)] bg-white sticky top-0 z-10">
          <MerchantLogo />
        <button
          className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--bg)] transition hover:opacity-80"
          title="الإشعارات"
          type="button"
          onClick={() => navigate('/merchant/subscription')}
        >
          <FiBell size={18} className="text-[var(--muted)]" />
        </button>
      </div>

      <div className="flex flex-1">
        <aside className="w-16 md:w-64 shrink-0 border-e border-[var(--border)] bg-white flex flex-col transition-all duration-200">
          <div className="px-2 md:px-6 py-8 flex justify-center">
            <MerchantLogo size="lg" />
          </div>

          <nav className="flex-1 px-2 md:px-3 space-y-1  border-t border-[var(--border)]">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center justify-center md:justify-start gap-3 px-2 md:px-4 py-3 rounded-[var(--radius)] text-sm font-medium transition ${
                    isActive
                      ? 'bg-[var(--orange-soft)] text-[var(--orange)]'
                      : 'text-[var(--text)] hover:bg-[var(--bg)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={18} className={isActive ? 'text-[var(--orange)]' : 'text-[var(--muted)]'} />
                  <span className={['hidden md:inline',
                isActive ? 'text-[var(--orange)]' : 'text-[var(--muted)]'
                ].join(' ')}>{label}
  
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="px-2 md:px-4 py-4 border-t border-[var(--border)] flex items-center justify-center md:justify-start gap-3">
            <div className="w-9 h-9 shrink-0 rounded-full bg-[var(--orange)] text-white flex items-center justify-center font-bold text-sm">
              {(user?.name || 'أ')[0]}
            </div>
            <div className="hidden md:block leading-tight">
              <p className="text-sm font-semibold text-[var(--text)]">{user?.businessName || user?.name || ownerFallback}</p>
              <p className="text-xs text-[var(--muted)]">{roleLabel}</p>
            </div>
          </div>
        </aside>
            {/* content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}