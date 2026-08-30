import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { APP_NAME } from '../../lib/branding'

export default function ForgotPasswordPage() {
  const { resetPassword, isFirebaseConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!isFirebaseConfigured) {
      setError('فعّل Firebase لإرسال رابط إعادة التعيين')
      return
    }

    setLoading(true)
    try {
      await resetPassword(email)
      setMessage(
        `تم إرسال رابط إعادة التعيين من ${APP_NAME}. راجع صندوق الوارد — وإن لم تجده، افتح مجلد "غير المرغوب فيه" واضغط "إبلاغ ليس ببريد عشوائي".`
      )
    } catch (err) {
      const code = err?.code || ''
      if (code.includes('user-not-found')) {
        setError('لا يوجد حساب مسجّل بهذا الإيميل')
      } else if (code.includes('invalid-email')) {
        setError('الإيميل غير صالح')
      } else {
        setError(err.message || 'تعذر إرسال رابط إعادة التعيين')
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
          <h1>نسيت كلمة المرور؟</h1>
          <h2>أدخل إيميل حسابك في {APP_NAME} وسنرسل لك رابط إعادة التعيين</h2>

          <div className="field">
            <label style={{ color: '#ffff' }}>الإيميل</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
            قد يصل البريد من Firebase نيابة عن {APP_NAME}. إذا وُضع في «غير المرغوب فيه»،
            علّمه كرسالة مهمة حتى تصل رسائل التالي إلى الوارد.
          </p>

          {message && <p style={{ color: '#86efac' }}>{message}</p>}
          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button
            className={`auth-btn ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
            disabled={loading}
          >
            {loading ? 'جارٍ الإرسال...' : 'إرسال رابط إعادة التعيين'}
          </button>

          <p className="auth-footer">
            <Link to="/login">← العودة لتسجيل الدخول</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
