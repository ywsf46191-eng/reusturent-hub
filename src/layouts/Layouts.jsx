import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/ui'

export function CustomerLayout() {
  const { user, logout, cart } = useAuth()
  const navigate = useNavigate()

  const links = [
    { to: '/app', label: 'الرئيسية', end: true },
    { to: '/app/cart', label: 'السلة' },
    { to: '/app/track', label: 'تتبع الطلب' },
    { to: '/app/account', label: 'حسابي' },
    { to: '/app/notifications', label: 'الإشعارات' },
    { to: '/app/support', label: 'الدعم' },
  ]

  return (
    <div className="app-shell">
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
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            {l.label}
          </NavLink>
        ))}
        <button
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          تسجيل الخروج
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
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            {l.label}
          </NavLink>
        ))}
        <button
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          تسجيل الخروج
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
        { to: '/restaurant', label: 'الطلبات', end: true },
        { to: '/restaurant/menu', label: 'القائمة' },
        { to: '/restaurant/subscription', label: 'الاشتراك' },
        { to: '/restaurant/reviews', label: 'التقييمات' },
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
        { to: '/delivery', label: 'الطلبات', end: true },
        { to: '/delivery/drivers', label: 'السائقون' },
        { to: '/delivery/tracking', label: 'التتبع المباشر' },
        { to: '/delivery/subscription', label: 'الاشتراك' },
        { to: '/delivery/performance', label: 'الأداء' },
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
        { to: '/admin', label: 'لوحة التحكم', end: true },
        { to: '/admin/accounts', label: 'الحسابات' },
        { to: '/admin/subscriptions', label: 'الاشتراكات' },
        { to: '/admin/messages', label: 'الرسائل' },
        { to: '/admin/wallets', label: 'المحافظ' },
        { to: '/admin/system', label: 'النظام' },
      ]}
    />
  )
}
