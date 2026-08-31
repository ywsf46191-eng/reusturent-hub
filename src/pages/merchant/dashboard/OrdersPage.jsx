import { useEffect, useMemo, useState } from "react";
import { FiBell, FiPackage, FiCreditCard, FiX, FiExternalLink, FiDollarSign } from "react-icons/fi";
import { FaTrophy } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { printInvoice } from "../../../utils/invoice";
import { useOwnedRestaurantId } from "../../../hooks/useOwnedRestaurantId";
import {
  confirmOrderReceived,
  formatOrderForMerchant,
  ORDER_STATUS,
  subscribeRestaurantOrders,
  updateOrderStatus,
} from "../../../services/orders";

const statusStyles = {
  مكتملة: "bg-green-50 text-[var(--success)] border border-[var(--success)]",
  نقدًا: "bg-blue-50 text-[var(--blue)] border border-[var(--blue)]",
  "قيد التحضير": "bg-[var(--orange-soft)] text-[var(--orange)] border border-[var(--orange)]",
  جديدة: "bg-[var(--orange-soft)] text-[var(--orange)] border border-[var(--orange)]",
  "جاهز للتوصيل": "bg-blue-50 text-[var(--blue)] border border-[var(--blue)]",
};

function SubscriptionBanner() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--yellow-bg)] rounded-xl border border-[var(--orange-primary)] px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-[var(--text)]">
        <div className="flex flex-col">
          <span className="font-bold mb-2 text-[var(--brown-primary)]">
            الاشتراك ينتهي في 20 يناير — باقي 7 أيام
          </span>
          <p className="text-[var(--orange-secondary)]">تبقى 9 أيام - جدد اشتراكك الآن</p>
        </div>
        <FiCreditCard size={20} className="mr-1 text-[var(--orange-secondary)]" />
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={() => setVisible(false)}
          className="text-[var(--yellow-primary)] hover:text-[var(--orange-primary)] transition"
          aria-label="إغلاق"
        >
          <FiX size={18} />
        </button>
        <button
          type="button"
          onClick={() => navigate("/merchant/subscription")}
          style={{
            backgroundColor: "#FDC700",
            color: "#FFFFFF",
            fontSize: "14px",
            fontWeight: 500,
            padding: "6px 16px",
            borderRadius: "12px",
            border: "none",
            cursor: "pointer",
          }}
        >
          تجديد
        </button>
      </div>
    </div>
  );
}

function BalanceCard({ businessName }) {
  return (
    <div
      className="rounded-[var(--radius)] p-6 text-white"
      style={{ background: "linear-gradient(135deg, var(--navy), var(--navy-2))" }}
    >
      <div className="flex items-center gap-2 text-sm text-white/70 mb-2">
        <span>الرصيد الحالي</span>
      </div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-5xl font-bold mb-4">₪ 0</h1>
        <FiDollarSign color="#FDC700" size={60} />
      </div>
      <p className="text-sm text-white/70 mb-2">{businessName || "مطعمك"}</p>
      <div className="w-full p-4">
        <button className="w-full bg-white/20 hover:bg-white/10 transition text-sm font-medium px-4 py-2 rounded-[var(--radius)]">
          تفعيل الرصيد / طلب شحن
        </button>
      </div>
    </div>
  );
}

function StatCard({ icon, value, label }) {
  return (
    <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] p-5 flex items-center gap-4 shadow-[var(--shadow)]">
      <div className="w-11 h-11 shrink-0 rounded-full bg-[var(--orange-soft)] text-[var(--orange)] flex items-center justify-center">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-[var(--text)]">{value}</p>
        <p className="text-xs text-[var(--muted)]">{label}</p>
      </div>
    </div>
  );
}

function OrderCard({ order, onConfirm, onReject, onReady, busyId }) {
  const busy = busyId === order.id;

  return (
    <div className="bg-white p-4">
      <div className="flex items-center justify-between mb-3 gap-2">
        <p className="font-semibold text-[var(--text)] mb-0">{order.customer}</p>
        <span
          className={`px-3 py-2 rounded-full text-xs font-medium shrink-0 ${
            statusStyles[order.status] || "bg-gray-50"
          }`}
        >
          {order.status}
        </span>
      </div>
      <p className="text-xs text-[var(--muted)] mb-3">
        طلب #{order.orderNumber} · {order.phone}
      </p>
      {order.address && (
        <p className="text-xs text-[var(--muted)] mb-3">العنوان: {order.address}</p>
      )}
      <ul className="text-sm text-[var(--muted)] space-y-1 mb-3">
        {order.items.map((item, i) => (
          <li key={i}>• {item}</li>
        ))}
      </ul>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 mb-3 space-y-2">
        <p className="text-xs font-semibold text-[var(--text)]">
          الدفع: {order.paymentMethodLabel}
          {order.paymentConfirmed ? " · تم التأكيد" : ""}
        </p>
        {order.receiptUrl ? (
          <a
            href={order.receiptUrl}
            target="_blank"
            rel="noreferrer"
            className="block"
          >
            <img
              src={order.receiptUrl}
              alt="وصل التحويل"
              className="w-full max-h-40 object-contain rounded-lg bg-white border border-[var(--border)]"
            />
            <span className="inline-flex items-center gap-1 text-xs text-[var(--orange)] mt-1">
              فتح الوصل <FiExternalLink size={12} />
            </span>
          </a>
        ) : (
          <p className="text-xs text-[var(--muted)]">لا توجد صورة وصل مرفوعة</p>
        )}
        {order.paymentNote && (
          <p className="text-sm text-[var(--text)]">
            <span className="text-[var(--muted)]">ملاحظة الدفع: </span>
            {order.paymentNote}
          </p>
        )}
        {order.notes && (
          <p className="text-sm text-[var(--text)]">
            <span className="text-[var(--muted)]">ملاحظات الطلب: </span>
            {order.notes}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-lg font-bold text-[var(--orange)] mb-0">{order.total} شيكل</p>
        <button
          type="button"
          onClick={() => {
            try {
              printInvoice(order, { restaurantName: order.restaurantName || "المطعم" })
            } catch (err) {
              window.alert(err.message || "تعذر طباعة الفاتورة")
            }
          }}
          className="bg-white border border-[var(--border)] text-sm font-medium px-4 py-1.5 rounded-[var(--radius)]"
        >
          طباعة فاتورة
        </button>
        {order.rawStatus === ORDER_STATUS.preparing ? (
          <button
            onClick={() => onReady(order.id)}
            disabled={busy}
            className="bg-[var(--bg-light-status)] transition text-[#7C2D12] border border-[var(--status)] text-sm font-medium px-5 py-1.5 rounded-full cursor-pointer disabled:opacity-60"
          >
            جاهز للتوصيل
          </button>
        ) : order.rawStatus === ORDER_STATUS.new ? (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onConfirm(order.id)}
              disabled={busy}
              className="bg-[var(--success)] hover:opacity-90 transition text-white text-sm font-medium px-4 py-1.5 rounded-[var(--radius)] disabled:opacity-60"
            >
              تأكيد استلام الطلب
            </button>
            <button
              onClick={() => onReject(order.id)}
              disabled={busy}
              className="bg-red-50 hover:bg-red-100 transition text-[var(--danger)] text-sm font-medium px-4 py-1.5 rounded-[var(--radius)] border border-red-200 disabled:opacity-60"
            >
              رفض
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const { user, isFirebaseConfigured } = useAuth();
  const [activeTab, setActiveTab] = useState("جديدة");
  const [orders, setOrders] = useState([]);
  const [busyId, setBusyId] = useState("");
  const restaurantId = useOwnedRestaurantId(user);

  useEffect(() => {
    if (!isFirebaseConfigured || !restaurantId) return undefined;
    return subscribeRestaurantOrders(restaurantId, setOrders);
  }, [isFirebaseConfigured, restaurantId]);

  const merchantOrders = useMemo(() => orders.map(formatOrderForMerchant), [orders]);

  const preparing = merchantOrders.filter((o) => o.rawStatus === ORDER_STATUS.preparing);
  const newOrders = merchantOrders.filter((o) => o.rawStatus === ORDER_STATUS.new);

  const tabs = [
    { key: "جديدة", data: newOrders },
    { key: "قيد التحضير", data: preparing },
  ];

  const activeData = tabs.find((t) => t.key === activeTab)?.data ?? [];

  const runAction = async (orderId, action) => {
    if (!isFirebaseConfigured) return;
    setBusyId(orderId);
    try {
      await action();
    } finally {
      setBusyId("");
    }
  };

  const handleConfirm = (orderId) =>
    runAction(orderId, () => confirmOrderReceived(orderId));

  const handleReject = (orderId) =>
    runAction(orderId, () => updateOrderStatus(orderId, ORDER_STATUS.rejected));

  const handleReady = (orderId) =>
    runAction(orderId, () => updateOrderStatus(orderId, ORDER_STATUS.ready));

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <SubscriptionBanner />
      <BalanceCard businessName={user?.businessName} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<FiBell size={18} />} value={String(newOrders.length)} label="طلبات جديدة" />
        <StatCard icon={<FaTrophy size={18} />} value={String(preparing.length)} label="قيد التحضير" />
        <StatCard icon={<FiPackage size={20} />} value={String(merchantOrders.length)} label="إجمالي الطلبات" />
      </div>
      <div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">إدارة الطلبات</h2>
            <p className="text-sm text-[var(--muted)]">راجع وصل التحويل أو الملاحظة ثم أكّد الاستلام</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--success)]">
            {isFirebaseConfigured ? "مباشر" : "وضع تجريبي"}
            <span className="w-2 h-2 rounded-full bg-[var(--success)]" />
          </div>
        </div>
        <div className="flex gap-2 border-b border-[var(--border)] mt-4 mb-4 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-[var(--orange)] text-[var(--orange)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.key} ({tab.data.length})
            </button>
          ))}
        </div>
        {activeData.length === 0 ? (
          <p className="text-sm text-[var(--muted)] text-center py-10">لا توجد طلبات في هذا القسم حالياً.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeData.map((order) => (
              <div
                key={order.id}
                style={{
                  borderColor:
                    activeTab === "قيد التحضير" ? "var(--yellow-primary)" : "var(--orange-primary)",
                  borderWidth: activeTab === "قيد التحضير" ? "2px" : "1px",
                  boxShadow:
                    activeTab === "قيد التحضير"
                      ? " -4px 0px 3px var(--yellow-primary)"
                      : " -4px 0px 3px var(--orange-primary)",
                  backgroundColor: activeTab === "قيد التحضير" ? "#FFFBF5" : "#FFFFFF",
                  borderRadius: "var(--radius)",
                  padding: "4px",
                }}
              >
                <OrderCard
                  order={order}
                  onConfirm={handleConfirm}
                  onReject={handleReject}
                  onReady={handleReady}
                  busyId={busyId}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
