import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pathForRole, useAuth } from '../../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('ahmed@example.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const profile = await login({ email, password })

      if (profile?.role) {
        navigate(pathForRole(profile.role))
      } else {
        navigate('/')
      }
    } catch (err) {
      setError(err.message || 'فشل تسجيل الدخول')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual" />
      <div className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h1>Welcome Back!</h1>
          <h2>To RestaurantHub</h2>

          <div className="field">
            <label>اسم المستخدم / الإيميل</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="auth-row">
            <a href="#">نسيت كلمة المرور؟</a>
            <label>
              <input type="checkbox" defaultChecked /> تذكرني
            </label>
          </div>

          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button className="auth-btn" disabled={loading}>
            {loading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
          </button>
            <Link
              to="/merchant"
              className="block text-center mt-4 text-sm text-orange-500 underline"
            >
              🧪 دخول تجريبي كتاجر
            </Link>
          <div className="or">OR</div>

          <div className="socials">
            <span className="social" style={{ color: '#ea4335' }}>
              G
            </span>
            <span className="social" style={{ color: '#1877f2' }}>
              f
            </span>
            <span className="social"></span>
          </div>

          <p className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Sign Up</Link>
          </p>

          <p className="auth-footer" style={{ fontSize: 13, opacity: 0.75 }}>
            التسجيل متاح للعملاء فقط. حسابات المطاعم والدليفري ينشئها المدير.
          </p>
        </form>
      </div>
    </div>
  )
}