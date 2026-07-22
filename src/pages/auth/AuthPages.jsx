import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pathForRole, useAuth } from '../../context/AuthContext'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('ahmed@example.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
  e.preventDefault()

  setError('')
  setLoading(true)

  try {
    if (accountType === 'customer') {
      await register(customerForm)
    } else {
      await register(vendorForm)
    }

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
          <h1>Welcome Back!</h1>
          <h2>To RestaurantHub</h2>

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
          <p className="auth-footer" style={{ fontSize: 13, opacity: 0.75 }}>
            التسجيل متاح للعملاء فقط. حسابات المطاعم والدليفري ينشئها المدير.
          </p>
        </form>
      </div>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [accountType, setAccountType] = useState(null)
  // const [form, setForm] = useState({
  //   name: '',
  //   email: '',
  //   phone: '',
  //   password: '',
  //   region: '',
  //   subRegion: '',
  //   address: '',
  // })
  const customerForm = {
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    region: '',
    subRegion: '',
    address: '',
  }
  const vendorForm = {
    ownerName: '',
    storeName: '',
    storeType: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    region: '',
    subRegion: '',
    address: '',
  }
  const [customer, setCustomer] = useState(customerForm)
  const [vendor, setVendor] = useState(vendorForm)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
const setCustomerField = (key) => (e) =>
  setCustomer((prev) => ({
    ...prev,
    [key]: e.target.value,
  }))

const setVendorField = (key) => (e) =>
  setVendor((prev) => ({
    ...prev,
    [key]: e.target.value,
  }))

  const setCustomer = (key) => (e) =>
  setCustomerForm((prev) => ({
    ...prev,
    [key]: e.target.value,
  }))

const setVendor = (key) => (e) =>
  setVendorForm((prev) => ({
    ...prev,
    [key]: e.target.value,
  }))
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
          <h2>إنشاء حساب  جديد</h2>
          {accountType && (
            <button
              type="button"
              className=" change-type  mb-4"
              onClick={() => setAccountType(null)}
            >
             → تغيير نوع الحساب 
            </button>
)}

{accountType === null && (
  <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
    <div
      onClick={() => setAccountType('customer')}
      className="cursor-pointer rounded-2xl border border-white/40 bg-white/5 p-6 text-center transition-all duration-300 hover:border-white hover:bg-white/10 hover:scale-[1.02]"
    >
      <div className="mb-3 text-4xl">👤</div>

      <h3 className="text-xl font-semibold text-white">
        مستخدم
      </h3>

      <p className="mt-2 text-sm text-gray-300">
        اطلب من المطاعم والمولات بكل سهولة.
      </p>
    </div>

    <div
      onClick={() => setAccountType('vendor')}
      className="cursor-pointer rounded-2xl border border-white/40 bg-white/5 p-6 text-center transition-all duration-300 hover:border-white hover:bg-white/10 hover:scale-[1.02]"
    >
      <div className="mb-3 text-4xl">🏪</div>

      <h3 className="text-xl font-semibold text-white">
        صاحب مطعم / مول
      </h3>

      <p className="mt-2 text-sm text-gray-300">
        اعرض منتجاتك واستقبل الطلبات.
      </p>
    </div>
  </div>
)}
{accountType === 'customer' && (
  <>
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
                value={customerForm[key]}
                onChange={setCustomerField(key)}
                required
              />
            </div>
          ))}
 </>
)}

{accountType === 'vendor' && (
  <>
    {[
      ['ownerName', 'اسم صاحب النشاط'],
      ['storeName', 'اسم المطعم / المول'],
      ['storeType', 'نوع النشاط (مطعم / مول)'],
      ['email', 'الإيميل'],
      ['phone', 'رقم الهاتف'],
      ['password', 'كلمة المرور'],
      ['region', 'المنطقة'],
      ['subRegion', 'المنطقة الفرعية'],
      ['address', 'عنوان النشاط بالتفصيل'],
    ].map(([key, label]) => (
      <div className="field" key={key}>
        <label>{label}</label>

        {key === 'storeType' ? (
          <select
            value={vendorForm[key] || ''}
            onChange={setVendorField(key)}
            required
          >
            <option value="">اختر نوع النشاط</option>
            <option value="restaurant">مطعم</option>
            <option value="mall">مول</option>
          </select>
        ) : (
          <input
            type={key === 'password' ? 'password' : 'text'}
           value={vendor[key]}
           onChange={setVendor(key)}
            required
          />
        )}
      </div>
    ))}
  </>
)}






          {error && <p style={{ color: '#fca5a5' }}>{error}</p>}

          {accountType && (
  <button className="auth-btn" disabled={loading}>
    {loading ? 'جارٍ الإنشاء...' : 'إنشاء الحساب'}
  </button>
)}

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
