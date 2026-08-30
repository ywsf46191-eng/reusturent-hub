import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { pathForRole, useAuth } from '../../context/AuthContext'
import { APP_NAME } from '../../lib/branding'
import { FiEye, FiEyeOff } from 'react-icons/fi'

export default function LoginPage() {
  const { login, loginWithGoogle, isFirebaseConfigured } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('ahmed@example.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (searchParams.get('reset') === 'done') {
      setInfo(`تم تغيير كلمة المرور بنجاح — سجّل الدخول إلى ${APP_NAME}`)
    }
  }, [searchParams])

  const finishLogin = (profile) => {
    if (profile?.mustChangePassword) {
      navigate('/change-password', { replace: true })
      return
    }
    if (profile?.role) navigate(pathForRole(profile.role))
    else navigate('/')
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const profile = await login({ email, password })
      finishLogin(profile)
    } catch (err) {
      setError(err.message || 'فشل تسجيل الدخول')
    } finally {
      setLoading(false)
    }
  }

  const onGoogle = async () => {
    setError('')
    setLoading(true)
    try {
      const profile = await loginWithGoogle()
      finishLogin(profile)
    } catch (err) {
      const code = err?.code || ''
      if (code.includes('popup-closed')) {
        setError('تم إغلاق نافذة تسجيل الدخول')
      } else if (code.includes('account-exists')) {
        setError('هذا الإيميل مرتبط بطريقة دخول أخرى — سجّل الدخول بالإيميل وكلمة المرور')
      } else if (code.includes('popup-blocked')) {
        setError('المتصفح منع نافذة Google — اسمح بالنوافذ المنبثقة وأعد المحاولة')
      } else {
        setError(err.message || 'فشل الدخول عبر Google')
      }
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
            <label style={{ color: '#ffff' }}>اسم المستخدم / الإيميل</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label style={{ color: '#ffff' }}>كلمة المرور</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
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
            <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
            <label>
              <input type="checkbox" defaultChecked /> تذكرني
            </label>
          </div>

          {info && <p style={{ color: '#86efac' }}>{info}</p>}
          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button
            className={`auth-btn ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
            disabled={loading}
          >
            {loading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
          </button>

          <div className="or">OR</div>

          <div className="socials">
            <button
              type="button"
              className="social"
              style={{ color: '#ea4335' }}
              disabled={loading || !isFirebaseConfigured}
              onClick={onGoogle}
              title={isFirebaseConfigured ? 'الدخول عبر Google' : 'فعّل Firebase أولاً'}
            >
              G
            </button>
          </div>

          {!isFirebaseConfigured && (
            <p className="auth-footer" style={{ fontSize: 12, opacity: 0.75 }}>
              الدخول عبر Google يحتاج تفعيل Firebase من لوحة التحكم.
            </p>
          )}

          <p className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Sign Up</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
