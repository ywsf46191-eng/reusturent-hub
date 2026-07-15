import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/ui'

function NavItem({ to, end, icon, label }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
    >
      <span className="nav-icon">{icon}</span>
      <span className="nav-label">{label}</span>
    </NavLink>
  )
}

export function CustomerLayout() {
  const { user, logout, cart } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isMalls = location.pathname.startsWith('/app/malls') || location.pathname.startsWith('/app/mall/')

  const links = [
    { to: '/app', label: 'الرئيسية', icon: '🏠', end: true },
    { to: '/app/restaurants', label: 'المطاعم', icon: '🍽️', end: false },
    { to: '/app/malls', label: 'المولات', icon: '🏬', end: false },
    { to: '/app/cart', label: 'السلة', icon: '🛒' },
    { to: '/app/track', label: 'تتبع الطلب', icon: '✈️' },
    { to: '/app/account', label: 'حسابي', icon: '👤' },
    { to: '/app/notifications', label: 'الإشعارات', icon: '🔔' },
    { to: '/app/support', label: 'الدعم', icon: '❓' },
  ]

  return (
    <div className={`app-shell${isMalls ? ' theme-malls' : ''}`}>
      <main className="main">
        <div className="topbar">
          <div className="icon-row">
            <button className="icon-btn" onClick={() => navigate('/app/cart')} title="السلة">
              🛒 {cart.length > 0 && <small>{cart.length}</small>}
            </button>
            <button
              className="icon-btn"
              onClick={() => navigate('/app/notifications')}
              title="الإشعارات"
            >
              🔔
            </button>
          </div>
          <Logo />
        </div>
        <Outlet />
      </main>
      <aside className="sidebar">
        <Logo />
        {links.map((l) => (
          <NavItem key={l.to} {...l} />
        ))}
        <button
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          <span className="nav-icon">🚪</span>
          <span className="nav-label">تسجيل الخروج</span>
        </button>
        <div className="sidebar-footer">
          <div className="avatar">{(user?.name || 'أ')[0]}</div>
          <div>
            <strong>{user?.name || 'مستخدم'}</strong>
            <div className="muted">عميل</div>
          </div>
        </div>
      </aside>
    </div>
  )
}

function PortalLayout({ links, roleLabel, className }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className={`app-shell ${className}`}>
      <main className="main">
        <div className="topbar">
          <button className="icon-btn" title="الإشعارات">
            🔔
          </button>
          <Logo />
        </div>
        <Outlet />
      </main>
      <aside className="sidebar">
        <Logo />
        {links.map((l) => (
          <NavItem key={l.to} {...l} />
        ))}
        <button
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          <span className="nav-icon">🚪</span>
          <span className="nav-label">تسجيل الخروج</span>
        </button>
        <div className="sidebar-footer">
          <div className="avatar">{(user?.name || 'أ')[0]}</div>
          <div>
            <strong>{user?.name || 'أحمد السعيد'}</strong>
            <div className="muted">{roleLabel}</div>
          </div>
        </div>
      </aside>
    </div>
  )
}

export function RestaurantLayout() {
  return (
    <PortalLayout
      className="restaurant"
      roleLabel="مطعم"
      links={[
        { to: '/restaurant', label: 'الطلبات', icon: '📦', end: true },
        { to: '/restaurant/menu', label: 'القائمة', icon: '👨‍🍳' },
        { to: '/restaurant/subscription', label: 'الاشتراك', icon: '💳' },
        { to: '/restaurant/reviews', label: 'التقييمات', icon: '⭐' },
      ]}
    />
  )
}

export function DeliveryLayout() {
  return (
    <PortalLayout
      className="delivery"
      roleLabel="دليفري"
      links={[
        { to: '/delivery', label: 'الطلبات', icon: '📦', end: true },
        { to: '/delivery/drivers', label: 'السائقون', icon: '🏍️' },
        { to: '/delivery/tracking', label: 'التتبع المباشر', icon: '📍' },
        { to: '/delivery/subscription', label: 'الاشتراك', icon: '💳' },
        { to: '/delivery/performance', label: 'الأداء', icon: '📊' },
      ]}
    />
  )
}

export function AdminLayout() {
  return (
    <PortalLayout
      className="admin"
      roleLabel="المدير"
      links={[
        { to: '/admin', label: 'لوحة التحكم', icon: '📊', end: true },
        { to: '/admin/accounts', label: 'الحسابات', icon: '👥' },
        { to: '/admin/subscriptions', label: 'الاشتراكات', icon: '💳' },
        { to: '/admin/messages', label: 'الرسائل', icon: '💬' },
        { to: '/admin/wallets', label: 'المحافظ', icon: '👛' },
        { to: '/admin/system', label: 'النظام', icon: '⚙️' },
      ]}
    />
  )
}
