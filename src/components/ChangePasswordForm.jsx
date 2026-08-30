import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'

export function ChangePasswordForm({ compact = false }) {
  const { changePassword, refreshProfile, isFirebaseConfigured } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!isFirebaseConfigured) {
      setError('تغيير كلمة المرور يتطلب تفعيل Firebase')
      return
    }
    if (!currentPassword.trim()) {
      setError('أدخل كلمة المرور الحالية')
      return
    }
    if (password.length < 6) {
      setError('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل')
      return
    }
    if (password !== confirm) {
      setError('كلمتا المرور غير متطابقتين')
      return
    }
    if (password === currentPassword) {
      setError('كلمة المرور الجديدة يجب أن تختلف عن الحالية')
      return
    }

    setSaving(true)
    try {
      await changePassword({ currentPassword, newPassword: password })
      await refreshProfile?.()
      setMessage('تم تغيير كلمة المرور بنجاح')
      setCurrentPassword('')
      setPassword('')
      setConfirm('')
    } catch (err) {
      setError(err.message || 'فشل تغيير كلمة المرور')
    } finally {
      setSaving(false)
    }
  }

  const passwordToggleStyle = { paddingLeft: '2.75rem' }

  return (
    <form
      className={compact ? '' : 'card'}
      style={compact ? undefined : { padding: 16, marginTop: 12 }}
      onSubmit={onSubmit}
    >
      {!compact && <h3 style={{ marginTop: 0 }}>تغيير كلمة المرور</h3>}

      <div className="field">
        <label>كلمة المرور الحالية</label>
        <div className="relative">
          <input
            type={showCurrent ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
            style={passwordToggleStyle}
          />
          <button
            type="button"
            onClick={() => setShowCurrent((prev) => !prev)}
            className="absolute inset-y-0 left-3 flex items-center text-gray-500 hover:text-gray-700"
            aria-label={showCurrent ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            tabIndex={-1}
          >
            {showCurrent ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>
      </div>

      <div className="field">
        <label>كلمة المرور الجديدة</label>
        <div className="relative">
          <input
            type={showNew ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            style={passwordToggleStyle}
          />
          <button
            type="button"
            onClick={() => setShowNew((prev) => !prev)}
            className="absolute inset-y-0 left-3 flex items-center text-gray-500 hover:text-gray-700"
            aria-label={showNew ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            tabIndex={-1}
          >
            {showNew ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>
      </div>

      <div className="field">
        <label>تأكيد كلمة المرور الجديدة</label>
        <input
          type={showNew ? 'text' : 'password'}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>

      {message && <p style={{ color: 'var(--success)' }}>{message}</p>}
      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}

      <button className="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور'}
      </button>
    </form>
  )
}
