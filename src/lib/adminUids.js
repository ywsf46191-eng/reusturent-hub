/** Bootstrap admin accounts (Firebase Auth). */
export const ADMIN_UIDS = ['jJj6guIVEGWOu5P1yl3gedZv67v1']

export const ADMIN_EMAILS = ['superadmin@gmail.com', 'ywsf46191@gmail.com']

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function isAdminUid(uid) {
  return Boolean(uid && ADMIN_UIDS.includes(uid))
}

export function isAdminEmail(email) {
  return ADMIN_EMAILS.includes(normalizeEmail(email))
}

/** UID or email on the admin allowlist. */
export function isAdminAccount({ uid, email } = {}) {
  return isAdminUid(uid) || isAdminEmail(email)
}
