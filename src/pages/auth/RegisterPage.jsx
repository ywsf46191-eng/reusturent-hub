
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [accountType, setAccountType] = useState(null)

  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    region: '',
    subRegion: '',
    address: '',
  })

  const inputTypes = {
  email: 'email',
  phone: 'tel',
  password: 'password',
}
  const [vendor, setVendor] = useState({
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
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)


  const setCustomerField = (key) => (e) => {
    setCustomer((prev) => ({
      ...prev,
      [key]: e.target.value,
    }))
  }


  const setVendorField = (key) => (e) => {
    setVendor((prev) => ({
      ...prev,
      [key]: e.target.value,
    }))
  }


  const onSubmit = async (e) => {
    e.preventDefault()

    setError('')


    const data =
      accountType === 'customer'
        ? customer
        : vendor


    if (data.password !== data.confirmPassword) {
      setError('كلمتا المرور غير متطابقتين')
      return
    }


    setLoading(true)

    try {

      if (accountType === 'customer') {
        await register(customer)
      } else {
        await register(vendor)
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
          <h1>Register</h1>
          <h2> إنشاء حساب جديد </h2>
          {accountType && (
            <button
              type="button"
              className="change-type mb-4"
              onClick={() => setAccountType(null)}
            >
              → تغيير نوع الحساب
            </button>
          )}
          {!accountType && (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div
                onClick={() => setAccountType('customer')}
                className="cursor-pointer rounded-2xl border border-white/40 bg-white/5 p-6 text-center transition-all duration-300 hover:border-white hover:bg-white/10 hover:scale-[1.02]"
              >
                <div className="mb-3 text-4xl">
                  👤
                </div>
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
                <div className="mb-3 text-4xl">
                  🏪
                </div>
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
                ['name','الاسم'],
                ['email','الإيميل'],
                ['phone','رقم الهاتف'],
                ['password','كلمة المرور'],
                ['confirmPassword','تأكيد كلمة المرور'],
                ['region','المنطقة'],
                ['subRegion','المنطقة الفرعية'],
                ['address','العنوان بالتفصيل'],
              ].map(([key,label]) => (
                <div className="field" key={key}>
                  <label>
                    {label}
                  </label>
                  <input
                     type={
                        key === 'password' || key === 'confirmPassword'
                        ? 'password'
                        : key === 'email'? 'email'                      
                        : key === 'phone'? 'tel'                       
                        : 'text'
                         }
                        />
                </div>
              ))}

            </>
          )}

          {accountType === 'vendor' && (
            <>
              {[
                ['ownerName','اسم صاحب النشاط'],
                ['storeName','اسم المطعم / المول'],
                ['storeType','نوع النشاط'],
                ['email','الإيميل'],
                ['phone','رقم الهاتف'],
                ['password','كلمة المرور'],
                ['confirmPassword','تأكيد كلمة المرور'],
                ['region','المنطقة'],
                ['subRegion','المنطقة الفرعية'],
                ['address','عنوان النشاط بالتفصيل'],
              ].map(([key,label]) => (

                <div className="field" key={key}>
                  <label>
                    {label}
                  </label>
                  {
                    key === 'storeType'
                    ?
                    <select
                      value={vendor[key]}
                      onChange={setVendorField(key)}
                      required
                    >
                      <option value="">
                        اختر نوع النشاط
                      </option>

                      <option value="restaurant">
                        مطعم
                      </option>

                      <option value="mall">
                        مول
                      </option>

                    </select>
                    :
                    <input
                      type={
                        key === 'password' ||
                        key === 'confirmPassword'
                        ? 'password'
                        : 'text'
                      }
                      value={vendor[key]}
                      onChange={setVendorField(key)}
                      required
                    />
                  }
                </div>
              ))}
            </>

          )}
          {error && (
            <p style={{color:'#fca5a5'}}>
              {error}
            </p>
          )}
          {accountType && (
            <button
              className="auth-btn"
              disabled={loading}
            >

              {
                loading
                ? 'جارٍ الإنشاء...'
                : 'إنشاء الحساب'
              }
            </button>
          )}
          <div className="or">
            OR
          </div>
          <div className="socials">
            <span
              className="social"
              style={{color:'#ea4335'}}
            >
              G
            </span>
            <span
              className="social"
              style={{color:'#1877f2'}}
            >
              f
            </span>
            <span className="social">
              
            </span>
          </div>
          <p className="auth-footer">  Already have an Account?{' '}
            <Link to="/login">
              Log In
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}