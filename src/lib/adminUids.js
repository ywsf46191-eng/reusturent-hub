/** Bootstrap admin UIDs (Firebase Auth). */
export const ADMIN_UIDS = ['ndUMQC6q5DMiNtL0QPz2TA5iRmu2']

export function isAdminUid(uid) {
  return Boolean(uid && ADMIN_UIDS.includes(uid))
}
