import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { FiShoppingCart } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'

export function FloatingCartButton({ onOpen }) {
  const { cart, cartTotal, cartCount, cartBump } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [bumping, setBumping] = useState(false)

  const visible =
    cart.length > 0 &&
    (typeof onOpen === 'function' || !location.pathname.startsWith('/app/cart'))

  useEffect(() => {
    if (!cartBump) return undefined
    setBumping(true)
    const timer = setTimeout(() => setBumping(false), 550)
    return () => clearTimeout(timer)
  }, [cartBump])

  return (
    <button
      type="button"
      className={`floating-cart${visible ? ' visible' : ''}${bumping ? ' bump' : ''}`}
      onClick={() => {
        if (typeof onOpen === 'function') {
          onOpen()
          return
        }
        navigate('/app/cart')
      }}
      aria-label={`\u0627\u0644\u0633\u0644\u0629 \u2014 ${cartCount} \u0623\u0635\u0646\u0627\u0641`}
    >
      <span className="floating-cart-glow" aria-hidden />
      <span className="floating-cart-icon">
        <FiShoppingCart aria-hidden />
      </span>
      <span className="floating-cart-badge">{cartCount}</span>
      <span className="floating-cart-info">
        <strong>{'\u0639\u0631\u0636 \u0627\u0644\u0633\u0644\u0629'}</strong>
        <span>
          {cartTotal} {'\u0634\u064a\u0643\u0644'}
        </span>
      </span>
    </button>
  )
}
