import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { FiShoppingCart } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'

export function FloatingCartButton() {
  const { cart, cartTotal, cartCount, cartBump } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [bumping, setBumping] = useState(false)

  const visible = cart.length > 0 && !location.pathname.startsWith('/app/cart')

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
      onClick={() => navigate('/app/cart')}
      aria-label={`????? — ${cartCount} ?????`}
    >
      <span className="floating-cart-glow" aria-hidden />
      <span className="floating-cart-icon">
        <FiShoppingCart size={26} aria-hidden />
      </span>
      <span className="floating-cart-badge">{cartCount}</span>
      <span className="floating-cart-info">
        <strong>??? ?????</strong>
        <span>{cartTotal} ????</span>
      </span>
    </button>
  )
}
