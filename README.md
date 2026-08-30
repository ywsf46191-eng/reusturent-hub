# RestaurantHub

منصة طلبات أونلاين (واجهات عربية RTL) مبنية من تصاميم Figma، جاهزة للربط مع Firebase.

- الموقع: https://restaurant-hub.web.app
- المستودع: https://github.com/ywsf46191-eng/reusturent-hub

## المجلد

- `src/` كود التطبيق
- `design-assets/` أصول وملفات التصميم المرجعية
- `.env.example` قالب إعدادات Firebase

## التشغيل

```bash
npm install
npm run dev
```

## بوابات النظام (مربوطة)

| الدور | المسار بعد الدخول |
|------|-------------------|
| عميل | `/app` |
| مطعم | `/restaurant` |
| دليفري | `/delivery` |
| مدير المنصة | `/admin` |

التسجيل العام ينشئ **حساب عميل فقط**. حسابات المطاعم والدليفري ينشئها المدير من لوحة التحكم.

حسابات تجريبية:
- عميل: `ahmed@example.com` / `123456`
- مدير: `superadmin@gmail.com` / `Super12345_@`

### عميل
- بعد الدخول: اختيار **مطاعم** أو **مولات**
- صفحة المطاعم مع خانة بحث + قائمة المطعم
- صفحة المولات (نفس الأسلوب بألوان تركواز) + متجر المول
- السلة / تتبع الطلب / حسابي / الإشعارات / الدعم
- القائمة الجانبية مثبتة على **اليمين** مع أيقونات

### مطعم
- الطلبات / القائمة / الاشتراك / التقييمات

### دليفري
- إدارة الطلبات / السائقون (إضافة وحذف) / التتبع / الاشتراك / الأداء

### مدير
- لوحة التحكم / الحسابات / الاشتراكات / الرسائل / المحافظ / النظام

## ربط Firebase

1. أنشئ مشروع Firebase
2. فعّل Authentication (Email/Password) و Firestore و Storage
3. انسخ القيم من Firebase Console إلى ملف `.env`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

عند وجود مفاتيح صحيحة، يستخدم التطبيق Firebase Auth + حفظ الملف الشخصي في مجموعة `users`.
بدون المفاتيح يعمل بوضع تجريبي محلي.

## مجموعات Firestore المقترحة

- `users`
- `restaurants`
- `menuItems`
- `orders`
- `drivers`
- `notifications`
- `subscriptions`
- `wallets`
