import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { updatePassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { pathForRole, useAuth } from '../../context/AuthContext'
import { auth, db } from '../../lib/firebase'

export default function ForceChangePasswordPage() {
  const { user, loading, refreshProfile, logout } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (loading) {
    return (
      <div className="gate">
        <div className="card gate-card">جارٍ التحميل...</div>
      </div>
    )
  }

  if (!user) {
    navigate('/login', { replace: true })
    return null
  }

  if (!user.mustChangePassword) {
    navigate(pathForRole(user.role), { replace: true })
    return null
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
      return
    }
    if (password !== confirm) {
      setError('كلمتا المرور غير متطابقتين')
      return
    }
    if (!auth?.currentUser) {
      setError('انتهت الجلسة — سجّل الدخول من جديد')
      return
    }

    setSaving(true)
    try {
      await updatePassword(auth.currentUser, password)
      if (user?.uid && db) {
        await setDoc(
          doc(db, 'users', user.uid),
          { mustChangePassword: false, passwordChangedAt: new Date().toISOString() },
          { merge: true }
        )
      }
      const profile = await refreshProfile?.()
      navigate(pathForRole(profile?.role || user?.role || 'customer'), { replace: true })
    } catch (err) {
      const code = err?.code || ''
      if (code.includes('requires-recent-login')) {
        setError('لأسباب أمنية أعد تسجيل الدخول ثم غيّر كلمة المرور')
      } else {
        setError(err.message || 'فشل تغيير كلمة المرور')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual" />
      <div className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h1>تغيير كلمة المرور</h1>
          <h2>كلمة المرور الحالية مؤقتة — يجب تغييرها للمتابعة</h2>

          <div className="field">
            <label style={{ color: '#ffff' }}>كلمة المرور الجديدة</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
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

          <div className="field">
            <label style={{ color: '#ffff' }}>تأكيد كلمة المرور</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
            />
          </div>

          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          <button
            className={`auth-btn ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
            disabled={saving}
          >
            {saving ? 'جارٍ الحفظ...' : 'حفظ والمتابعة'}
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ marginTop: 10, width: '100%' }}
            onClick={() => logout()}
          >
            تسجيل الخروج
          </button>
        </form>
      </div>
    </div>
  )
}
