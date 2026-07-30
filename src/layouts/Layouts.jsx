import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { FiBell } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { IconBox, Logo } from '../components/ui'
import { FloatingCartButton } from '../components/FloatingCartButton'
import { NavIcons } from '../components/icons'

function NavItem({ to, end, icon: Icon, label }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
    >
      <IconBox icon={Icon} className="nav-icon-box" />
      <span className="nav-label">{label}</span>
    </NavLink>
  )
}

export function CustomerLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isMalls =
    location.pathname.startsWith('/app/malls') ||
    location.pathname.startsWith('/app/mall/')
  const isStores =
    location.pathname.startsWith('/app/stores') ||
    location.pathname.startsWith('/app/store/')

  const links = [
    { to: '/app', label: 'المطاعم', icon: NavIcons.restaurants, end: true },
    { to: '/app/malls', label: 'المولات', icon: NavIcons.malls, end: false },
    { to: '/app/stores', label: 'المتاجر', icon: NavIcons.stores, end: false },
    { to: '/app/cart', label: 'السلة', icon: NavIcons.cart },
    { to: '/app/track', label: 'تتبع الطلب', icon: NavIcons.track },
    { to: '/app/account', label: 'حسابي', icon: NavIcons.account },
    { to: '/app/notifications', label: 'الإشعارات', icon: NavIcons.notifications },
    { to: '/app/support', label: 'الدعم', icon: NavIcons.support },
  ]

  return (
    <div className={`app-shell${isMalls ? ' theme-malls' : ''}${isStores ? ' theme-stores' : ''}`}>
      <main className="main">
        <div className="topbar">
          <div className="icon-row">
            <button
              type="button"
              className="icon-btn icon-btn-framed"
              onClick={() => navigate('/app/notifications')}
              title="الإشعارات"
              aria-label="الإشعارات"
            >
              <FiBell size={18} aria-hidden />
            </button>
          </div>
          <Logo />
        </div>
        <Outlet />
        <FloatingCartButton />
      </main>
      <aside className="sidebar">
        <Logo />
        {links.map((l) => (
          <NavItem key={l.to} {...l} />
        ))}
        <button
          type="button"
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          <IconBox icon={NavIcons.logout} className="nav-icon-box" />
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
          <button type="button" className="icon-btn icon-btn-framed" title="الإشعارات" aria-label="الإشعارات">
            <FiBell size={18} aria-hidden />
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
          type="button"
          className="nav-item"
          onClick={async () => {
            await logout()
            navigate('/login')
          }}
        >
          <IconBox icon={NavIcons.logout} className="nav-icon-box" />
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
        { to: '/restaurant', label: 'الطلبات', icon: NavIcons.cart, end: true },
        { to: '/restaurant/menu', label: 'القائمة', icon: NavIcons.restaurants },
        { to: '/restaurant/subscription', label: 'الاشتراك', icon: NavIcons.account },
        { to: '/restaurant/reviews', label: 'التقييمات', icon: NavIcons.notifications },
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
        { to: '/delivery', label: 'الطلبات', icon: NavIcons.cart, end: true },
        { to: '/delivery/drivers', label: 'السائقون', icon: NavIcons.track },
        { to: '/delivery/tracking', label: 'التتبع المباشر', icon: NavIcons.track },
        { to: '/delivery/subscription', label: 'الاشتراك', icon: NavIcons.account },
        { to: '/delivery/performance', label: 'الأداء', icon: NavIcons.support },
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
        { to: '/admin', label: 'لوحة التحكم', icon: NavIcons.support, end: true },
        { to: '/admin/accounts', label: 'الحسابات', icon: NavIcons.account },
        { to: '/admin/subscriptions', label: 'الاشتراكات', icon: NavIcons.cart },
        { to: '/admin/messages', label: 'الرسائل', icon: NavIcons.notifications },
        { to: '/admin/wallets', label: 'المحافظ', icon: NavIcons.stores },
        { to: '/admin/system', label: 'النظام', icon: NavIcons.track },
      ]}
    />
  )
}
