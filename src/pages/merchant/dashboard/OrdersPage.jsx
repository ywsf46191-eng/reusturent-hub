import { useState } from "react";
import { FiBell, FiClock, FiX, FiPackage ,FiCreditCard } from "react-icons/fi";
import { FaTrophy, FaCoins } from "react-icons/fa";
import { TbMoneybag } from "react-icons/tb";
const statusStyles = {
  "مكتملة": "bg-green-50 text-[var(--success)] border border-[var(--success)]",
  "نقدًا": "bg-blue-50 text-[var(--blue)] border border-[var(--blue)]",
  "قيد التحضير": "bg-[var(--orange-soft)] text-[var(--orange)] border border-[var(--orange)]",
};

function SubscriptionBanner() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--yellow-bg)] rounded-xl border border-[var(--orange-primary)] px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-[var(--text)]">
        <div className="flex flex-col">
          <span className="font-bold mb-2 text-[var(--brown-primary)]">
            الاشتراك ينتهي في 20 يناير — باقي 7 أيام
          </span>
          <p className="text-[var(--orange-secondary)]">
            تبقى 9 أيام - جدد اشتراكك الأن
          </p>
        </div>
        
        <FiCreditCard size={20} className="mr-1 text-[var(--orange-secondary)] "/>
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
          style={{
            backgroundColor: "#FDC700",
            color: "#FFFFFF",
            fontSize: "14px",
            fontWeight: 500,
            padding: "6px 16px",
            borderRadius: "12px",
            border: "none",
            cursor: "pointer",
            transition: "all 0.2s ease",
            boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = "#D08700";
            e.target.style.boxShadow = "0 4px 6px rgba(0,0,0,0.1)";
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = "#FDC700";
            e.target.style.boxShadow = "0 1px 2px rgba(0,0,0,0.05)";
          }}
        >
          تجديد
        </button>
      </div>
    </div>
  );
}

function BalanceCard() {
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
        <TbMoneybag color="#FDC700" size={60} />
      </div>
      <p className="text-sm text-white/70 mb-2">مطعم الشرق - القدس ، البلدة القديمة</p>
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

function OrderCard({ order }) {
  return (
    <div className="bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-semibold text-[var(--text)] mb-1">{order.customer}</p>
        <span className={`px-3 py-2 rounded-full text-xs font-medium ${statusStyles[order.status]}`}>
          {order.status}
        </span>
      </div>
      <p className="text-xs text-[var(--muted)] mb-3">
        طلب #{order.orderNumber} · {order.phone}
      </p>
      <ul className="text-sm text-[var(--muted)] space-y-1 mb-3">
        {order.items.map((item, i) => (
          <li key={i}>• {item}</li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <p className="text-lg font-bold text-[var(--orange)] mb-0">
          {order.total} شيكل
        </p>
        {order.status === "قيد التحضير" ? (
          <button className="bg-[var(--bg-light-status)] transition text-[#7C2D12] border border-[var(--status)] text-sm font-medium px-5 py-1.5 rounded-full cursor-pointer">
            جاهز للتوصيل
          </button>
        ) : (
          <div className="flex gap-2">
            <button className="bg-[var(--success)] hover:opacity-90 transition text-white text-sm font-medium px-4 py-1.5 rounded-[var(--radius)]">
              قبول
            </button>
            <button className="bg-red-50 hover:bg-red-100 transition text-[var(--danger)] text-sm font-medium px-4 py-1.5 rounded-[var(--radius)] border border-red-200">
              رفض
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState("قيد التحضير");

  const preparing = [
    {
      status: "قيد التحضير",
      total: 128,
      customer: "فيصل خالد الحربي",
      orderNumber: "3038",
      phone: "0593468864",
      items: ["كولا كبير × 1", "بطاطا حارة × 1"],
    },
    {
      status: "قيد التحضير",
      total: 132,
      customer: "خالد الحريري",
      orderNumber: "3039",
      phone: "0593468865",
      items: ["شاورما دجاج × 2", "بيبسي وسط × 1"],
    },
  ];

  const newOrders = [
    {
      status: "مكتملة",
      total: 232,
      customer: "أحمد محمد السعيد",
      orderNumber: "3038",
      phone: "0593468864",
      items: ["دجاج مشوي كامل × 1", "أرز بخاري × 2", "بيبسي وسط × 2"],
    },
    {
      status: "نقدًا",
      total: 139,
      customer: "نورة عبدالله الزهراني",
      orderNumber: "3038",
      phone: "0593468864",
      items: ["برجر لحم × 2"],
    },
  ];

  const tabs = [
    { key: "قيد التحضير", data: preparing },
    { key: "جديدة", data: newOrders },
  ];

  const activeData = tabs.find((t) => t.key === activeTab)?.data ?? [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <SubscriptionBanner />
      <BalanceCard />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<FiBell size={18} />} value="1" label="طلبات جديدة" />
        <StatCard icon={<FaTrophy size={18} />} value="2" label="قيد التحضير" />
        <StatCard icon={<FiPackage size={20} />} value="3" label="أيام" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">إدارة الطلبات</h2>
            <p className="text-sm text-[var(--muted)]">الطلبات الواردة والنشطة</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--success)]">
            مباشر
            <span className="w-2 h-2 rounded-full bg-[var(--success)]" />
          </div>
        </div>
        <div className="flex gap-2 border-b border-[var(--border)] mt-4 mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                activeTab === tab.key
                  ? "border-[var(--orange)] text-[var(--orange)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.key} ({tab.data.length})
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeData.map((order, i) => (
            <div
              key={i}
              style={{
                borderColor: activeTab === "قيد التحضير" ? "var(--yellow-primary)" : "var(--orange-primary)",
                borderWidth: activeTab === "قيد التحضير" ? "2px" : "1px",
                boxShadow: activeTab === "قيد التحضير"
                  ? " -4px 0px 3px var(--yellow-primary)"
                  : " -4px 0px 3px var(--orange-primary)",
                backgroundColor: activeTab === "قيد التحضير" ? "#FFFBF5" : "#FFFFFF",
                borderRadius: "var(--radius)",
                padding: "4px",
              }}
            >
              <OrderCard order={order} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}