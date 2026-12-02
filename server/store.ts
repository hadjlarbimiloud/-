import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Customer,
  EquipmentItem,
  MaintenanceRecord,
  PaymentMethod,
  RentalContract,
  ShopDatabase,
  ShopSettings,
} from '../src/types/rental.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'shop-db.json');

function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDate(baseISO: string, offsetDays: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return dt.toISOString().slice(0, 10);
}

export function createSeedDatabase(): ShopDatabase {
  const today = todayISO();
  const settings: ShopSettings = {
    shopName: 'مؤسسة البنيان لكراء معدات البناء',
    ownerName: 'أمين بن عمر',
    phone: '0550 42 18 90',
    address: 'المنطقة الصناعية، شارع الورشات رقم 14',
    currency: 'د.ج',
    termsText:
      'يلتزم المستأجر بإرجاع المعدات نظيفة وفي حالة عمل سليمة في الموعد المحدد. أي تأخير يُحتسب بأجرة يومية إضافية، وتُقتطع تكلفة الأعطال الناتجة عن سوء الاستعمال من مبلغ الكفالة.',
    theme: 'light',
  };

  const equipment: EquipmentItem[] = [
    {
      id: 'eq-1',
      code: 'EQ-101',
      name: 'خلاطة إسمنت كهربائية 350 لتر',
      category: 'الخرسانة والخلط',
      totalQty: 6,
      maintenanceQty: 1,
      dailyRate: 2500,
      weeklyRate: 15000,
      depositPerUnit: 15000,
      imageUrl: '/src/assets/images/equip_concrete_mixer_1796235557375.jpg',
      notes: 'محرك 220V مع عجلات نقل ثقيلة',
      createdAt: shiftDate(today, -90),
    },
    {
      id: 'eq-2',
      code: 'EQ-102',
      name: 'مطرقة تكسير ثقيلة 1700 واط (هيلتي)',
      category: 'التكسير والحفر',
      totalQty: 8,
      maintenanceQty: 0,
      dailyRate: 1800,
      weeklyRate: 10500,
      depositPerUnit: 10000,
      imageUrl: '/src/assets/images/equip_jackhammer_drill_1796235558630.jpg',
      notes: 'تُسلم مع إزميلين مسطح ومدبب وحقيبة معدنية',
      createdAt: shiftDate(today, -85),
    },
    {
      id: 'eq-3',
      code: 'EQ-103',
      name: 'مولد كهربائي ديزل 8.5 كيلوواط',
      category: 'الطاقة والهواء',
      totalQty: 4,
      maintenanceQty: 0,
      dailyRate: 4500,
      weeklyRate: 27000,
      depositPerUnit: 30000,
      imageUrl: '/src/assets/images/equip_power_generator_1796235557459.jpg',
      notes: 'تشغيل بالمفتاح، خزان 25 لتر',
      createdAt: shiftDate(today, -70),
    },
    {
      id: 'eq-4',
      code: 'EQ-104',
      name: 'دكّاكة تربة هزازة 90 كغ',
      category: 'الضغط والتمهيد',
      totalQty: 3,
      maintenanceQty: 0,
      dailyRate: 3200,
      weeklyRate: 19000,
      depositPerUnit: 20000,
      imageUrl: '/src/assets/images/equip_plate_compactor_1796235560008.jpg',
      notes: 'محرك بنزين رباعي الأشواط مع خزان ماء',
      createdAt: shiftDate(today, -60),
    },
    {
      id: 'eq-5',
      code: 'EQ-105',
      name: 'برج سقالة معدني متحرك 4 أمتار',
      category: 'السقالات والرفع',
      totalQty: 14,
      maintenanceQty: 0,
      dailyRate: 900,
      weeklyRate: 5400,
      depositPerUnit: 5000,
      imageUrl: '/src/assets/images/equip_scaffolding_tower_1796235557165.jpg',
      notes: 'مزود بعجلات قفل ومنصة ألمنيوم مضادة للانزلاق',
      createdAt: shiftDate(today, -55),
    },
    {
      id: 'eq-6',
      code: 'EQ-106',
      name: 'هزاز خرسانة بإبرة 4 أمتار',
      category: 'الخرسانة والخلط',
      totalQty: 5,
      maintenanceQty: 0,
      dailyRate: 1400,
      weeklyRate: 8000,
      depositPerUnit: 8000,
      notes: 'قطر الإبرة 45 مم',
      createdAt: shiftDate(today, -40),
    },
    {
      id: 'eq-7',
      code: 'EQ-107',
      name: 'قاطعة بلاط ورخام بالماء 120 سم',
      category: 'أدوات القياس والتشطيب',
      totalQty: 4,
      maintenanceQty: 0,
      dailyRate: 2200,
      weeklyRate: 13000,
      depositPerUnit: 12000,
      notes: 'توجيه ليزر ومضخة تبريد مدمجة',
      createdAt: shiftDate(today, -30),
    },
    {
      id: 'eq-8',
      code: 'EQ-108',
      name: 'دعامات سقف حديدية تلسكوبية (إيتي)',
      category: 'السقالات والرفع',
      totalQty: 120,
      maintenanceQty: 0,
      dailyRate: 80,
      weeklyRate: 480,
      depositPerUnit: 400,
      notes: 'الارتفاع القابل للتعديل من 2.1م إلى 3.8م',
      createdAt: shiftDate(today, -25),
    },
  ];

  const customers: Customer[] = [
    {
      id: 'cust-1',
      name: 'عبد القادر مزيان',
      company: 'مقاولة مزيان للأشغال الكبرى',
      phone: '0661 23 45 67',
      nationalId: '109840215512',
      address: 'حي الياسمين، المنطقة الشرقية',
      type: 'contractor',
      notes: 'زبون دائم — يسدد عادة عند إرجاع المعدات',
      createdAt: shiftDate(today, -80),
    },
    {
      id: 'cust-2',
      name: 'ياسين بلحاج',
      company: 'شركة النور للتهيئة والبناء',
      phone: '0770 88 12 34',
      nationalId: '108711340922',
      address: 'طريق الميناء، تجزئة 8',
      type: 'contractor',
      notes: 'يفضل التوصيل الصباحي للورشات',
      createdAt: shiftDate(today, -65),
    },
    {
      id: 'cust-3',
      name: 'سمير قاسمي',
      phone: '0554 91 02 77',
      nationalId: '109234561108',
      address: 'حي السلام، عمارة ب',
      type: 'individual',
      notes: 'ترميم منزل عائلي',
      createdAt: shiftDate(today, -20),
    },
    {
      id: 'cust-4',
      name: 'كريم بوزيد',
      company: 'مؤسسة بوزيد للخرسانة المسلحة',
      phone: '0662 74 55 19',
      nationalId: '108500192833',
      address: 'القطب الحضري الجديد',
      type: 'contractor',
      createdAt: shiftDate(today, -15),
    },
  ];

  const contracts: RentalContract[] = [
    {
      id: 'ctr-1',
      contractNumber: 'CR-2026-0104',
      customerId: 'cust-1',
      customerName: 'عبد القادر مزيان',
      customerPhone: '0661 23 45 67',
      siteAddress: 'ورشة فيلا حي الياسمين - قطعة 12',
      startDate: shiftDate(today, -5),
      expectedReturnDate: shiftDate(today, -1),
      items: [
        {
          equipmentId: 'eq-1',
          equipmentName: 'خلاطة إسمنت كهربائية 350 لتر',
          quantity: 1,
          returnedQty: 0,
          dailyRate: 2500,
          depositPerUnit: 15000,
        },
        {
          equipmentId: 'eq-8',
          equipmentName: 'دعامات سقف حديدية تلسكوبية (إيتي)',
          quantity: 40,
          returnedQty: 0,
          dailyRate: 80,
          depositPerUnit: 400,
        },
      ],
      deliveryFee: 2000,
      discount: 0,
      damageFee: 0,
      depositAmount: 25000,
      depositDocument: 'بطاقة التعريف الوطنية',
      depositStatus: 'held',
      payments: [
        {
          id: 'pay-1',
          amount: 15000,
          method: 'نقدي',
          date: shiftDate(today, -5),
          note: 'تسبيق عند خروج المعدات',
        },
      ],
      status: 'active',
      notes: 'التسليم تم صباحاً مع شاحنة المحل',
      createdAt: shiftDate(today, -5),
    },
    {
      id: 'ctr-2',
      contractNumber: 'CR-2026-0105',
      customerId: 'cust-2',
      customerName: 'ياسين بلحاج',
      customerPhone: '0770 88 12 34',
      siteAddress: 'مشروع عمارة النور - طريق الميناء',
      startDate: shiftDate(today, -3),
      expectedReturnDate: today,
      items: [
        {
          equipmentId: 'eq-3',
          equipmentName: 'مولد كهربائي ديزل 8.5 كيلوواط',
          quantity: 1,
          returnedQty: 0,
          dailyRate: 4500,
          depositPerUnit: 30000,
        },
        {
          equipmentId: 'eq-2',
          equipmentName: 'مطرقة تكسير ثقيلة 1700 واط (هيلتي)',
          quantity: 2,
          returnedQty: 0,
          dailyRate: 1800,
          depositPerUnit: 10000,
        },
      ],
      deliveryFee: 1500,
      discount: 0,
      damageFee: 0,
      depositAmount: 40000,
      depositDocument: 'صك ضمان',
      depositStatus: 'held',
      payments: [
        {
          id: 'pay-2',
          amount: 10000,
          method: 'نقدي',
          date: shiftDate(today, -3),
          note: 'دفعة أولى',
        },
      ],
      status: 'active',
      notes: 'الاتصال بالزبون قبل الساعة 16:00 لتأكيد الإرجاع اليوم',
      createdAt: shiftDate(today, -3),
    },
    {
      id: 'ctr-3',
      contractNumber: 'CR-2026-0106',
      customerId: 'cust-4',
      customerName: 'كريم بوزيد',
      customerPhone: '0662 74 55 19',
      siteAddress: 'القطب الحضري الجديد - مشروع المدرسة',
      startDate: shiftDate(today, -1),
      expectedReturnDate: shiftDate(today, 4),
      items: [
        {
          equipmentId: 'eq-5',
          equipmentName: 'برج سقالة معدني متحرك 4 أمتار',
          quantity: 4,
          returnedQty: 0,
          dailyRate: 900,
          depositPerUnit: 5000,
        },
        {
          equipmentId: 'eq-4',
          equipmentName: 'دكّاكة تربة هزازة 90 كغ',
          quantity: 1,
          returnedQty: 0,
          dailyRate: 3200,
          depositPerUnit: 20000,
        },
      ],
      deliveryFee: 2500,
      discount: 1000,
      damageFee: 0,
      depositAmount: 35000,
      depositDocument: 'رخصة السياقة',
      depositStatus: 'held',
      payments: [
        {
          id: 'pay-3',
          amount: 20000,
          method: 'تحويل بنكي',
          date: shiftDate(today, -1),
          note: 'تسبيق تحويل بريدي/بنكي',
        },
      ],
      status: 'active',
      createdAt: shiftDate(today, -1),
    },
    {
      id: 'ctr-4',
      contractNumber: 'CR-2026-0101',
      customerId: 'cust-3',
      customerName: 'سمير قاسمي',
      customerPhone: '0554 91 02 77',
      siteAddress: 'حي السلام، عمارة ب',
      startDate: shiftDate(today, -9),
      expectedReturnDate: shiftDate(today, -6),
      actualReturnDate: shiftDate(today, -6),
      billedDaysOverride: 3,
      items: [
        {
          equipmentId: 'eq-7',
          equipmentName: 'قاطعة بلاط ورخام بالماء 120 سم',
          quantity: 1,
          returnedQty: 1,
          dailyRate: 2200,
          depositPerUnit: 12000,
          conditionOnReturn: 'سليمة ونظيفة',
        },
      ],
      deliveryFee: 0,
      discount: 0,
      damageFee: 0,
      depositAmount: 12000,
      depositDocument: 'بطاقة التعريف الوطنية',
      depositStatus: 'returned',
      payments: [
        {
          id: 'pay-4',
          amount: 6600,
          method: 'نقدي',
          date: shiftDate(today, -6),
          note: 'تصفية الحساب كاملة عند الإرجاع',
        },
      ],
      status: 'completed',
      createdAt: shiftDate(today, -9),
    },
  ];

  const maintenance: MaintenanceRecord[] = [
    {
      id: 'mnt-1',
      equipmentId: 'eq-1',
      equipmentName: 'خلاطة إسمنت كهربائية 350 لتر',
      quantity: 1,
      issue: 'تبديل سير المحرك وتشحيم الترس الرئيسي',
      cost: 4200,
      startDate: shiftDate(today, -2),
      status: 'open',
      technician: 'ورشة السعيد للميكانيك',
    },
  ];

  return {
    settings,
    equipment,
    customers,
    contracts,
    maintenance,
  };
}

export function createEmptyDatabase(currentSettings?: ShopSettings): ShopDatabase {
  return {
    settings: currentSettings ?? {
      shopName: 'محل كراء معدات البناء',
      ownerName: '',
      phone: '',
      address: '',
      currency: 'د.ج',
      termsText:
        'يلتزم المستأجر بإرجاع المعدات نظيفة وفي حالة عمل سليمة في الموعد المحدد.',
      theme: 'light',
    },
    equipment: [],
    customers: [],
    contracts: [],
    maintenance: [],
  };
}

export function readDatabase(): ShopDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDatabase(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw) as ShopDatabase;
}

export function writeDatabase(db: ShopDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function computeRentedQty(db: ShopDatabase, equipmentId: string): number {
  let rented = 0;
  for (const contract of db.contracts) {
    if (contract.status === 'completed') continue;
    for (const item of contract.items) {
      if (item.equipmentId === equipmentId) {
        rented += Math.max(0, item.quantity - item.returnedQty);
      }
    }
  }
  return rented;
}

export function nextContractNumber(db: ShopDatabase): string {
  const year = new Date().getFullYear();
  let maxSeq = 100;
  for (const c of db.contracts) {
    const match = c.contractNumber.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `CR-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function validatePaymentMethod(method: unknown): PaymentMethod {
  if (method === 'تحويل بنكي' || method === 'صك') return method;
  return 'نقدي';
}
