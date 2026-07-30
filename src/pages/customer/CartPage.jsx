import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { RESTAURANTS } from '../../data/mock'
import { EmptyState } from '../../components/ui'
import {
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiSend,
  FiTag,
  FiTruck,
  FiUser,
} from '../../components/icons'
import { getRestaurant } from '../../services/restaurants'
import { createOrder } from '../../services/orders'

const T = {
  emptyCart:
    '\u0633\u0644\u062a\u0643 \u0641\u0627\u0631\u063a\u0629 \u2014 \u062a\u0635\u0641\u062d \u0627\u0644\u0645\u0637\u0627\u0639\u0645 \u0623\u0648 \u0627\u0644\u0645\u0648\u0644\u0627\u062a \u0623\u0648 \u0627\u0644\u0645\u062a\u0627\u062c\u0631 \u0648\u0623\u0636\u0641 \u0623\u0635\u0646\u0627\u0641\u0627\u064b',
  fillRequired:
    '\u064a\u0631\u062c\u0649 \u062a\u0639\u0628\u0626\u0629 \u0627\u0644\u0627\u0633\u0645 \u0648\u0631\u0642\u0645 \u0627\u0644\u062c\u0648\u0627\u0644 \u0648\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0633\u0643\u0646',
  savedLocal:
    '\u062a\u0645 \u062d\u0641\u0638 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0637\u0644\u0628 \u2014 \u0641\u0639\u0651\u0644 Firebase \u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628 \u0641\u0639\u0644\u064a\u0627\u064b',
  success: '\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628 \u0628\u0646\u062c\u0627\u062d',
  fail: '\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628',
  shekel: '\u0634\u064a\u0643\u0644',
  restaurantDefault: '\u0645\u0637\u0639\u0645',
}

export function CartPage({ inModal = false, onClose }) {
  const { cart, updateQty, cartTotal, clearCart, user, isFirebaseConfigured } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [deliveryFee, setDeliveryFee] = useState(10)
  const [checkout, setCheckout] = useState({
    name: '',
    phone: '',
    address: '',
    discountCode: '',
    notes: '',
  })

  const restaurantId = cart[0]?.restaurantId || 'r1'
  const restaurantName = cart[0]?.restaurantName || T.restaurantDefault

  const profileAddress = useMemo(() => {
    if (user?.address) return user.address
    const parts = [user?.region, user?.subRegion].filter(Boolean)
    return parts.join(' \u2014 ')
  }, [user])

  useEffect(() => {
    setCheckout((prev) => ({
      ...prev,
      name: user?.name || prev.name,
      phone: user?.phone || prev.phone,
      address: profileAddress || prev.address,
    }))
  }, [user, profileAddress])

  useEffect(() => {
    const mockRestaurant = RESTAURANTS.find((r) => r.id === restaurantId)
    if (mockRestaurant?.fee != null) {
      setDeliveryFee(mockRestaurant.fee)
    }
    if (!isFirebaseConfigured) return
    getRestaurant(restaurantId)
      .then((data) => {
        if (data?.fee != null) setDeliveryFee(data.fee)
      })
      .catch(() => {})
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

  const placeOrder = async () => {
    if (!checkout.name.trim() || !checkout.phone.trim() || !checkout.address.trim()) {
      setMessage(T.fillRequired)
      return
    }

    if (!isFirebaseConfigured || !user) {
      setMessage(T.savedLocal)
      return
    }

    setSubmitting(true)
    setMessage('')

    try {
      await createOrder({
        customerId: user.uid,
        customer: { name: checkout.name.trim(), phone: checkout.phone.trim() },
        restaurantId,
        restaurantName,
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty,
        })),
        subtotal: cartTotal,
        deliveryFee,
        discount,
        discountCode: checkout.discountCode.trim(),
        total: grandTotal,
        address: checkout.address.trim(),
        notes: checkout.notes.trim(),
      })
      clearCart()
      setMessage(T.success)
    } catch (err) {
      setMessage(err.message || T.fail)
    } finally {
      setSubmitting(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className={inModal ? 'cart-modal-body' : ''}>
        <EmptyState text={T.emptyCart} />
        {inModal && (
          <div className="card cart-actions cart-actions-modal">
            <button type="button" className="btn btn-primary" onClick={onClose}>
              {'\u0625\u063a\u0644\u0627\u0642'}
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
          <h2 className="page-title">{'\u0627\u0644\u0633\u0644\u0629'}</h2>
          <p className="page-sub">
            {'\u0631\u0627\u062c\u0639 \u0623\u0635\u0646\u0627\u0641\u0643 \u062b\u0645 \u0623\u0643\u0645\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u062a\u0648\u0635\u064a\u0644'}
          </p>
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
                {'\u2212'}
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
                {item.price} {T.shekel} {'\u0644\u0644\u0648\u062d\u062f\u0629'}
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
            <h3>{'\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u062a\u0648\u0635\u064a\u0644'}</h3>
            <p className="muted">
              {
                '\u0645\u0639\u0628\u0651\u0623\u0629 \u0645\u0646 \u0645\u0644\u0641\u0643 \u0627\u0644\u0634\u062e\u0635\u064a \u2014 \u064a\u0645\u0643\u0646\u0643 \u062a\u0639\u062f\u064a\u0644\u0647\u0627 \u0644\u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628'
              }
            </p>
          </div>
        </div>

        <div className="checkout-grid">
          <div className="field field-framed">
            <label className="field-label">
              <FiUser size={16} aria-hidden />
              {'\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644'}
            </label>
            <input
              className="input-framed"
              value={checkout.name}
              onChange={(e) => updateCheckout('name', e.target.value)}
              placeholder={'\u0627\u0644\u0627\u0633\u0645 \u0643\u0645\u0627 \u064a\u0638\u0647\u0631 \u0644\u0644\u0645\u0637\u0639\u0645'}
            />
          </div>

          <div className="field field-framed">
            <label className="field-label">
              <FiPhone size={16} aria-hidden />
              {'\u0631\u0642\u0645 \u0627\u0644\u062c\u0648\u0627\u0644'}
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
              {'\u0645\u0643\u0627\u0646 \u0627\u0644\u0633\u0643\u0646 / \u0627\u0644\u0639\u0646\u0648\u0627\u0646'}
            </label>
            <textarea
              className="input-framed"
              rows={3}
              value={checkout.address}
              onChange={(e) => updateCheckout('address', e.target.value)}
              placeholder={
                '\u0627\u0644\u0645\u062f\u064a\u0646\u0629\u060c \u0627\u0644\u062d\u064a\u060c \u0627\u0644\u0634\u0627\u0631\u0639\u060c \u0631\u0642\u0645 \u0627\u0644\u0645\u0628\u0646\u0649...'
              }
            />
          </div>

          <div className="field field-framed">
            <label className="field-label">
              <FiTag size={16} aria-hidden />
              {'\u0643\u0648\u062f \u0627\u0644\u062e\u0635\u0645 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)'}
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
              {'\u0645\u0644\u0627\u062d\u0638\u0627\u062a (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)'}
            </label>
            <textarea
              className="input-framed"
              rows={2}
              value={checkout.notes}
              onChange={(e) => updateCheckout('notes', e.target.value)}
              placeholder={
                '\u062a\u0639\u0644\u064a\u0645\u0627\u062a \u0644\u0644\u0633\u0627\u0626\u0642 \u0623\u0648 \u0627\u0644\u0645\u0637\u0639\u0645...'
              }
            />
          </div>
        </div>

        <div className="checkout-summary">
          <div className="checkout-summary-row">
            <span className="muted">{'\u0627\u0644\u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u0641\u0631\u0639\u064a'}</span>
            <strong>
              {cartTotal} {T.shekel}
            </strong>
          </div>
          <div className="checkout-summary-row">
            <span className="muted checkout-fee-label">
              <FiTruck size={14} aria-hidden />
              {'\u0631\u0633\u0648\u0645 \u062a\u0648\u0635\u064a\u0644'} {restaurantName}
            </span>
            <strong>
              {deliveryFee} {T.shekel}
            </strong>
          </div>
          {discount > 0 && (
            <div className="checkout-summary-row checkout-discount">
              <span className="muted">{'\u0627\u0644\u062e\u0635\u0645'}</span>
              <strong>
                -{discount} {T.shekel}
              </strong>
            </div>
          )}
          <div className="checkout-summary-row checkout-total">
            <span>{'\u0627\u0644\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0646\u0647\u0627\u0626\u064a'}</span>
            <strong>
              {grandTotal} {T.shekel}
            </strong>
          </div>
        </div>
      </div>

      <div className="card cart-actions">
        {inModal && (
          <button type="button" className="btn btn-outline" onClick={onClose}>
            {'\u0625\u063a\u0644\u0627\u0642'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={clearCart}>
          {'\u062a\u0641\u0631\u064a\u063a'}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-with-icon"
          onClick={placeOrder}
          disabled={submitting}
        >
          <FiSend size={18} aria-hidden />
          {submitting
            ? '\u062c\u0627\u0631\u064d \u0627\u0644\u0625\u0631\u0633\u0627\u0644...'
            : '\u0625\u062a\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628'}
        </button>
      </div>

      {message && <p className="page-sub checkout-message">{message}</p>}
    </div>
  )
}
