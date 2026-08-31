import kebabImg from '../assets/kebab.png'
import tikkaImg from '../assets/tikka.png'

export const CATEGORIES = [
  { id: 'all', name: 'الكل' },
  { id: 'eastern', name: 'أكل شرقي' },
  { id: 'western', name: 'أكل غربي' },
  { id: 'seafood', name: 'مأكولات بحرية' },
  { id: 'mixed', name: 'متنوع' },
]

export const MENU_CATEGORIES = [
  { id: 'grills', name: 'المشويات' },
  { id: 'main', name: 'الأطباق الرئيسية' },
  { id: 'appetizers', name: 'المقبلات' },
  { id: 'sides', name: 'الأطباق الجانبية' },
  { id: 'sandwiches', name: 'الساندويتشات' },
  { id: 'salads', name: 'السلطات' },
  { id: 'soups', name: 'الشوربات' },
  { id: 'seafood', name: 'مأكولات بحرية' },
  { id: 'breakfast', name: 'فطور' },
  { id: 'kids', name: 'وجبات أطفال' },
  { id: 'drinks', name: 'المشروبات' },
  { id: 'desserts', name: 'الحلويات' },
  { id: 'offers', name: 'عروض' },
]

export const RESTAURANTS = [
  {
    id: 'r1',
    name: 'مطعم الأصيل',
    category: 'أكل شرقي',
    categoryId: 'eastern',
    cuisineType: 'eastern',
    rating: 4.8,
    time: '30-45 دقيقة',
    fee: 10,
    minOrder: 50,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    paymentInfo: {
      enableTransfer: true,
      enableJawwal: true,
      enablePalPay: true,
      transfer: {
        accountName: 'مطعم الأصيل',
        phone: '0599001122',
        barcodeUrl: '',
      },
      jawwal: {
        accountName: 'مطعم الأصيل — جوال بي',
        phone: '0599001122',
        barcodeUrl: '',
      },
      palpay: {
        accountName: 'مطعم الأصيل — بال بي',
        phone: '0599001133',
        barcodeUrl: '',
      },
    },
  },
  {
    id: 'r2',
    name: 'مطعم التاج',
    category: 'أكل غربي',
    categoryId: 'western',
    cuisineType: 'western',
    rating: 4.6,
    time: '25-40 دقيقة',
    fee: 8,
    minOrder: 40,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80',
    paymentInfo: {
      enableTransfer: true,
      enableJawwal: false,
      enablePalPay: true,
      transfer: {
        accountName: 'مطعم التاج',
        phone: '0598112233',
        barcodeUrl: '',
      },
      jawwal: { accountName: '', phone: '', barcodeUrl: '' },
      palpay: {
        accountName: 'مطعم التاج — بال بي',
        phone: '0598112244',
        barcodeUrl: '',
      },
    },
  },
  {
    id: 'r3',
    name: 'مطعم ضيافة الشام',
    category: 'أكل شرقي',
    categoryId: 'eastern',
    cuisineType: 'eastern',
    rating: 4.7,
    time: '35-50 دقيقة',
    fee: 12,
    minOrder: 45,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
    paymentInfo: {
      enableTransfer: true,
      enableJawwal: true,
      enablePalPay: false,
      transfer: {
        accountName: 'ضيافة الشام',
        phone: '0599223344',
        barcodeUrl: '',
      },
      jawwal: {
        accountName: 'ضيافة الشام — جوال بي',
        phone: '0599223344',
        barcodeUrl: '',
      },
      palpay: { accountName: '', phone: '', barcodeUrl: '' },
    },
  },
  {
    id: 'r4',
    name: 'مطعم نسمة البحر',
    category: 'مأكولات بحرية',
    categoryId: 'seafood',
    cuisineType: 'seafood',
    rating: 4.9,
    time: '40-55 دقيقة',
    fee: 15,
    minOrder: 60,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&q=80',
    paymentInfo: {
      enableTransfer: true,
      enableJawwal: true,
      enablePalPay: true,
      transfer: {
        accountName: 'نسمة البحر',
        phone: '0599445566',
        barcodeUrl: '',
      },
      jawwal: {
        accountName: 'نسمة البحر — جوال بي',
        phone: '0599445566',
        barcodeUrl: '',
      },
      palpay: {
        accountName: 'نسمة البحر — بال بي',
        phone: '0599445577',
        barcodeUrl: '',
      },
    },
  },
]

export const MENU_ITEMS = [
  {
    id: 'm1',
    restaurantId: 'r1',
    categoryId: 'grills',
    name: 'دجاج مشوي كامل',
    description: 'دجاج طازج مشوي مع أعشاب وبهارات شرقية',
    price: 85,
    image: null,
  },
  {
    id: 'm2',
    restaurantId: 'r1',
    categoryId: 'grills',
    name: 'كباب مشكل',
    description: 'تشكيلة كباب لحم ودجاج مع خضار مشوية',
    price: 95,
    image: kebabImg,
  },
  {
    id: 'm3',
    restaurantId: 'r1',
    categoryId: 'grills',
    name: 'تكة لحم',
    description: 'لحم بقري طازج متبل ومشوي على الفحم',
    price: 110,
    image: tikkaImg,
  },
  {
    id: 'm4',
    restaurantId: 'r1',
    categoryId: 'sides',
    name: 'أرز بالخضار',
    description: 'أرز بسمتي مع خضار طازجة وزعفران',
    price: 25,
    image:
      'https://images.unsplash.com/photo-1516684669134-de6f7c973a2f?w=400&q=80',
  },
  {
    id: 'm5',
    restaurantId: 'r1',
    categoryId: 'sides',
    name: 'سلطة فتوش',
    description: 'خضار طازجة مع خبز مقرمش وصلصة رمان',
    price: 20,
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80',
  },
  {
    id: 'm6',
    restaurantId: 'r1',
    categoryId: 'sides',
    name: 'حمص بالطحينة',
    description: 'حمص ناعم مع زيت زيتون وطحينة',
    price: 18,
    image:
      'https://images.unsplash.com/photo-1625944230948-4ed4a4f9a07b?w=400&q=80',
  },
  {
    id: 'm7',
    restaurantId: 'r1',
    categoryId: 'drinks',
    name: 'عصير ليمون بالنعناع',
    description: 'عصير طازج منعش',
    price: 12,
    image:
      'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&q=80',
  },
  {
    id: 'm8',
    restaurantId: 'r1',
    categoryId: 'desserts',
    name: 'كنافة نابلسية',
    description: 'كنافة بالجبن مع قطر',
    price: 28,
    image:
      'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=400&q=80',
  },
  // مطعم التاج
  {
    id: 'm9',
    restaurantId: 'r2',
    categoryId: 'grills',
    name: 'برغر كلاسيك',
    description: 'لحم طازج مع جبن وخضار',
    price: 42,
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
  },
  {
    id: 'm10',
    restaurantId: 'r2',
    categoryId: 'grills',
    name: 'برغر دبل',
    description: 'قطعتان لحم مع صوص خاص',
    price: 55,
    image:
      'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400&q=80',
  },
  {
    id: 'm11',
    restaurantId: 'r2',
    categoryId: 'sides',
    name: 'بطاطس مقلية',
    description: 'بطاطس مقرمشة',
    price: 15,
    image:
      'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
  },
  {
    id: 'm12',
    restaurantId: 'r2',
    categoryId: 'drinks',
    name: 'كولا',
    description: 'مشروب غازي بارد',
    price: 8,
    image:
      'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&q=80',
  },
  // مطعم ضيافة الشام
  {
    id: 'm13',
    restaurantId: 'r3',
    categoryId: 'grills',
    name: 'بيتزا مارغريتا',
    description: 'صلصة طماطم وجبن موزاريلا',
    price: 48,
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&q=80',
  },
  {
    id: 'm14',
    restaurantId: 'r3',
    categoryId: 'grills',
    name: 'بيتزا خضار',
    description: 'خضار مشكلة مع جبن',
    price: 52,
    image:
      'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&q=80',
  },
  {
    id: 'm15',
    restaurantId: 'r3',
    categoryId: 'sides',
    name: 'ثوم بالزيت',
    description: 'خبز ثوم طازج',
    price: 14,
    image:
      'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=400&q=80',
  },
  {
    id: 'm16',
    restaurantId: 'r3',
    categoryId: 'drinks',
    name: 'عصير برتقال',
    description: 'عصير طازج',
    price: 12,
    image:
      'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80',
  },
  // مطعم نسمة البحر
  {
    id: 'm17',
    restaurantId: 'r4',
    categoryId: 'grills',
    name: 'سوشي رول',
    description: 'رول سلمون وأفوكادو',
    price: 65,
    image:
      'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&q=80',
  },
  {
    id: 'm18',
    restaurantId: 'r4',
    categoryId: 'grills',
    name: 'نغيري سلمون',
    description: 'قطع سلمون طازج على أرز',
    price: 70,
    image:
      'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=400&q=80',
  },
  {
    id: 'm19',
    restaurantId: 'r4',
    categoryId: 'sides',
    name: 'إيدامامي',
    description: 'فول الصويا المملح',
    price: 18,
    image:
      'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80',
  },
  {
    id: 'm20',
    restaurantId: 'r4',
    categoryId: 'drinks',
    name: 'شاي أخضر',
    description: 'شاي ياباني ساخن',
    price: 10,
    image:
      'https://images.unsplash.com/photo-1564890369471-c4ca023f9af4?w=400&q=80',
  },
]

export const ORDERS = [
  {
    id: 'ORD-2841',
    restaurant: 'مطعم الأصيل',
    date: '5 يوليو 2026',
    items: 'دجاج مشوي، أرز بالخضار',
    total: 175,
    status: 'delivered',
  },
  {
    id: 'ORD-2790',
    restaurant: 'برغر برايم',
    date: '2 يوليو 2026',
    items: 'برغر كلاسيك، بطاطس',
    total: 92,
    status: 'canceled',
  },
  {
    id: 'ORD-3041',
    restaurant: 'مطعم الأصيل',
    date: 'اليوم',
    items: 'كباب مشكل، سلطة فتوش',
    total: 232,
    status: 'delivering',
    customer: 'سارة العتيبي',
    address: 'حي النزهة، شارع الأمير محمد',
    distance: '3.2 كم',
    driver: 'محمد أحمد',
  },
]

export const NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'تم تسليم طلبك',
    body: 'تم تسليم الطلب ORD-2841 بنجاح',
    time: 'منذ ساعتين',
    type: 'success',
    unread: true,
  },
  {
    id: 'n2',
    title: 'عرض خاص لك!',
    body: 'خصم 30% في مطعم الأصيل',
    time: 'منذ 5 ساعات',
    type: 'offer',
    unread: true,
  },
  {
    id: 'n3',
    title: 'السائق في الطريق',
    body: 'السائق محمد أحمد يصل خلال 12 دقيقة',
    time: 'أمس',
    type: 'delivery',
    unread: false,
  },
  {
    id: 'n4',
    title: 'تحديث التطبيق',
    body: 'إصدار جديد بمزايا محسّنة',
    time: 'أمس',
    type: 'info',
    unread: false,
  },
  {
    id: 'n5',
    title: 'توصيل مجاني',
    body: 'توصيل مجاني من الصيدليات طوال الأسبوع',
    time: 'الخميس',
    type: 'offer',
    unread: false,
  },
]

export const DRIVERS = [
  {
    id: 'd1',
    name: 'محمد أحمد القحطاني',
    phone: '0501112233',
    rating: 4.9,
    area: 'العليا',
    deliveries: 8,
    status: 'active',
  },
  {
    id: 'd2',
    name: 'سعد عمر العمري',
    phone: '0502223344',
    rating: 4.7,
    area: 'النزهة',
    deliveries: 5,
    status: 'busy',
  },
  {
    id: 'd3',
    name: 'عمر علي الشمري',
    phone: '0503334455',
    rating: 4.8,
    area: 'السليمانية',
    deliveries: 0,
    status: 'unavailable',
  },
  {
    id: 'd4',
    name: 'خالد سالم الحربي',
    phone: '0504445566',
    rating: 4.6,
    area: 'الملقا',
    deliveries: 12,
    status: 'active',
  },
  {
    id: 'd5',
    name: 'عبدالله فهد الدوسري',
    phone: '0505556677',
    rating: 4.8,
    area: 'الروضة',
    deliveries: 6,
    status: 'active',
  },
]

export const SUBSCRIPTIONS = [
  {
    id: 's1',
    name: 'مطعم الأصيل',
    type: 'مطعم',
    renew: '1 فبراير',
    status: 'active',
  },
  {
    id: 's2',
    name: 'برغر برايم',
    type: 'مطعم',
    renew: '15 يناير',
    status: 'ended',
  },
  {
    id: 's3',
    name: 'شركة توصيل سريع',
    type: 'دليفري',
    renew: '20 مارس',
    status: 'active',
  },
  {
    id: 's4',
    name: 'دليفري الخليج',
    type: 'دليفري',
    renew: '5 ديسمبر',
    status: 'ended',
  },
]

export const MALL_CATEGORIES = [
  { id: 'all', name: 'الكل' },
]

export const MALL_SHOP_CATEGORIES = [
  { id: 'fashion', name: 'أزياء' },
  { id: 'accessories', name: 'إكسسوارات' },
  { id: 'offers', name: 'عروض' },
  { id: 'new', name: 'وصل حديثاً' },
]

export const MALLS = [
  {
    id: 'mall1',
    name: 'مول النخيل',
    category: 'مول تجاري',
    categoryId: 'fashion',
    rating: 4.7,
    time: '40-60 دقيقة',
    fee: 15,
    minOrder: 80,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?w=800&q=80',
  },
  {
    id: 'mall2',
    name: 'مول الواحة',
    category: 'مول تجاري',
    categoryId: 'tools',
    rating: 4.5,
    time: '45-70 دقيقة',
    fee: 18,
    minOrder: 100,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1481437156560-3205f6a55735?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1481437156560-3205f6a55735?w=800&q=80',
  },
  {
    id: 'mall3',
    name: 'مول الغاليريا',
    category: 'مول تجاري',
    categoryId: 'perfumes',
    rating: 4.8,
    time: '35-55 دقيقة',
    fee: 12,
    minOrder: 60,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80',
  },
  {
    id: 'mall4',
    name: 'مول الربيع',
    category: 'مول تجاري',
    categoryId: 'veterinary',
    rating: 4.4,
    time: '50-75 دقيقة',
    fee: 20,
    minOrder: 120,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1567958451986-2de427a3a0a0?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1567958451986-2de427a3a0a0?w=800&q=80',
  },
]

export const STORE_CATEGORIES = [
  { id: 'all', name: 'الكل' },
]

export const STORE_SHOP_CATEGORIES = [
  { id: 'essentials', name: 'أساسيات' },
  { id: 'fresh', name: 'طازج' },
  { id: 'drinks', name: 'مشروبات' },
  { id: 'health', name: 'صحة وعناية' },
  { id: 'offers', name: 'عروض' },
]

export const STORES = [
  {
    id: 's1',
    name: 'سوبرماركت النور',
    category: 'متجر',
    categoryId: 'grocery',
    rating: 4.6,
    time: '20-35 دقيقة',
    fee: 7,
    minOrder: 30,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=800&q=80',
  },
  {
    id: 's2',
    name: 'سوق الخير',
    category: 'متجر',
    categoryId: 'vegetables',
    rating: 4.9,
    time: '15-25 دقيقة',
    fee: 5,
    minOrder: 25,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
  },
  {
    id: 's3',
    name: 'متجر البيت',
    category: 'متجر',
    categoryId: 'bakery',
    rating: 4.7,
    time: '20-30 دقيقة',
    fee: 6,
    minOrder: 20,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80',
  },
  {
    id: 's4',
    name: 'متجر الوفاء',
    category: 'متجر',
    categoryId: 'drinks',
    rating: 4.5,
    time: '15-30 دقيقة',
    fee: 5,
    minOrder: 15,
    badge: null,
    logoUrl:
      'https://images.unsplash.com/photo-1578911373434-0cb395d2cbfb?w=400&q=80',
    image:
      'https://images.unsplash.com/photo-1578911373434-0cb395d2cbfb?w=800&q=80',
  },
]

export const STORE_ITEMS = [
  {
    id: 'si1',
    storeId: 's1',
    categoryId: 'essentials',
    name: 'أرز بسمتي 5 كغ',
    description: 'أرز بسمتي فاخر',
    price: 45,
    image:
      'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80',
  },
  {
    id: 'si2',
    storeId: 's1',
    categoryId: 'essentials',
    name: 'زيت زيتون 1 لتر',
    description: 'زيت زيتون بكر ممتاز',
    price: 38,
    image:
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80',
  },
  {
    id: 'si3',
    storeId: 's1',
    categoryId: 'fresh',
    name: 'خضار مشكّلة',
    description: 'تشكيلة خضار طازجة يومياً',
    price: 22,
    image:
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80',
  },
  {
    id: 'si4',
    storeId: 's1',
    categoryId: 'drinks',
    name: 'مياه معدنية 12 حبة',
    description: 'عبوة عائلية',
    price: 18,
    image:
      'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=400&q=80',
  },
  {
    id: 'si5',
    storeId: 's2',
    categoryId: 'fresh',
    name: 'طماطم طازجة 1 كغ',
    description: 'خضار يومية من السوق المحلي',
    price: 12,
    image:
      'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  },
  {
    id: 'si6',
    storeId: 's2',
    categoryId: 'fresh',
    name: 'خيار طازج 1 كغ',
    description: 'منتج طازج مناسب للسلطات',
    price: 9,
    image:
      'https://images.unsplash.com/photo-1584483766112-4aecaa43363e?w=400&q=80',
  },
  {
    id: 'si7',
    storeId: 's3',
    categoryId: 'fresh',
    name: 'خبز عربي طازج',
    description: 'ربطة خبز ساخنة من الفرن',
    price: 5,
    image:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
  },
  {
    id: 'si8',
    storeId: 's3',
    categoryId: 'offers',
    name: 'كرواسون فرنسي 6 حبات',
    description: 'عرض الصباح',
    price: 18,
    image:
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=80',
  },
]

export const MALL_ITEMS = [
  {
    id: 'mi1',
    mallId: 'mall1',
    categoryId: 'fashion',
    name: 'قميص كاجوال',
    description: 'قميص قطني أنيق بقصة عصرية',
    price: 129,
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80',
  },
  {
    id: 'mi2',
    mallId: 'mall1',
    categoryId: 'fashion',
    name: 'حذاء رياضي',
    description: 'مريح وخفيف للاستخدام اليومي',
    price: 249,
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',
  },
  {
    id: 'mi3',
    mallId: 'mall1',
    categoryId: 'accessories',
    name: 'حقيبة يد',
    description: 'حقيبة جلدية عملية وأنيقة',
    price: 189,
    image:
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80',
  },
  {
    id: 'mi4',
    mallId: 'mall1',
    categoryId: 'offers',
    name: 'باك تيشيرت 2x1',
    description: 'عرض خاص على تيشيرتات متنوعة',
    price: 99,
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80',
  },
  {
    id: 'mi5',
    mallId: 'mall2',
    categoryId: 'fashion',
    name: 'سماعات لاسلكية',
    description: 'صوت نقي وعمر بطارية طويل',
    price: 320,
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80',
  },
  {
    id: 'mi6',
    mallId: 'mall3',
    categoryId: 'fashion',
    name: 'عطر فاخر',
    description: 'عبوة 100 مل برائحة منعشة',
    price: 275,
    image:
      'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&q=80',
  },
]

export const ROLES = {
  customer: { label: 'عميل', path: '/app' },
  restaurant: { label: 'مطعم', path: '/restaurant' },
  mall: { label: 'مول', path: '/restaurant' },
  store: { label: 'متجر', path: '/restaurant' },
  delivery: { label: 'دليفري', path: '/delivery' },
  admin: { label: 'مدير', path: '/admin' },
}
