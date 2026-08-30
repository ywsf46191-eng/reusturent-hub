const ACCOUNTS_KEY = 'rh_accounts'

const SEED = [
  {
    uid: 'seed-admin',
    name: 'Super Admin',
    email: 'superadmin@gmail.com',
    password: 'Super12345_@',
    phone: '0500000000',
    role: 'admin',
    region: 'الرياض',
    subRegion: '',
    address: '',
    createdAt: new Date().toISOString(),
  },
  {
    uid: 'seed-customer',
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    password: '123456',
    phone: '0501234567',
    role: 'customer',
    region: 'الرياض',
    subRegion: 'النزهة',
    address: 'شارع الأمير محمد',
    wallet: 850,
    rating: 4.8,
    createdAt: new Date().toISOString(),
  },
]

function readAll() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(SEED))
      return [...SEED]
    }
    return JSON.parse(raw)
  } catch {
    return [...SEED]
  }
}

function writeAll(list) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
}

export function listAccounts() {
  return readAll().map(({ password, ...rest }) => rest)
}

export function findAccount(email, password) {
  const normalized = email.trim().toLowerCase()
  return readAll().find(
    (a) => a.email.toLowerCase() === normalized && a.password === password
  )
}

export function emailExists(email) {
  const normalized = email.trim().toLowerCase()
  return readAll().some((a) => a.email.toLowerCase() === normalized)
}

export function saveAccount(account) {
  const list = readAll()
  if (list.some((a) => a.email.toLowerCase() === account.email.toLowerCase())) {
    throw new Error('هذا الإيميل مستخدم مسبقاً')
  }
  list.push(account)
  writeAll(list)
  return account
}

export function removeAccount(uid) {
  writeAll(readAll().filter((a) => a.uid !== uid))
}

export function publicProfile(account) {
  if (!account) return null
  const { password, ...profile } = account
  return profile
}
