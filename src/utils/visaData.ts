import type {
  AppointmentStatus,
  FeeSummary,
  VisaCategoryId,
  VisaCategoryInfo,
  VisaCenterId,
  VisaCenterInfo,
} from '../types/visa.ts';

export const EUR_TO_DZD_OFFICIAL = 148;

export const VISA_CENTERS: VisaCenterInfo[] = [
  {
    id: 'bls-oran',
    code: 'ORN',
    name: 'مركز BLS إسبانيا — وهران',
    city: 'وهران',
    address: 'حي العقيد لطفي، إقامة الياسمين، وهران',
    hours: 'الأحد – الخميس · 08:00 – 15:30',
    weekendDays: [5, 6],
    supportedCategories: ['tourism', 'family', 'business'],
  },
  {
    id: 'bls-algiers',
    code: 'ALG',
    name: 'مركز BLS إسبانيا — الجزائر العاصمة',
    city: 'الجزائر العاصمة',
    address: 'شارع سيدي يحيى، حيدرة، الجزائر العاصمة',
    hours: 'الأحد – الخميس · 08:00 – 15:30',
    weekendDays: [5, 6],
    supportedCategories: ['tourism', 'family', 'business'],
  },
  {
    id: 'consulate-oran',
    code: 'COR',
    name: 'القنصلية العامة لإسبانيا — وهران',
    city: 'وهران',
    address: '7 شارع بن زرجب، سيدي الهواري، وهران',
    hours: 'الأحد – الخميس · 08:30 – 14:00',
    weekendDays: [5, 6],
    supportedCategories: ['study', 'residence', 'family'],
  },
  {
    id: 'consulate-vienna',
    code: 'VIE',
    name: 'القنصلية الإسبانية — فيينا (النمسا)',
    city: 'فيينا',
    address: 'Argentinierstraße 34, 1040 Wien',
    hours: 'الإثنين – الجمعة · 09:00 – 14:00',
    weekendDays: [0, 6],
    supportedCategories: ['tourism', 'family', 'business', 'study', 'residence'],
  },
];

export const VISA_CATEGORIES: VisaCategoryInfo[] = [
  {
    id: 'tourism',
    title: 'تأشيرة سياحة (Schengen C)',
    subtitle: 'إقامة قصيرة حتى 90 يوماً للسياحة والرحلات',
    consularFeeEur: 90,
    serviceFeeEur: 18,
    processingDays: '15 يوم عمل',
    documents: [
      {
        id: 'doc-form',
        title: 'استمارة طلب تأشيرة شنغن موقعة',
        detail: 'مملوءة بدقة وموقعة في الخانات المخصصة.',
        required: true,
      },
      {
        id: 'doc-passport',
        title: 'جواز سفر ساري المفعول',
        detail: 'صالح لمدة لا تقل عن 3 أشهر بعد تاريخ المغادرة، مع صفحتين فارغتين على الأقل.',
        required: true,
      },
      {
        id: 'doc-photos',
        title: 'صورتان شمسيتان بيومتريتان',
        detail: 'خلفية بيضاء حديثة بمقاس 3.5 × 4.5 سم.',
        required: true,
      },
      {
        id: 'doc-insurance',
        title: 'تأمين سفر دولي (30,000 €)',
        detail: 'يغطي كامل منطقة شنغن وفترة الإقامة مع الإعادة الطبية.',
        required: true,
      },
      {
        id: 'doc-hotel-flight',
        title: 'حجز فندقي وتذكرة سفر ذهاب وإياب',
        detail: 'حجز مؤكد يطابق تواريخ الرحلة المصرح بها.',
        required: true,
      },
      {
        id: 'doc-bank',
        title: 'كشف حساب بنكي لآخر 3 أشهر + إثبات العمل',
        detail: 'شهادة عمل أو سجل تجاري، وكشف حساب يغطي مصاريف الإقامة (113 € يومياً).',
        required: true,
      },
    ],
  },
  {
    id: 'family',
    title: 'زيارة عائلية / دعوة خاصة',
    subtitle: 'لزيارة الأقارب أو المقيمين بصفة قانونية في إسبانيا',
    consularFeeEur: 90,
    serviceFeeEur: 18,
    processingDays: '15 يوم عمل',
    documents: [
      {
        id: 'doc-form',
        title: 'استمارة طلب تأشيرة شنغن موقعة',
        detail: 'مملوءة بالحروف اللاتينية وموقعة من مقدم الطلب.',
        required: true,
      },
      {
        id: 'doc-passport',
        title: 'جواز سفر ساري المفعول + نسخ التأشيرات السابقة',
        detail: 'صلاحية لا تقل عن 3 أشهر بعد العودة.',
        required: true,
      },
      {
        id: 'doc-invitation',
        title: 'رسالة دعوة رسمية (Carta de Invitación)',
        detail: 'صادرة عن الشرطة الوطنية الإسبانية أو شهادة استضافة موثقة + نسخة DNI/NIE للداعي.',
        required: true,
      },
      {
        id: 'doc-kinship',
        title: 'شهادة عائلية أو إثبات صلة القرابة',
        detail: 'دفتر عائلي أو شهادة ميلاد مترجمة إلى الإسبانية.',
        required: true,
      },
      {
        id: 'doc-insurance',
        title: 'تأمين سفر شنغن (30,000 €)',
        detail: 'ساري المفعول طوال مدة الزيارة.',
        required: true,
      },
      {
        id: 'doc-bank',
        title: 'كشف الحساب البنكي وإثبات الدخل',
        detail: 'لآخر 3 أو 6 أشهر مع شهادة عمل أو تقاعد.',
        required: true,
      },
    ],
  },
  {
    id: 'business',
    title: 'تأشيرة عمل وأعمال (Negocios)',
    subtitle: 'المؤتمرات، المعارض التجارية، والاجتماعات المهنية',
    consularFeeEur: 90,
    serviceFeeEur: 18,
    processingDays: '10 – 15 يوم عمل',
    documents: [
      {
        id: 'doc-form',
        title: 'استمارة طلب التأشيرة موقعة',
        detail: 'تُرفق بختم الشركة إن أمكن.',
        required: true,
      },
      {
        id: 'doc-passport',
        title: 'جواز سفر ساري المفعول',
        detail: 'صالح 3 أشهر بعد العودة مع صفحتين فارغتين.',
        required: true,
      },
      {
        id: 'doc-company-invite',
        title: 'دعوة رسمية من الشركة أو الجهة الإسبانية',
        detail: 'توضح الغرض التجاري وتواريخ الزيارة وبيانات التكفل إن وجد.',
        required: true,
      },
      {
        id: 'doc-trade',
        title: 'السجل التجاري وأمر بمهمة (Ordre de mission)',
        detail: 'مستخرج السجل التجاري ورسالة تكليف من جهة العمل.',
        required: true,
      },
      {
        id: 'doc-insurance',
        title: 'تأمين سفر دولي وحجز فندقي وتذكرة طيران',
        detail: 'مطابقة لتواريخ الدعوة التجارية.',
        required: true,
      },
    ],
  },
  {
    id: 'study',
    title: 'تأشيرة دراسة (Estudios)',
    subtitle: 'للدراسة الجامعية، المعاهد، والدورات طويلة المدة',
    consularFeeEur: 80,
    serviceFeeEur: 18,
    processingDays: '30 – 45 يوم عمل',
    documents: [
      {
        id: 'doc-form-nat',
        title: 'استمارة التأشيرة الوطنية (Visado Nacional)',
        detail: 'استمارة الإقامة الطويلة D موقعة.',
        required: true,
      },
      {
        id: 'doc-admission',
        title: 'شهادة القبول الجامعي أو التسجيل النهائي',
        detail: 'صادرة عن جامعة أو مؤسسة تعليمية معتمدة في إسبانيا.',
        required: true,
      },
      {
        id: 'doc-financial',
        title: 'إثبات القدرة المالية الكافية',
        detail: 'كشف حساب بنكي أو تعهد تكفل مالي (IPREM) يغطي مدة الدراسة.',
        required: true,
      },
      {
        id: 'doc-medical',
        title: 'شهادة طبية وسوابق عدلية مصدقة ومترجمة',
        detail: 'مصدقة بأبوستيل لاهاي (Apostille) ومترجمة لدى مترجم محلف.',
        required: true,
      },
      {
        id: 'doc-housing',
        title: 'عقد سكن جامعي أو إيجار في إسبانيا + تأمين صحي شامل',
        detail: 'تأمين صحي بدون سقف أو استثناءات طوال فترة الدراسة.',
        required: true,
      },
    ],
  },
  {
    id: 'residence',
    title: 'لمّ شمل عائلي / إقامة',
    subtitle: 'تأشيرة وطنية للمّ الشمل أو الإقامة غير الربحية',
    consularFeeEur: 80,
    serviceFeeEur: 18,
    processingDays: '30 – 60 يوم عمل',
    documents: [
      {
        id: 'doc-form-nat',
        title: 'استمارة التأشيرة الوطنية موقعة',
        detail: 'مرفقة بصورتين شمسيتين وجواز سفر ساري.',
        required: true,
      },
      {
        id: 'doc-auth-res',
        title: 'قرار الموافقة على لمّ الشمل (Resolución)',
        detail: 'صادر عن مكتب الأجانب في إسبانيا (Extranjería).',
        required: true,
      },
      {
        id: 'doc-civil',
        title: 'عقود الحالة المدنية مصدقة بأبوستيل ومترجمة',
        detail: 'عقد الزواج أو شهادة الميلاد حديثة الإصدار.',
        required: true,
      },
      {
        id: 'doc-criminal',
        title: 'صحيفة السوابق العدلية + شهادة طبية',
        detail: 'مصدقة بأبوستيل ومترجمة للإسبانية (صلاحية 3 أشهر).',
        required: true,
      },
    ],
  },
];

export const SPANISH_CITIES = [
  'مدريد (Madrid)',
  'برشلونة (Barcelona)',
  'فالنسيا (Valencia)',
  'أليكانتي (Alicante)',
  'مالقة (Málaga)',
  'إشبيلية (Sevilla)',
  'بلباو (Bilbao)',
];

export const DEFAULT_SLOT_TIMES = [
  '08:30',
  '09:15',
  '10:00',
  '11:00',
  '13:30',
  '14:30',
];

export const SLOT_CAPACITY_PER_TIME = 4;

export function getCenterById(id: VisaCenterId): VisaCenterInfo {
  return VISA_CENTERS.find((c) => c.id === id) ?? VISA_CENTERS[0];
}

export function getCategoryById(id: VisaCategoryId): VisaCategoryInfo {
  return VISA_CATEGORIES.find((c) => c.id === id) ?? VISA_CATEGORIES[0];
}

export function calculateFees(
  categoryId: VisaCategoryId,
  applicantsCount: number,
): FeeSummary {
  const cat = getCategoryById(categoryId);
  const count = Math.max(1, Math.min(6, applicantsCount));
  const consularEur = cat.consularFeeEur * count;
  const serviceEur = cat.serviceFeeEur * count;
  const totalEur = consularEur + serviceEur;
  const totalDzdApprox = totalEur * EUR_TO_DZD_OFFICIAL;
  return { consularEur, serviceEur, totalEur, totalDzdApprox };
}

export const STATUS_LABELS: Record<
  AppointmentStatus,
  { label: string; tone: 'emerald' | 'amber' | 'sky' | 'rose' }
> = {
  confirmed: { label: 'موعد مؤكد', tone: 'emerald' },
  pending_review: { label: 'قيد المراجعة', tone: 'amber' },
  waitlist: { label: 'قائمة الانتظار', tone: 'sky' },
  cancelled: { label: 'ملغى', tone: 'rose' },
};

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function formatArabicDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  try {
    return new Intl.DateTimeFormat('ar-DZ', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function isPassportValidForTravel(
  expiryISO: string,
  returnISO: string,
): { valid: boolean; reason?: string } {
  if (!expiryISO) return { valid: false, reason: 'يرجى إدخال تاريخ انتهاء جواز السفر.' };
  const expiry = new Date(`${expiryISO}T00:00:00Z`).getTime();
  const today = new Date(`${getTodayISO()}T00:00:00Z`).getTime();
  if (expiry <= today) {
    return { valid: false, reason: 'جواز السفر منتهي الصلاحية.' };
  }
  const reference = returnISO
    ? new Date(`${returnISO}T00:00:00Z`).getTime()
    : today;
  const threeMonthsMs = 90 * 24 * 60 * 60 * 1000;
  if (expiry - reference < threeMonthsMs) {
    return {
      valid: false,
      reason: 'يجب أن يكون جواز السفر صالحاً لمدة 3 أشهر على الأقل بعد تاريخ العودة المقرر.',
    };
  }
  return { valid: true };
}
