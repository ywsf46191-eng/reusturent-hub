import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pathForRole, useAuth } from '../../context/AuthContext'
import { FiEye, FiEyeOff } from 'react-icons/fi'

export default function RegisterPage() {
  const { register, loginWithGoogle, loginWithFacebook, isFirebaseConfigured } = useAuth()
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
  const [showPassword, setShowPassword] = useState(false)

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

  const onSocial = async (provider) => {
    setError('')
    setLoading(true)
    try {
      const profile =
        provider === 'google' ? await loginWithGoogle() : await loginWithFacebook()
      navigate(pathForRole(profile?.role || 'customer'))
    } catch (err) {
      const code = err?.code || ''
      if (code.includes('popup-closed')) {
        setError('تم إغلاق نافذة التسجيل')
      } else if (code.includes('account-exists')) {
        setError('هذا الإيميل مرتبط بطريقة دخول أخرى')
      } else {
        setError(err.message || 'فشل التسجيل الاجتماعي')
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
              <label style={{ color: '#ffff' }}>{label}</label>
              {key === 'password' ? (
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form[key]}
                    onChange={set(key)}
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
              ) : (
                <input
                  type="text"
                  value={form[key]}
                  onChange={set(key)}
                  required
                />
              )}
            </div>
          ))}

          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button
            className={`auth-btn ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
            disabled={loading}
          >
            {loading ? 'جارٍ الإنشاء...' : 'انشاء حساب عميل'}
          </button>

          <div className="or">OR</div>
          <div className="socials">
            <button
              type="button"
              className="social"
              style={{ color: '#ea4335' }}
              disabled={loading || !isFirebaseConfigured}
              onClick={() => onSocial('google')}
              title={isFirebaseConfigured ? 'Google' : 'فعّل Firebase أولاً'}
            >
              G
            </button>
            <button
              type="button"
              className="social"
              style={{ color: '#1877f2' }}
              disabled={loading || !isFirebaseConfigured}
              onClick={() => onSocial('facebook')}
              title={isFirebaseConfigured ? 'Facebook' : 'فعّل Firebase أولاً'}
            >
              f
            </button>
          </div>

          {!isFirebaseConfigured && (
            <p className="auth-footer" style={{ fontSize: 12, opacity: 0.75 }}>
              التسجيل عبر Google / Facebook يحتاج تفعيل Firebase من لوحة التحكم.
            </p>
          )}

          <p className="auth-footer">
            Already have an Account? <Link to="/login">Log In</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
