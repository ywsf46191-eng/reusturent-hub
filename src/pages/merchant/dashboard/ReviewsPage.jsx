import { FiPackage, FiClock } from "react-icons/fi";
import { FaStar, FaShieldAlt } from "react-icons/fa";

function RatingBar({ stars, percent }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span>
        <FaStar size={10} className="text-[var(--yellow-primary)]" />
      </span>
      <span className="w-2 text-[var(--muted)]">{stars}</span>
      <div className="flex-1 h-1.5 rounded-full bg-[var(--bg)] overflow-hidden flex flex-row-reverse">
        <div
          className="h-full rounded-full bg-[var(--yellow-primary)]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-8 text-left text-[var(--muted)]">{percent}%</span>
    </div>
  );
}

function RatingSummary() {
  const distribution = [
    { stars: 5, percent: 65 },
    { stars: 4, percent: 22 },
    { stars: 3, percent: 8 },
    { stars: 2, percent: 3 },
    { stars: 1, percent: 2 },
  ];

  return (
    <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--shadow)] p-6 flex flex-col sm:flex-row items-center gap-8">
      <div className="shrink-0 text-center">
        <h1 className="font-bold text-[var(--text)]" style={{ fontSize: "66px" }}>
          4.8
        </h1>
        <div className="flex items-center justify-center gap-0.5 my-1 text-[var(--yellow-primary)]">
          {Array.from({ length: 5 }).map((_, i) => (
            <FaStar key={i} size={14} />
          ))}
        </div>
        <p className="text-xs text-[var(--muted)]">342 تقييم</p>
      </div>
      <div className="w-full sm:flex-1 space-y-2">
        {distribution.map((d) => (
          <RatingBar key={d.stars} {...d} />
        ))}
      </div>
    </div>
  );
}

function StatCard({ icon, iconBg, iconColor, value, label }) {
  return (
    <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] p-5 flex items-center gap-4 shadow-[var(--shadow)]">
      <div
        className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${iconBg} ${iconColor}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-md text-[var(--muted)]">{label}</p>
        <p className="text-2xl font-bold text-[var(--text)]">{value}</p>
      </div>
    </div>
  );
}

function ReviewCard({ review, index }) {
  return (
    <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--shadow)] p-4">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 rounded-full text-white flex items-center justify-center font-bold text-sm bg-[var(--yellow-primary)]">
            {review.name[0]}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text)]">{review.name}</p>
            <div className="flex items-center gap-0.5 text-[var(--yellow-primary)]">
              {Array.from({ length: 5 }).map((_, i) => (
                <FaStar
                  key={i}
                  size={11}
                  className={i < review.rating ? "" : "opacity-25"}
                />
              ))}
            </div>
          </div>
        </div>
        <span className="text-xs text-[var(--muted)] shrink-0">{review.date}</span>
      </div>
      <p className="text-sm text-[var(--text)] leading-relaxed">{review.comment}</p>
    </div>
  );
}

export default function ReviewsPage() {
  const reviews = [
    {
      name: "أحمد السعيد",
      rating: 5,
      date: "5 يوليو 2026",
      comment: "طعام رائع ملاذ لا ينسى. التوصيل كان سريعًا والطلب وصل ساخنًا.",
    },
    {
      name: "نورة الزهراني",
      rating: 5,
      date: "3 يوليو 2026",
      comment: "جيد جدًا لكن التوصيل تأخر قليلاً. الطعام ممتاز بالتأكيد.",
    },
    {
      name: "فيصل الحربي",
      rating: 4,
      date: "1 يوليو 2026",
      comment: "أفضل مطعم مشاوي في الرياض. الكباب المشكل رهيب!",
    },
    {
      name: "سارة المخطابي",
      rating: 5,
      date: "28 يونيو 2026",
      comment: "الطعام جدًا لكن الكمية كانت أقل من المتوقع.",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <h1 className="text-xl font-bold text-[var(--text)]">التقييمات والمراجعات</h1>

      <RatingSummary />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<FaShieldAlt size={16} />}
          iconBg="bg-green-50"
          iconColor="text-[var(--success)]"
          value="96%"
          label="نسبة الرضا"
        />
        <StatCard
          icon={<FiClock size={18} />}
          iconBg="bg-blue-50"
          iconColor="text-[var(--blue)]"
          value="32 د"
          label="متوسط الوصول"
        />
        <StatCard
          icon={<FiPackage size={18} />}
          iconBg="bg-[var(--orange-soft)]"
          iconColor="text-[var(--orange)]"
          value="284"
          label="الطلبات هذا الشهر"
        />
      </div>

      <div className="space-y-3">
        {reviews.map((review, i) => (
          <ReviewCard key={i} review={review} index={i} />
        ))}
      </div>
    </div>
  );
}