export const NO_ACCOUNT_MESSAGE =
  'لا يوجد حساب مرتبط بهذا الإيميل — أنشئ حساباً جديداً من صفحة التسجيل'

export const LOGIN_FAILED_MESSAGE =
  'لا يوجد حساب بهذا الإيميل أو كلمة المرور غير صحيحة. إن لم يكن لديك حساب، أنشئ حساباً جديداً من صفحة التسجيل.'

export function formatAuthError(err, fallback = 'حدث خطأ غير متوقع') {
  const code = err?.code || ''
  const msg = String(err?.message || '')

  if (code.includes('email-already-in-use') || msg.includes('email-already-in-use')) {
    return new Error(
      'هذا الإيميل مستخدم مسبقاً — استخدم إيميلاً مختلفاً أو احذف الحساب القديم من Firebase'
    )
  }
  if (code.includes('invalid-email') || msg.includes('invalid-email')) {
    return new Error('الإيميل غير صالح')
  }
  if (code.includes('weak-password') || msg.includes('weak-password')) {
    return new Error('كلمة المرور ضعيفة — استخدم 6 أحرف على الأقل')
  }
  if (code.includes('user-not-found')) {
    return new Error(NO_ACCOUNT_MESSAGE)
  }
  if (code.includes('wrong-password') || code.includes('invalid-credential')) {
    return new Error('كلمة المرور الحالية غير صحيحة')
  }
  if (code.includes('requires-recent-login')) {
    return new Error('لأسباب أمنية سجّل الخروج ثم ادخل من جديد قبل تغيير كلمة المرور')
  }
  if (code.includes('too-many-requests')) {
    return new Error('محاولات كثيرة — انتظر قليلاً ثم أعد المحاولة')
  }
  if (code.includes('unauthorized-domain') || msg.includes('unauthorized-domain')) {
    return new Error(
      'هذا الرابط غير مسموح في Firebase — من Console → Authentication → Settings → Authorized domains أضف النطاق الحالي (مثلاً localhost أو restaurant-hub.web.app)'
    )
  }
  if (code.includes('permission-denied') || msg.includes('insufficient permissions')) {
    return new Error(
      'صلاحيات Firebase غير كافية — انشر قواعد Firestore المحدّثة ثم أعد المحاولة'
    )
  }

  if (err instanceof Error && err.message && !msg.startsWith('Firebase:')) {
    return err
  }
  return new Error(fallback)
}
