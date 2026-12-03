import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Loader2, Moon, RefreshCw, Sun } from 'lucide-react';
import { AppointmentReceiptModal } from './components/AppointmentReceiptModal';
import { AppointmentsTracker } from './components/AppointmentsTracker';
import { DocumentsChecklistView } from './components/DocumentsChecklistView';
import { FeesGuideView } from './components/FeesGuideView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { RegistrationWizard } from './components/RegistrationWizard';
import { RescheduleModal } from './components/RescheduleModal';
import { visaApi } from './services/visaApi';
import type {
  CreateAppointmentPayload,
  DaySlotAvailability,
  UpdateAppointmentPayload,
  VisaAppointment,
  VisaCategoryId,
  VisaCenterId,
  VisaDatabase,
} from './types/visa';
import { VISA_CENTERS } from './utils/visaData';

type PortalTab = 'register' | 'track' | 'documents' | 'guide';

export default function App() {
  const [db, setDb] = useState<VisaDatabase | null>(null);
  const [slots, setSlots] = useState<DaySlotAvailability[]>([]);
  const [activeCenterId, setActiveCenterId] = useState<VisaCenterId>('bls-oran');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>('register');
  const [darkMode, setDarkMode] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [receiptAppointment, setReceiptAppointment] = useState<VisaAppointment | null>(null);
  const [rescheduleAppointment, setRescheduleAppointment] = useState<VisaAppointment | null>(null);

  const wizardRef = useRef<HTMLDivElement | null>(null);

  const fetchInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await visaApi.getInitialData(activeCenterId);
      setDb(res.db);
      setSlots(res.slots);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذر الاتصال بخادم المواعيد.');
    } finally {
      setLoading(false);
    }
  }, [activeCenterId]);

  useEffect(() => {
    fetchInitial();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const scrollToWizard = () => {
    setActiveTab('register');
    setTimeout(() => {
      wizardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const stats = useMemo(() => {
    const totalAvailableSlots = slots.reduce((s, d) => s + d.totalAvailable, 0);
    const activeRequests =
      db?.appointments.filter((a) => a.status !== 'cancelled').length ?? 0;
    const nextOpenDate =
      slots.find((d) => d.totalAvailable > 0)?.date ?? '—';
    return {
      centersCount: VISA_CENTERS.length,
      totalAvailableSlots,
      activeRequests,
      nextOpenDate,
    };
  }, [db, slots]);

  const handleSubmitAppointment = async (
    payload: CreateAppointmentPayload,
  ): Promise<VisaAppointment> => {
    setActionError(null);
    const res = await visaApi.createAppointment(payload);
    setDb(res.db);
    setSlots(res.slots);
    return res.created;
  };

  const handleUpdateAppointment = async (
    id: string,
    payload: UpdateAppointmentPayload,
  ) => {
    setActionError(null);
    const res = await visaApi.updateAppointment(id, payload);
    setDb(res.db);
    setSlots(res.slots);
  };

  const handleCancelAppointment = async (apt: VisaAppointment) => {
    setActionError(null);
    try {
      const res = await visaApi.updateAppointment(apt.id, { status: 'cancelled' });
      setDb(res.db);
      setSlots(res.slots);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر إلغاء الطلب.');
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    setActionError(null);
    try {
      const res = await visaApi.deleteAppointment(id);
      setDb(res.db);
      setSlots(res.slots);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر حذف الطلب.');
    }
  };

  const handleToggleChecklist = async (
    categoryId: VisaCategoryId,
    items: string[],
  ) => {
    setActionError(null);
    try {
      const res = await visaApi.saveChecklist(categoryId, items);
      setDb(res.db);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر حفظ القائمة.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-red-800 dark:text-red-400" />
          <span>جاري تحميل بوابة مواعيد إسبانيا...</span>
        </div>
      </div>
    );
  }

  if (loadError || !db) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            تعذر تحميل خدمة المواعيد
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{loadError}</p>
          <button
            type="button"
            onClick={fetchInitial}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('register');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            مواعيد إسبانيا
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'register', label: 'تسجيل موعد' },
                { id: 'track', label: 'تتبع الطلبات' },
                { id: 'documents', label: 'الوثائق المطلوبة' },
                { id: 'guide', label: 'الرسوم والإرشادات' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-red-800 text-slate-900 dark:text-white font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={scrollToWizard}
              className="px-4 py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              حجز موعد جديد
            </button>
          </div>
        </div>

        {/* Mobile compact nav row */}
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'register', label: 'تسجيل موعد' },
              { id: 'track', label: 'تتبع الطلبات' },
              { id: 'documents', label: 'الوثائق' },
              { id: 'guide', label: 'الرسوم' },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-red-800 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-8 no-print">
        {actionError && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-4">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {activeTab === 'register' && (
          <>
            {/* Hero 2-column balanced split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    التسجيل الإلكتروني للمواعيد القنصلية · وهران / الجزائر العاصمة / فيينا
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    تسجيل طلب موعد تأشيرة إسبانيا بخطوات واضحة وموثقة
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    اختر مركز التقديم المعتمد ونوع التأشيرة (سياحة، زيارة عائلية، عمل، أو دراسة)، احجز التوقيت المتاح مباشرة من الجدول، واستخرج وصل التأكيد المرجعي لملفك.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={scrollToWizard}
                    className="px-5 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    ابدأ تسجيل الموعد الآن
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('track')}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    متابعة طلب مسجل ({stats.activeRequests})
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[260px]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_spain_consulate_1796306659532.jpg"
                    alt="مبنى القنصلية الإسبانية وبوابة مواعيد التأشيرة"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                    <Building2 className="w-10 h-10 text-red-800 dark:text-red-400" />
                    <span className="font-display font-bold text-base text-slate-800 dark:text-slate-100">
                      مراكز تقديم طلبات تأشيرة إسبانيا
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Full-width 4-column summary strip directly below hero */}
            <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 dark:divide-slate-800">
              <div className="p-4 sm:p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">المراكز المتوفرة</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                  {stats.centersCount} مراكز
                </p>
              </div>
              <div className="p-4 sm:p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  المواعيد الشاغرة بالمركز المختار
                </p>
                <p className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  {stats.totalAvailableSlots} موعد
                </p>
              </div>
              <div className="p-4 sm:p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">أقرب تاريخ متاح</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                  {stats.nextOpenDate}
                </p>
              </div>
              <div className="p-4 sm:p-5 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">الطلبات المسجلة النشطة</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                  {stats.activeRequests}
                </p>
              </div>
            </section>

            {/* Registration Wizard */}
            <div ref={wizardRef} className="scroll-mt-20">
              <RegistrationWizard
                initialCenterId={activeCenterId}
                initialSlots={slots}
                onCenterChange={(cId) => setActiveCenterId(cId)}
                onSubmitAppointment={handleSubmitAppointment}
                onBookingSuccess={(created) => {
                  setReceiptAppointment(created);
                  setActiveTab('track');
                }}
              />
            </div>
          </>
        )}

        {activeTab === 'track' && (
          <AppointmentsTracker
            appointments={db.appointments}
            onViewReceipt={(apt) => setReceiptAppointment(apt)}
            onReschedule={(apt) => setRescheduleAppointment(apt)}
            onCancel={handleCancelAppointment}
            onDelete={handleDeleteAppointment}
            onStartNewBooking={scrollToWizard}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentsChecklistView
            savedChecklists={db.savedChecklists}
            onToggleItem={handleToggleChecklist}
            onGoToBooking={scrollToWizard}
          />
        )}

        {activeTab === 'guide' && (
          <FeesGuideView onGoToBooking={scrollToWizard} />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-800 dark:text-slate-200">
              مواعيد إسبانيا
            </span>
            <span aria-hidden="true">·</span>
            <span>بوابة تنظيم وتسجيل طلبات مواعيد تأشيرة إسبانيا</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </button>
          </div>
        </div>
      </footer>

      {receiptAppointment && (
        <AppointmentReceiptModal
          appointment={receiptAppointment}
          onClose={() => setReceiptAppointment(null)}
        />
      )}

      {rescheduleAppointment && (
        <RescheduleModal
          appointment={rescheduleAppointment}
          onClose={() => setRescheduleAppointment(null)}
          onSave={handleUpdateAppointment}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
