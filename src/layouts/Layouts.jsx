import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { FiBell, FiMenu, FiX } from 'react-icons/fi'
import { labelForRole, themeClassForRole, useAuth } from '../context/AuthContext'
import { IconBox, Logo } from '../components/ui'
import { FloatingCartButton } from '../components/FloatingCartButton'
import { AnimatedBackground } from '../components/AnimatedBackground'
import { Modal } from '../components/Modal'
import { NavIcons } from '../components/icons'
import { CartPage } from '../pages/customer/CartPage'
import { prefetchRestaurants } from '../services/restaurants'

function useSidebar() {
  const [open, setOpen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = (event) => setOpen(event.matches)
    sync(mq)
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const closeIfMobile = () => {
    if (window.matchMedia('(max-width: 1023px)').matches) setOpen(false)
  }

  return {
    open,
    toggle: () => setOpen((value) => !value),
    close: () => setOpen(false),
    closeIfMobile,
    shellClass: open ? ' sidebar-open' : ' sidebar-closed',
  }
}

function NavItem({ to, end, icon: Icon, label, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
      onClick={onNavigate}
    >
      <IconBox icon={Icon} className="nav-icon-box" />
      <span className="nav-label">{label}</span>
    </NavLink>
  )
}

function SidebarPanel({ links, user, roleLabel, onLogout, onNavigate }) {
  const displayName = user?.businessName || user?.name || 'مستخدم'
  const logo = user?.logoUrl || ''

  return (
    <>
      <div className="sidebar-top">
        <Logo />
      </div>
      <nav className="sidebar-nav" aria-label="التنقل الرئيسي">
        {links.map((l) => (
          <NavItem key={l.to} {...l} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button
          type="button"
          className="nav-item nav-item-logout"
          onClick={onLogout}
        >
          <IconBox icon={NavIcons.logout} className="nav-icon-box nav-icon-box-logout" />
          <span className="nav-label">تسجيل الخروج</span>
        </button>
        <div className="sidebar-footer">
          {logo ? (
            <img src={logo} alt="" className="avatar avatar-logo" />
          ) : (
            <div className="avatar">{displayName[0]}</div>
          )}
          <div className="sidebar-footer-text">
            <strong>{displayName}</strong>
            <div className="muted">{roleLabel}</div>
          </div>
        </div>
      </div>
    </>
  )
}

export function CustomerLayout() {
  const { user, logout, isFirebaseConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const sidebar = useSidebar()
  const [cartOpen, setCartOpen] = useState(false)
  const [cartSent, setCartSent] = useState(false)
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
    { to: '/app/account', label: 'حسابي', icon: NavIcons.account },
    { to: '/app/notifications', label: 'الإشعارات', icon: NavIcons.notifications },
    { to: '/app/support', label: 'الدعم', icon: NavIcons.support },
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  useEffect(() => {
    if (isFirebaseConfigured) prefetchRestaurants().catch(() => {})
  }, [isFirebaseConfigured])

  useEffect(() => {
    if (location.pathname.startsWith('/app/cart')) {
      navigate('/app', { replace: true })
    }
    setCartOpen(false)
    setCartSent(false)
  }, [location.pathname, navigate])

  return (
    <div
      className={`app-shell${sidebar.shellClass}${isMalls ? ' theme-malls' : ''}${isStores ? ' theme-stores' : ''}`}
    >
      <main className="main main-with-ambient">
        <AnimatedBackground />
        <div className="main-content">
          <div className="topbar">
            <div className="icon-row">
              <button
                type="button"
                className="icon-btn icon-btn-framed sidebar-toggle"
                onClick={sidebar.toggle}
                aria-label={sidebar.open ? 'إخفاء القائمة' : 'إظهار القائمة'}
                aria-expanded={sidebar.open}
              >
                {sidebar.open ? <FiX aria-hidden /> : <FiMenu aria-hidden />}
              </button>
              <button
                type="button"
                className="icon-btn icon-btn-framed"
                onClick={() => navigate('/app/notifications')}
                title="الإشعارات"
                aria-label="الإشعارات"
              >
                <FiBell aria-hidden />
              </button>
            </div>
            <Logo compact />
          </div>
          <Outlet />
        </div>
      </main>
      <FloatingCartButton
        onOpen={() => {
          setCartSent(false)
          setCartOpen(true)
        }}
      />
      <Modal
        open={cartOpen}
        onClose={() => {
          setCartOpen(false)
          setCartSent(false)
        }}
        title={cartSent ? 'تم الإرسال' : '\u0627\u0644\u0633\u0644\u0629'}
        className="cart-modal"
      >
        <CartPage
          inModal
          onClose={() => {
            setCartOpen(false)
            setCartSent(false)
          }}
          onOrderSent={() => setCartSent(true)}
        />
      </Modal>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="إغلاق القائمة"
        onClick={sidebar.close}
        tabIndex={sidebar.open ? 0 : -1}
      />
      <aside className="sidebar">
        <SidebarPanel
          links={links}
          user={user}
          roleLabel="عميل"
          onLogout={handleLogout}
          onNavigate={sidebar.closeIfMobile}
        />
      </aside>
    </div>
  )
}

function PortalLayout({ links, roleLabel, className }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const sidebar = useSidebar()
  const resolvedLabel = roleLabel || labelForRole(user?.role)
  const themeClass = themeClassForRole(user?.role)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className={`app-shell ${className}${themeClass}${sidebar.shellClass}`}>
      <main className="main">
        <div className="topbar">
          <div className="icon-row">
            <button
              type="button"
              className="icon-btn icon-btn-framed sidebar-toggle"
              onClick={sidebar.toggle}
              aria-label={sidebar.open ? 'إخفاء القائمة' : 'إظهار القائمة'}
              aria-expanded={sidebar.open}
            >
              {sidebar.open ? <FiX aria-hidden /> : <FiMenu aria-hidden />}
            </button>
            <button type="button" className="icon-btn icon-btn-framed" title="الإشعارات" aria-label="الإشعارات">
              <FiBell aria-hidden />
            </button>
          </div>
          <Logo compact />
        </div>
        <Outlet />
      </main>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="إغلاق القائمة"
        onClick={sidebar.close}
        tabIndex={sidebar.open ? 0 : -1}
      />
      <aside className="sidebar">
        <SidebarPanel
          links={links}
          user={user}
          roleLabel={resolvedLabel}
          onLogout={handleLogout}
          onNavigate={sidebar.closeIfMobile}
        />
      </aside>
    </div>
  )
}

export function RestaurantLayout() {
  return (
    <PortalLayout
      className="restaurant"
      links={[
        { to: '/restaurant', label: 'الطلبات', icon: NavIcons.cart, end: true },
        { to: '/restaurant/menu', label: 'القائمة', icon: NavIcons.restaurants },
        { to: '/restaurant/payments', label: 'بيانات الدفع', icon: NavIcons.support },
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
