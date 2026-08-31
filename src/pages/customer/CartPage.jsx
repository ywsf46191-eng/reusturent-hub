import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { RESTAURANTS } from '../../data/mock'
import { EmptyState } from '../../components/ui'
import {
  FiCheckCircle,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiSend,
  FiTag,
  FiTruck,
  FiUser,
  FiUpload,
  FiCreditCard,
} from '../../components/icons'
import {
  enabledPaymentMethods,
  emptyPaymentInfo,
  getPaymentMethodDetails,
  loadLocalPaymentInfo,
  normalizePaymentInfo,
} from '../../services/restaurants'
import { resolvePlace } from '../../services/places'
import { createOrder } from '../../services/orders'
import { uploadOrderReceipt } from '../../services/firestore'

const T = {
  emptyCart:
    'سلتك فارغة — تصفّح المطاعم أو المولات أو المتاجر وأضف أصنافاً',
  fillRequired: 'يرجى تعبئة الاسم ورقم الجوال وعنوان السكن',
  needPaymentProof:
    'ارفع شعار / صورة وصل التحويل، أو اكتب ملاحظة الدفع إن لم تستطع الرفع',
  needRestaurant: 'السلة بدون مطعم محدد — أعد إضافة الأصناف من صفحة المطعم',
  mixedCart: 'أصناف السلة من مطاعم مختلفة — أفرغ السلة وأعد الطلب من مطعم واحد',
  savedLocal:
    'تم حفظ بيانات الطلب — فعّل Firebase لإرسال الطلب فعلياً',
  success: 'تم إرسال الطلب بنجاح',
  successSub: 'استلم المطعم طلبك وسيبدأ التحضير قريباً. يمكنك متابعة الحالة من حسابك.',
  fail: 'تعذر إرسال الطلب',
  shekel: 'شيكل',
  restaurantDefault: 'مطعم',
}

const emptyPayment = emptyPaymentInfo()

export function CartPage({ inModal = false, onClose, onOrderSent }) {
  const navigate = useNavigate()
  const { cart, updateQty, cartTotal, clearCart, user, isFirebaseConfigured } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [orderSent, setOrderSent] = useState(null)
  const [deliveryFee, setDeliveryFee] = useState(10)
  const [paymentInfo, setPaymentInfo] = useState(emptyPayment)
  const [receiptFile, setReceiptFile] = useState(null)
  const [receiptPreview, setReceiptPreview] = useState('')
  const [checkout, setCheckout] = useState({
    name: '',
    phone: '',
    address: '',
    discountCode: '',
    notes: '',
    paymentMethod: 'transfer',
    paymentNote: '',
  })

  const restaurantId = cart[0]?.restaurantId || ''
  const restaurantName = cart[0]?.restaurantName || T.restaurantDefault
  const cartRestaurantIds = useMemo(
    () => [...new Set(cart.map((i) => i.restaurantId).filter(Boolean))],
    [cart]
  )

  const profileAddress = useMemo(() => {
    if (user?.address) return user.address
    const parts = [user?.region, user?.subRegion].filter(Boolean)
    return parts.join(' — ')
  }, [user])

  const paymentMethods = useMemo(
    () => enabledPaymentMethods(paymentInfo),
    [paymentInfo]
  )

  const selectedMethodDetails = useMemo(() => {
    const details = getPaymentMethodDetails(paymentInfo, checkout.paymentMethod)
    const rows = [
      details.accountName ? { label: 'اسم الحساب', value: details.accountName } : null,
      details.phone ? { label: 'رقم الجوال', value: details.phone, ltr: true } : null,
    ].filter(Boolean)
    return {
      title: details.title,
      rows,
      barcodeUrl: details.barcodeUrl || '',
    }
  }, [checkout.paymentMethod, paymentInfo])

  useEffect(() => {
    setCheckout((prev) => ({
      ...prev,
      name: user?.name || prev.name,
      phone: user?.phone || prev.phone,
      address: profileAddress || prev.address,
    }))
  }, [user, profileAddress])

  useEffect(() => {
    if (!paymentMethods.find((m) => m.id === checkout.paymentMethod)) {
      setCheckout((prev) => ({
        ...prev,
        paymentMethod: paymentMethods[0]?.id || 'transfer',
      }))
    }
  }, [paymentMethods, checkout.paymentMethod])

  useEffect(() => {
    if (!restaurantId) {
      setDeliveryFee(10)
      setPaymentInfo(emptyPayment)
      return
    }

    const mockRestaurant = RESTAURANTS.find((r) => r.id === restaurantId)
    if (mockRestaurant?.fee != null) {
      setDeliveryFee(mockRestaurant.fee)
    }

    const applyLocal = () => {
      const local = loadLocalPaymentInfo(restaurantId)
      if (local) {
        setPaymentInfo(local)
        return
      }
      if (mockRestaurant?.paymentInfo) {
        setPaymentInfo(normalizePaymentInfo(mockRestaurant.paymentInfo))
        return
      }
      setPaymentInfo(emptyPayment)
    }

    if (!isFirebaseConfigured) {
      applyLocal()
      return
    }

    resolvePlace(restaurantId)
      .then((data) => {
        if (!data || data.active === false) {
          setMessage('هذا المكان لم يعد متاحاً — أفرغ السلة واختر مكاناً آخر')
          setPaymentInfo(emptyPayment)
          return
        }
        if (data.fee != null) setDeliveryFee(data.fee)
        setPaymentInfo(normalizePaymentInfo(data.paymentInfo || data))
      })
      .catch(() => {
        applyLocal()
      })
  }, [restaurantId, isFirebaseConfigured])

  const discount = useMemo(() => {
    const code = checkout.discountCode.trim().toUpperCase()
    if (code === 'SAVE10') return Math.round(cartTotal * 0.1)
    if (code === 'FREE5') return 5
    return 0
  }, [checkout.discountCode, cartTotal])

  const grandTotal = Math.max(0, cartTotal + deliveryFee - discount)

  const updateCheckout = (field, value) => {
    setCheckout((prev) => ({ ...prev, [field]: value }))
  }

  const onReceiptChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setReceiptFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setReceiptPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const placeOrder = async () => {
    if (!checkout.name.trim() || !checkout.phone.trim() || !checkout.address.trim()) {
      setMessage(T.fillRequired)
      return
    }

    if (!restaurantId) {
      setMessage(T.needRestaurant)
      return
    }

    if (cartRestaurantIds.length > 1) {
      setMessage(T.mixedCart)
      return
    }

    const paymentNote = checkout.paymentNote.trim()
    if (!receiptFile && !paymentNote) {
      setMessage(T.needPaymentProof)
      return
    }

    if (!isFirebaseConfigured || !user) {
      setMessage(T.savedLocal)
      return
    }

    setSubmitting(true)
    setMessage('')

    try {
      const livePlace = await resolvePlace(restaurantId)
      if (!livePlace || livePlace.active === false) {
        setMessage('هذا المكان لم يعد متاحاً — أفرغ السلة واختر مكاناً آخر')
        setSubmitting(false)
        return
      }

      let receiptUrl = ''
      if (receiptFile) {
        receiptUrl = await uploadOrderReceipt(user.uid, receiptFile)
      }

      const created = await createOrder({
        customerId: user.uid,
        customer: { name: checkout.name.trim(), phone: checkout.phone.trim() },
        restaurantId,
        restaurantName: restaurantName || livePlace.name,
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty,
          restaurantId: item.restaurantId || restaurantId,
        })),
        subtotal: cartTotal,
        deliveryFee,
        discount,
        discountCode: checkout.discountCode.trim(),
        total: grandTotal,
        address: checkout.address.trim(),
        notes: checkout.notes.trim(),
        paymentMethod: checkout.paymentMethod,
        paymentNote,
        receiptUrl,
      })
      setOrderSent({
        id: created?.id || '',
        restaurantName: restaurantName || livePlace.name || T.restaurantDefault,
        total: grandTotal,
      })
      onOrderSent?.()
      clearCart()
      setReceiptFile(null)
      setReceiptPreview('')
      setCheckout((prev) => ({ ...prev, paymentNote: '', notes: '', discountCode: '' }))
      setMessage('')
    } catch (err) {
      setMessage(err.message || T.fail)
    } finally {
      setSubmitting(false)
    }
  }

  const goToOrders = () => {
    onClose?.()
    navigate('/app/account')
  }

  const handleClose = () => {
    if (onClose) {
      onClose()
      return
    }
    navigate('/app')
  }

  if (orderSent) {
    const orderRef = orderSent.id ? String(orderSent.id).slice(-6).toUpperCase() : ''
    return (
      <div
        className={`order-success${inModal ? ' cart-modal-body' : ''}`}
        role="status"
        aria-live="polite"
      >
        <div className="order-success-icon" aria-hidden>
          <FiCheckCircle size={42} />
        </div>
        <h2 className="order-success-title">{T.success}</h2>
        <p className="order-success-sub">{T.successSub}</p>
        <div className="order-success-meta">
          {orderRef ? (
            <div className="order-success-row">
              <span className="muted">رقم الطلب</span>
              <strong dir="ltr">{orderRef}</strong>
            </div>
          ) : null}
          <div className="order-success-row">
            <span className="muted">المكان</span>
            <strong>{orderSent.restaurantName}</strong>
          </div>
          <div className="order-success-row">
            <span className="muted">الإجمالي</span>
            <strong>
              {orderSent.total} {T.shekel}
            </strong>
          </div>
        </div>
        <div className="card cart-actions cart-actions-modal">
          <button type="button" className="btn btn-outline" onClick={goToOrders}>
            عرض طلباتي
          </button>
          <button type="button" className="btn btn-primary" onClick={handleClose}>
            إغلاق
          </button>
        </div>
      </div>
    )
  }

  if (cart.length === 0) {
    return (
      <div className={inModal ? 'cart-modal-body' : ''}>
        <EmptyState text={T.emptyCart} />
        {inModal && (
          <div className="card cart-actions cart-actions-modal">
            <button type="button" className="btn btn-primary" onClick={onClose}>
              إغلاق
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`cart-page${inModal ? ' cart-page-modal' : ''}`}>
      {!inModal && (
        <>
          <h2 className="page-title">السلة</h2>
          <p className="page-sub">راجع أصنافك ثم أكمل بيانات التوصيل والدفع</p>
        </>
      )}

      <div className="list cart-items-list">
        {cart.map((item) => (
          <div key={item.id} className="card menu-row">
            <div className="cart-qty-controls">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => updateQty(item.id, item.qty - 1)}
              >
                −
              </button>
              <strong>{item.qty}</strong>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => updateQty(item.id, item.qty + 1)}
              >
                +
              </button>
            </div>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">
                {item.price} {T.shekel} للوحدة
              </div>
            </div>
            <strong className="cart-line-total">
              {item.price * item.qty} {T.shekel}
            </strong>
          </div>
        ))}
      </div>

      <div className="card checkout-card framed-card">
        <div className="checkout-head">
          <span className="checkout-head-icon">
            <FiTruck size={22} aria-hidden />
          </span>
          <div>
            <h3>بيانات التوصيل</h3>
            <p className="muted">معبّأة من ملفك الشخصي — يمكنك تعديلها لهذا الطلب</p>
          </div>
        </div>

        <div className="checkout-grid">
          <div className="field field-framed">
            <label className="field-label">
              <FiUser size={16} aria-hidden />
              الاسم الكامل
            </label>
            <input
              className="input-framed"
              value={checkout.name}
              onChange={(e) => updateCheckout('name', e.target.value)}
              placeholder="الاسم كما يظهر للمطعم"
            />
          </div>

          <div className="field field-framed">
            <label className="field-label">
              <FiPhone size={16} aria-hidden />
              رقم الجوال
            </label>
            <input
              className="input-framed"
              type="tel"
              value={checkout.phone}
              onChange={(e) => updateCheckout('phone', e.target.value)}
              placeholder="05xxxxxxxx"
            />
          </div>

          <div className="field field-framed checkout-field-full">
            <label className="field-label">
              <FiMapPin size={16} aria-hidden />
              مكان السكن / العنوان
            </label>
            <textarea
              className="input-framed"
              rows={3}
              value={checkout.address}
              onChange={(e) => updateCheckout('address', e.target.value)}
              placeholder="المدينة، الحي، الشارع، رقم المبنى..."
            />
          </div>

          <div className="field field-framed">
            <label className="field-label">
              <FiTag size={16} aria-hidden />
              كود الخصم (اختياري)
            </label>
            <input
              className="input-framed"
              value={checkout.discountCode}
              onChange={(e) => updateCheckout('discountCode', e.target.value)}
              placeholder="SAVE10 / FREE5"
            />
          </div>

          <div className="field field-framed checkout-field-full">
            <label className="field-label">
              <FiMessageSquare size={16} aria-hidden />
              ملاحظات الطلب (اختياري)
            </label>
            <textarea
              className="input-framed"
              rows={2}
              value={checkout.notes}
              onChange={(e) => updateCheckout('notes', e.target.value)}
              placeholder="تعليمات للسائق أو المطعم..."
            />
          </div>
        </div>

        <div className="checkout-summary">
          <div className="checkout-summary-row">
            <span className="muted">المجموع الفرعي</span>
            <strong>
              {cartTotal} {T.shekel}
            </strong>
          </div>
          <div className="checkout-summary-row">
            <span className="muted checkout-fee-label">
              <FiTruck size={14} aria-hidden />
              رسوم توصيل {restaurantName}
            </span>
            <strong>
              {deliveryFee} {T.shekel}
            </strong>
          </div>
          {discount > 0 && (
            <div className="checkout-summary-row checkout-discount">
              <span className="muted">الخصم</span>
              <strong>
                -{discount} {T.shekel}
              </strong>
            </div>
          )}
          <div className="checkout-summary-row checkout-total">
            <span>الإجمالي النهائي</span>
            <strong>
              {grandTotal} {T.shekel}
            </strong>
          </div>
        </div>
      </div>

      <div className="card checkout-card framed-card payment-card">
        <div className="checkout-head">
          <span className="checkout-head-icon">
            <FiCreditCard size={22} aria-hidden />
          </span>
          <div>
            <h3>بيانات التحويل والدفع</h3>
            <p className="muted">حوّل للمطعم ثم ارفق وصل التحويل أو اكتب ملاحظة</p>
          </div>
        </div>

        <div className="checkout-grid">
          <div className="field field-framed checkout-field-full">
            <label className="field-label">طريقة الدفع</label>
            <select
              className="input-framed"
              value={checkout.paymentMethod}
              onChange={(e) => updateCheckout('paymentMethod', e.target.value)}
            >
              {paymentMethods.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedMethodDetails.rows.length > 0 || selectedMethodDetails.barcodeUrl ? (
          <div className="payment-info-box" style={{ marginTop: 14 }}>
            {selectedMethodDetails.title && (
              <strong style={{ display: 'block', marginBottom: 10 }}>
                {selectedMethodDetails.title}
              </strong>
            )}
            {selectedMethodDetails.rows.map((row) => (
              <div key={row.label} className="payment-info-row">
                <span className="muted">{row.label}</span>
                <strong dir={row.ltr ? 'ltr' : undefined}>{row.value}</strong>
              </div>
            ))}
            <div className="payment-info-row" style={{ alignItems: 'flex-start' }}>
              <span className="muted">الباركود</span>
              {selectedMethodDetails.barcodeUrl ? (
                <div className="payment-barcode" style={{ margin: 0 }}>
                  <img src={selectedMethodDetails.barcodeUrl} alt="باركود التحويل" />
                </div>
              ) : (
                <strong className="muted">—</strong>
              )}
            </div>
          </div>
        ) : (
          <p className="muted payment-empty-hint">
            لم يضف المطعم تفاصيل هذه الطريقة بعد — يمكنك إرفاق الوصل أو كتابة ملاحظة التحويل.
          </p>
        )}

        <div className="checkout-grid">

          <div className="field field-framed checkout-field-full">
            <label className="field-label">
              <FiUpload size={16} aria-hidden />
              شعار / صورة وصل التحويل
            </label>
            <div className="receipt-upload">
              <input
                type="file"
                accept="image/*"
                onChange={onReceiptChange}
                className="receipt-upload-input"
              />
              {receiptPreview ? (
                <img src={receiptPreview} alt="معاينة الوصل" className="receipt-preview" />
              ) : (
                <p className="muted">اضغط لرفع صورة الوصل</p>
              )}
            </div>
          </div>

          <div className="field field-framed checkout-field-full">
            <label className="field-label">
              <FiMessageSquare size={16} aria-hidden />
              ملاحظة الدفع (إن لم تستطع رفع الوصل)
            </label>
            <textarea
              className="input-framed"
              rows={2}
              value={checkout.paymentNote}
              onChange={(e) => updateCheckout('paymentNote', e.target.value)}
              placeholder="مثال: تم التحويل عبر جوال بي الساعة 8:30 من رقم 059..."
            />
          </div>
        </div>
      </div>

      <div className="card cart-actions">
        {inModal && (
          <button type="button" className="btn btn-outline" onClick={onClose}>
            إغلاق
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={clearCart}>
          تفريغ
        </button>
        <button
          type="button"
          className="btn btn-primary btn-with-icon"
          onClick={placeOrder}
          disabled={submitting}
        >
          <FiSend size={18} aria-hidden />
          {submitting ? 'جارٍ الإرسال...' : 'إتمام الطلب'}
        </button>
      </div>

      {message && <p className="page-sub checkout-message">{message}</p>}
    </div>
  )
}
