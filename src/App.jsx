import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import {
  AdminLayout,
  CustomerLayout,
  DeliveryLayout,
  RestaurantLayout,
} from './layouts/Layouts'
import  LoginPage  from './pages/auth/LoginPage'
import  RegisterPage from './pages/auth/RegisterPage'
import ForceChangePasswordPage from './pages/auth/ForceChangePasswordPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import MerchantLayout from './layouts/MerchantLayout'
import OrdersPage from './pages/merchant/dashboard/OrdersPage'
 import MenuPage from './pages/merchant/dashboard/MenuPage'
 import SubscriptionPage from './pages/merchant/dashboard/SubscriptionPage'
 import ReviewsPage from './pages/merchant/dashboard/ReviewsPage'
 import PaymentSettingsPage from './pages/merchant/dashboard/PaymentSettingsPage'
import {
  AccountPage,
  MallShopPage,
  MallsPage,
  NotificationsPage,
  RestaurantMenuPage,
  RestaurantsPage,
  StoreShopPage,
  StoresPage,
  SupportPage,
} from './pages/customer/CustomerPages'
import { CartPage } from './pages/customer/CartPage'
import {
  RestaurantMenuManagePage,
  RestaurantOrdersPage,
  RestaurantReviewsPage,
  RestaurantSubscriptionPage,
} from './pages/restaurant/RestaurantPages'
import {
  DeliveryOrdersPage,
  DeliveryPerformancePage,
  DeliverySubscriptionPage,
  DeliveryTrackingPage,
  DriversPage,
} from './pages/delivery/DeliveryPages'
import {
  AdminAccountsPage,
  AdminDashboardPage,
  AdminMessagesPage,
  AdminSubscriptionsPage,
  AdminSystemPage,
  AdminWalletsPage,
} from './pages/admin/AdminPages'

function Protected({ role, roles }) {
  const { user, loading } = useAuth()
  const allowed = roles || (role ? [role] : null)

  if (loading) {
    return (
      <div className="gate">
        <div className="card gate-card">جارٍ التحميل...</div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />
  if (allowed && !allowed.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

function Landing() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  if (user.role === 'restaurant' || user.role === 'mall' || user.role === 'store') {
    return <Navigate to="/restaurant" replace />
  }
  if (user.role === 'delivery') return <Navigate to="/delivery" replace />
  return <Navigate to="/app" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/change-password" element={<ForceChangePasswordPage />} />

      <Route element={<Protected role="customer" />}>
        <Route path="/app" element={<CustomerLayout />}>
          <Route index element={<RestaurantsPage />} />
          <Route path="restaurants" element={<RestaurantsPage />} />
          <Route path="restaurant/:id" element={<RestaurantMenuPage />} />
          <Route path="malls" element={<MallsPage />} />
          <Route path="mall/:id" element={<MallShopPage />} />
          <Route path="stores" element={<StoresPage />} />
          <Route path="store/:id" element={<StoreShopPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="support" element={<SupportPage />} />
        </Route>
      </Route>

      <Route element={<Protected roles={['restaurant', 'mall', 'store']} />}>
        <Route path="/merchant" element={<MerchantLayout />}>
          <Route index element={<OrdersPage />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="payments" element={<PaymentSettingsPage />} />
          <Route path="subscription" element={<SubscriptionPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
        </Route>
        <Route path="/restaurant" element={<RestaurantLayout />}>
          <Route index element={<RestaurantOrdersPage />} />
          <Route path="menu" element={<RestaurantMenuManagePage />} />
          <Route path="payments" element={<PaymentSettingsPage />} />
          <Route path="subscription" element={<RestaurantSubscriptionPage />} />
          <Route path="reviews" element={<RestaurantReviewsPage />} />
        </Route>
      </Route>

      <Route element={<Protected role="delivery" />}>
        <Route path="/delivery" element={<DeliveryLayout />}>
          <Route index element={<DeliveryOrdersPage />} />
          <Route path="drivers" element={<DriversPage />} />
          <Route path="tracking" element={<DeliveryTrackingPage />} />
          <Route path="subscription" element={<DeliverySubscriptionPage />} />
          <Route path="performance" element={<DeliveryPerformancePage />} />
        </Route>
      </Route>

      <Route element={<Protected role="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="accounts" element={<AdminAccountsPage />} />
          <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
          <Route path="messages" element={<AdminMessagesPage />} />
          <Route path="wallets" element={<AdminWalletsPage />} />
          <Route path="system" element={<AdminSystemPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
