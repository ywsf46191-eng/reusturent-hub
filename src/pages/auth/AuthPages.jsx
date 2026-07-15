import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../data/mock'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('ahmed@example.com')
  const [password, setPassword] = useState('123456')
  const [role, setRole] = useState('customer')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login({ email, password, role })
      navigate(ROLES[role]?.path || '/app')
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

          <div className="role-switch">
            {Object.entries(ROLES).map(([key, value]) => (
              <button
                key={key}
                type="button"
                className={`role-chip${role === key ? ' active' : ''}`}
                onClick={() => setRole(key)}
              >
                {value.label}
              </button>
            ))}
          </div>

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
        </form>
      </div>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    region: '',
    subRegion: '',
    address: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({ ...form, role: 'customer' })
      navigate('/app')
    } catch (err) {
      setError(err.message || 'فشل إنشاء الحساب')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual" />
      <div className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h1>Register</h1>
          <h2>Create your new account</h2>

          {[
            ['name', 'الاسم'],
            ['email', 'الإيميل'],
            ['phone', 'رقم الهاتف'],
            ['password', 'كلمة المرور'],
            ['region', 'المنطقة'],
            ['subRegion', 'المنطقة الفرعية'],
            ['address', 'العنوان بالتفصيل'],
          ].map(([key, label]) => (
            <div className="field" key={key}>
              <label>{label}</label>
              <input
                type={key === 'password' ? 'password' : 'text'}
                value={form[key]}
                onChange={set(key)}
                required
              />
            </div>
          ))}

          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button className="auth-btn" disabled={loading}>
            {loading ? 'جارٍ الإنشاء...' : 'انشاء حساب'}
          </button>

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
            Already have an Account? <Link to="/login">Log In</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
