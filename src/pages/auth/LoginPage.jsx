import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pathForRole, useAuth } from '../../context/AuthContext'
import { FiEye, FiEyeOff } from "react-icons/fi";
export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('ahmed@example.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
const [showPassword, setShowPassword] = useState(false);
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
            <label style={{color:'#ffff'}}>اسم المستخدم / الإيميل</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label style={{color:'#ffff'}}>كلمة المرور</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 left-3 flex items-center text-gray-500 hover:text-gray-700"
                tabIndex={-1}
              >
                {showPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
              </button>
            </div>
          </div>
          <div className="auth-row">
            <a href="#">نسيت كلمة المرور؟</a>
            <label>
              <input type="checkbox" defaultChecked /> تذكرني
            </label>
          </div>

          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

           <button
            className={`auth-btn ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
            disabled={loading}
          >
            {loading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
          </button>
          <div className="or">OR</div>

          <div className="socials">
            <span className="social" style={{ color: '#ea4335' }}>
              G
            </span>
            <span className="social" style={{ color: '#1877f2' }}>
              f
            </span>
            <span className="social"  style={{ color: '#1877f2' }}>T</span>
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