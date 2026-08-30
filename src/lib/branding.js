export const APP_NAME = 'Restaurant Hub'
export const APP_NAME_AR = 'هب المطاعم'
export const APP_URL =
  typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://restaurant-hub.web.app'

export const FIREBASE_EMAIL_TEMPLATE = {
  subject: `إعادة تعيين كلمة مرور ${APP_NAME}`,
  body: `مرحباً،

تلقينا طلباً لإعادة تعيين كلمة المرور لحسابك في %APP_NAME% (%EMAIL%).

اضغط على الرابط التالي لتعيين كلمة مرور جديدة:
%LINK%

بعد التغيير سيتم تحويلك إلى موقعنا:
${APP_URL}/login

إذا لم تطلب ذلك، تجاهل هذه الرسالة.

مع تحيات فريق ${APP_NAME}
${APP_URL}`,
}
