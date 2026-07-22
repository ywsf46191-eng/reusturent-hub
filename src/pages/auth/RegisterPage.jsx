import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function RegisterPage() {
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
      await register(form)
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
          <h2>إنشاء حساب عميل جديد</h2>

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
            {loading ? 'جارٍ الإنشاء...' : 'انشاء حساب عميل'}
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