import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { visaApi } from '../services/visaApi';
import type {
  ApplicationMode,
  BookingMode,
  CompanionApplicant,
  CreateAppointmentPayload,
  DaySlotAvailability,
  TravelInfo,
  VisaAppointment,
  VisaCategoryId,
  VisaCenterId,
} from '../types/visa';
import {
  calculateFees,
  formatArabicDate,
  getCategoryById,
  getCenterById,
  getTodayISO,
  isPassportValidForTravel,
  shiftISO,
  SPANISH_CITIES,
  VISA_CATEGORIES,
  VISA_CENTERS,
} from '../utils/visaData';

interface RegistrationWizardProps {
  initialCenterId: VisaCenterId;
  initialSlots: DaySlotAvailability[];
  onCenterChange: (centerId: VisaCenterId) => void;
  onSubmitAppointment: (payload: CreateAppointmentPayload) => Promise<VisaAppointment>;
  onBookingSuccess: (created: VisaAppointment) => void;
}

const STEPS = [
  { id: 1, title: 'المركز ونوع التأشيرة' },
  { id: 2, title: 'بيانات المسافر والرحلة' },
  { id: 3, title: 'اختيار تاريخ وتوقيت الموعد' },
  { id: 4, title: 'المراجعة وتأكيد الطلب' },
];

export const RegistrationWizard: React.FC<RegistrationWizardProps> = ({
  initialCenterId,
  initialSlots,
  onCenterChange,
  onSubmitAppointment,
  onBookingSuccess,
}) => {
  const today = getTodayISO();
  const [step, setStep] = useState(1);

  // Step 1 state
  const [centerId, setCenterId] = useState<VisaCenterId>(initialCenterId);
  const [visaType, setVisaType] = useState<VisaCategoryId>('tourism');
  const [applicationMode, setApplicationMode] = useState<ApplicationMode>('individual');
  const [applicantsCount, setApplicantsCount] = useState(1);

  // Step 2 state
  const [fullNameLatin, setFullNameLatin] = useState('');
  const [fullNameArabic, setFullNameArabic] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [passportIssueDate, setPassportIssueDate] = useState(shiftISO(today, -365));
  const [passportExpiryDate, setPassportExpiryDate] = useState(shiftISO(today, 365 * 4));
  const [dateOfBirth, setDateOfBirth] = useState('1994-05-15');
  const [nationality, setNationality] = useState('الجزائر');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departureDate, setDepartureDate] = useState(shiftISO(today, 35));
  const [returnDate, setReturnDate] = useState(shiftISO(today, 45));
  const [destinationCity, setDestinationCity] = useState(SPANISH_CITIES[0]);
  const [accommodationType, setAccommodationType] =
    useState<TravelInfo['accommodationType']>('حجز فندقي');
  const [companions, setCompanions] = useState<CompanionApplicant[]>([]);

  // Step 3 state
  const [slots, setSlots] = useState<DaySlotAvailability[]>(initialSlots);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingMode, setBookingMode] = useState<BookingMode>('scheduled');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');

  // Step 4 state
  const [checklistCompleted, setChecklistCompleted] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const selectedCenter = getCenterById(centerId);
  const selectedCategory = getCategoryById(visaType);
  const effectiveCount = applicationMode === 'family' ? Math.max(2, applicantsCount) : 1;
  const fees = useMemo(
    () => calculateFees(visaType, effectiveCount),
    [visaType, effectiveCount],
  );

  // Sync slots when center changes
  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    onCenterChange(centerId);
    visaApi
      .getSlots(centerId)
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        const firstDay = res.slots.find((d) => d.totalAvailable >= effectiveCount);
        if (firstDay) {
          setSelectedDate(firstDay.date);
          const firstSlot = firstDay.slots.find((s) => s.available >= effectiveCount);
          setSelectedTime(firstSlot ? firstSlot.time : '');
        } else {
          setSelectedDate(res.slots[0]?.date ?? shiftISO(today, 3));
          setSelectedTime('');
        }
      })
      .catch(() => {
        // Keep existing slots if offline
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [centerId]);

  // Adjust companions array length when family mode / count changes
  useEffect(() => {
    if (applicationMode === 'individual') {
      setApplicantsCount(1);
      setCompanions([]);
      return;
    }
    const targetCompanions = Math.max(1, applicantsCount - 1);
    setCompanions((prev) => {
      const next = [...prev];
      while (next.length < targetCompanions) {
        next.push({
          fullNameLatin: '',
          passportNumber: '',
          dateOfBirth: '',
          relationship: 'زوج / زوجة',
        });
      }
      return next.slice(0, targetCompanions);
    });
  }, [applicationMode, applicantsCount]);

  // Reset checklist selections when visaType changes
  useEffect(() => {
    setChecklistCompleted([]);
  }, [visaType]);

  const passportCheck = useMemo(
    () => isPassportValidForTravel(passportExpiryDate, returnDate),
    [passportExpiryDate, returnDate],
  );

  const selectedDayObj = slots.find((d) => d.date === selectedDate);

  const validateStep = (currentStep: number): string | null => {
    if (currentStep === 1) {
      return null;
    }
    if (currentStep === 2) {
      if (!fullNameLatin.trim() || fullNameLatin.trim().length < 3) {
        return 'يرجى إدخال الاسم الكامل بالحروف اللاتينية كما هو مكتوب في جواز السفر.';
      }
      if (!fullNameArabic.trim()) {
        return 'يرجى إدخال الاسم واللقب بالعربية.';
      }
      if (!passportNumber.trim() || passportNumber.trim().length < 6) {
        return 'يرجى إدخال رقم جواز سفر صحيح (6 أحرف/أرقام على الأقل).';
      }
      if (!passportCheck.valid) {
        return passportCheck.reason || 'صلاحية جواز السفر غير كافية.';
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return 'يرجى إدخال بريد إلكتروني صحيح لاستلام إشعار الموعد.';
      }
      if (!phone.trim() || phone.replace(/\D/g, '').length < 8) {
        return 'يرجى إدخال رقم هاتف صحيح.';
      }
      if (returnDate && departureDate && returnDate < departureDate) {
        return 'تاريخ العودة يجب أن يكون بعد تاريخ المغادرة.';
      }
      if (applicationMode === 'family') {
        for (let i = 0; i < companions.length; i++) {
          if (!companions[i].fullNameLatin.trim() || !companions[i].passportNumber.trim()) {
            return `يرجى استكمال الاسم باللاتينية ورقم جواز السفر للمرافق رقم ${i + 1}.`;
          }
        }
      }
      return null;
    }
    if (currentStep === 3) {
      if (bookingMode === 'scheduled') {
        if (!selectedDate || !selectedTime) {
          return 'يرجى اختيار اليوم والتوقيت المناسب من الجدول، أو التبديل إلى قائمة الانتظار.';
        }
      } else if (!selectedDate) {
        return 'يرجى اختيار التاريخ المفضل لقائمة الانتظار.';
      }
      return null;
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(4, s + 1));
  };

  const handlePrev = () => {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async () => {
    setStepError(null);
    setSubmitting(true);
    try {
      const created = await onSubmitAppointment({
        centerId,
        visaType,
        applicationMode,
        applicantsCount: effectiveCount,
        primaryApplicant: {
          fullNameLatin: fullNameLatin.trim().toUpperCase(),
          fullNameArabic: fullNameArabic.trim(),
          passportNumber: passportNumber.trim().toUpperCase(),
          passportIssueDate,
          passportExpiryDate,
          dateOfBirth,
          nationality: nationality.trim() || 'الجزائر',
          email: email.trim(),
          phone: phone.trim(),
        },
        companions,
        travelInfo: {
          departureDate,
          returnDate,
          destinationCity,
          accommodationType,
        },
        bookingMode,
        appointmentDate: selectedDate || shiftISO(today, 3),
        appointmentTime: bookingMode === 'waitlist' ? 'قائمة انتظار' : selectedTime,
        checklistCompleted,
        notes,
      });
      onBookingSuccess(created);
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'تعذر تسجيل طلب الموعد.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleDoc = (id: string) => {
    setChecklistCompleted((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Stepper Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 px-5 sm:px-8 py-5 bg-slate-50/70 dark:bg-slate-950/40">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STEPS.map((s) => {
            const isCurrent = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) {
                    setStepError(null);
                    setStep(s.id);
                  }
                }}
                disabled={s.id > step}
                className={`flex items-center gap-3 p-2.5 rounded-lg border text-right transition-colors ${
                  isCurrent
                    ? 'border-red-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                    : isDone
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 hover:border-slate-300'
                      : 'border-slate-200/70 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-default'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-md flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0 ${
                    isCurrent
                      ? 'bg-red-800 text-white'
                      : isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" /> : s.id}
                </span>
                <span className="text-xs font-semibold truncate">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Body */}
      <div className="p-5 sm:p-8 space-y-6">
        {stepError && (
          <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{stepError}</span>
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-7">
            <div className="space-y-3">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  01. اختر مركز التقديم المعتمد
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  اختر مكتب BLS International أو القنصلية الإسبانية حسب محل إقامتك ونوع التأشيرة.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {VISA_CENTERS.map((center) => {
                  const active = centerId === center.id;
                  return (
                    <button
                      key={center.id}
                      type="button"
                      onClick={() => {
                        setCenterId(center.id);
                        if (!center.supportedCategories.includes(visaType)) {
                          setVisaType(center.supportedCategories[0]);
                        }
                      }}
                      className={`p-4 rounded-xl border text-right transition-colors flex flex-col justify-between gap-2 ${
                        active
                          ? 'border-red-800 bg-red-50/50 dark:bg-red-950/20'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          {center.name}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          {center.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {center.address}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {center.hours}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-5 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  02. حدد نوع التأشيرة المطلوبة
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  تختلف قائمة الوثائق والرسوم القنصلية تلقائياً حسب غرض السفر.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {VISA_CATEGORIES.map((cat) => {
                  const active = visaType === cat.id;
                  const supported = selectedCenter.supportedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setVisaType(cat.id)}
                      className={`p-4 rounded-xl border text-right transition-colors space-y-2 ${
                        active
                          ? 'border-red-800 bg-red-50/50 dark:bg-red-950/20'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-white">
                        {cat.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {cat.subtitle}
                      </p>
                      <div className="pt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          €{cat.consularFeeEur + cat.serviceFeeEur}
                        </span>
                        <span>{cat.processingDays}</span>
                      </div>
                      {!supported && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">
                          ملاحظة: غالباً يُعالج هذا النوع عبر القنصلية العامة مباشرة.
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  03. صفة الطلب وعدد المتقدمين
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  يمكنك حجز موعد فردي أو موعد عائلي مشترك حتى 5 أفراد في نفس التوقيت.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setApplicationMode('individual')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      applicationMode === 'individual'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    طلب فردي (شخص واحد)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setApplicationMode('family');
                      if (applicantsCount < 2) setApplicantsCount(2);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      applicationMode === 'family'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    طلب عائلي / مرافقين
                  </button>
                </div>

                {applicationMode === 'family' && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <span>العدد:</span>
                    <select
                      value={applicantsCount}
                      onChange={(e) => setApplicantsCount(Number(e.target.value))}
                      className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                    >
                      {[2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} أشخاص
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                بيانات مقدم الطلب الرئيسي
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يجب أن تتطابق البيانات اللاتينية ورقم جواز السفر حرفياً مع صفحة المعلومات في جواز السفر.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  الاسم واللقب باللاتينية (كما في الجواز) *
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={fullNameLatin}
                  onChange={(e) => setFullNameLatin(e.target.value.toUpperCase())}
                  placeholder="BENALI MOHAMED"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-white uppercase"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  الاسم واللقب بالعربية *
                </span>
                <input
                  type="text"
                  value={fullNameArabic}
                  onChange={(e) => setFullNameArabic(e.target.value)}
                  placeholder="محمد بن علي"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  الجنسية
                </span>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  رقم جواز السفر *
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={passportNumber}
                  onChange={(e) => setPassportNumber(e.target.value.toUpperCase())}
                  placeholder="241098512"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-right text-slate-900 dark:text-white uppercase"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  تاريخ إصدار الجواز
                </span>
                <input
                  type="date"
                  value={passportIssueDate}
                  onChange={(e) => setPassportIssueDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  تاريخ انتهاء صلاحية الجواز *
                </span>
                <input
                  type="date"
                  value={passportExpiryDate}
                  onChange={(e) => setPassportExpiryDate(e.target.value)}
                  className={`w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white ${
                    passportCheck.valid
                      ? 'border-slate-200 dark:border-slate-700'
                      : 'border-rose-500'
                  }`}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  تاريخ الميلاد
                </span>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  البريد الإلكتروني *
                </span>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-right text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  رقم الهاتف (واتساب) *
                </span>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0661 00 00 00"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-right text-slate-900 dark:text-white"
                />
              </label>
            </div>

            {!passportCheck.valid && (
              <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-300">
                {passportCheck.reason}
              </div>
            )}

            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                تفاصيل الرحلة والإقامة في إسبانيا
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    تاريخ السفر المتوقع
                  </span>
                  <input
                    type="date"
                    min={today}
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    تاريخ العودة المتوقع
                  </span>
                  <input
                    type="date"
                    min={departureDate || today}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    المدينة الوجهة
                  </span>
                  <select
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {SPANISH_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    نوع الإقامة
                  </span>
                  <select
                    value={accommodationType}
                    onChange={(e) =>
                      setAccommodationType(e.target.value as TravelInfo['accommodationType'])
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="حجز فندقي">حجز فندقي</option>
                    <option value="دعوة عائلية رسمية">دعوة عائلية رسمية</option>
                    <option value="سكن جامعي / عقد إيجار">سكن جامعي / عقد إيجار</option>
                  </select>
                </label>
              </div>
            </div>

            {applicationMode === 'family' && (
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-red-800 dark:text-red-400" />
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      بيانات المرافقين ({companions.length})
                    </h4>
                  </div>
                  {applicantsCount < 5 && (
                    <button
                      type="button"
                      onClick={() => setApplicantsCount((n) => Math.min(5, n + 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة مرافق</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {companions.map((comp, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <label className="block space-y-1">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          الاسم باللاتينية (مرافق {idx + 1}) *
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          value={comp.fullNameLatin}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setCompanions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, fullNameLatin: val } : item,
                              ),
                            );
                          }}
                          placeholder="FULL NAME"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-right uppercase"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          رقم الجواز *
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          value={comp.passportNumber}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setCompanions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, passportNumber: val } : item,
                              ),
                            );
                          }}
                          placeholder="240112233"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-xs text-right uppercase"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          تاريخ الميلاد
                        </span>
                        <input
                          type="date"
                          value={comp.dateOfBirth}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCompanions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, dateOfBirth: val } : item,
                              ),
                            );
                          }}
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-xs"
                        />
                      </label>

                      <div className="flex items-center gap-2">
                        <select
                          value={comp.relationship}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCompanions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, relationship: val } : item,
                              ),
                            );
                          }}
                          className="flex-1 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        >
                          <option value="زوج / زوجة">زوج / زوجة</option>
                          <option value="ابن / ابنة">ابن / ابنة</option>
                          <option value="أب / أم">أب / أم</option>
                          <option value="مرافق آخر">مرافق آخر</option>
                        </select>
                        {companions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setApplicantsCount((n) => Math.max(2, n - 1))}
                            aria-label="حذف مرافق"
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  جدول المواعيد المتاحة · {selectedCenter.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  اختر يوماً وتوقيتاً يتسع لـ {effectiveCount}{' '}
                  {effectiveCount === 1 ? 'متقدم' : 'متقدمين'}.
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setBookingMode('scheduled')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bookingMode === 'scheduled'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  حجز فوري بموعد محدد
                </button>
                <button
                  type="button"
                  onClick={() => setBookingMode('waitlist')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bookingMode === 'waitlist'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  قائمة الانتظار ذات الأولوية
                </button>
              </div>
            </div>

            {loadingSlots ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري تحديث المواعيد المتاحة...</span>
              </div>
            ) : bookingMode === 'scheduled' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    1. اختر التاريخ المتاح
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {slots.map((day) => {
                      const canFit = day.totalAvailable >= effectiveCount;
                      const isActive = selectedDate === day.date;
                      const dayParts = formatArabicDate(day.date).split('،');
                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={!canFit}
                          onClick={() => {
                            setSelectedDate(day.date);
                            const firstAvail = day.slots.find(
                              (s) => s.available >= effectiveCount,
                            );
                            setSelectedTime(firstAvail ? firstAvail.time : '');
                          }}
                          className={`p-3 rounded-xl border text-right transition-colors ${
                            isActive
                              ? 'border-red-800 bg-red-50/70 dark:bg-red-950/30'
                              : canFit
                                ? 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                                : 'border-slate-100 dark:border-slate-800/60 opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white">
                            {day.date}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">
                            {dayParts[0]}
                          </div>
                          <div className="text-[11px] font-medium mt-1.5 text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                            {canFit ? `${day.totalAvailable} مقعد متاح` : 'مكتمل'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    2. اختر الساعة ({selectedDate ? formatArabicDate(selectedDate) : '—'})
                  </p>
                  {selectedDayObj ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {selectedDayObj.slots.map((slot) => {
                        const available = slot.available >= effectiveCount;
                        const active = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`p-3 rounded-xl border text-right transition-colors ${
                              active
                                ? 'border-red-800 bg-red-800 text-white'
                                : available
                                  ? 'border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-900 dark:text-white'
                                  : 'border-slate-100 dark:border-slate-800/60 text-slate-400 opacity-50 cursor-not-allowed'
                            }`}
                          >
                            <div className="font-mono tabular-nums text-sm font-bold">
                              {slot.time}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 font-mono tabular-nums ${
                                active ? 'text-red-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {available ? `متاح: ${slot.available}` : 'محجوز بالكامل'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      اختر يوماً من القائمة لعرض الأوقات المتاحة.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      التسجيل في قائمة الانتظار ذات الأولوية
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      في حال عدم ملاءمة المواعيد المفتوحة لجدول سفرك، سيتم تسجيل طلبك في قائمة الأولوية وإشعارك فور توفر شغور مطابق للتاريخ المفضل.
                    </p>
                  </div>
                </div>
                <label className="block max-w-xs space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    أقرب تاريخ مفضل للموعد
                  </span>
                  <input
                    type="date"
                    min={shiftISO(today, 1)}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-sm"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Summary */}
              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  مراجعة بيانات طلب الموعد
                </h3>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">المركز المعتمد</span>
                    <span className="font-semibold text-slate-900 dark:text-white text-left">
                      {selectedCenter.name}
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">نوع التأشيرة</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedCategory.title}
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">مقدم الطلب</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {fullNameArabic} ·{' '}
                      <span className="font-mono text-xs">{fullNameLatin}</span>
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">جواز السفر والاتصال</span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {passportNumber} · {phone}
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">تاريخ وتوقيت الموعد</span>
                    <span className="font-semibold text-red-800 dark:text-red-400">
                      {formatArabicDate(selectedDate)} ·{' '}
                      <span className="font-mono tabular-nums">
                        {bookingMode === 'waitlist' ? 'قائمة انتظار' : selectedTime}
                      </span>
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">
                      الرسوم التقديرية ({effectiveCount}{' '}
                      {effectiveCount === 1 ? 'متقدم' : 'متقدمين'})
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      €{fees.totalEur} (≈ {fees.totalDzdApprox.toLocaleString('fr-DZ')} د.ج)
                    </span>
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    ملاحظات إضافية للملف (اختياري)
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: لدي تأشيرة شنغن سابقة، أو توضيح خاص بموعد السفر..."
                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </label>
              </div>

              {/* Readiness Checklist */}
              <div className="lg:col-span-5 space-y-3">
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    تحقق سريع من جاهزية الوثائق
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    حدّد الوثائق الجاهزة لديك حالياً لتسريع مراجعة ملفك في المركز.
                  </p>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedCategory.documents.map((doc) => {
                    const checked = checklistCompleted.includes(doc.id);
                    return (
                      <label
                        key={doc.id}
                        className="p-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDoc(doc.id)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 accent-red-800 shrink-0"
                        />
                        <div className="space-y-0.5 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {doc.title}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 leading-relaxed">
                            {doc.detail}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            الرسوم الإجمالية:{' '}
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              €{fees.totalEur}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ArrowRight className="w-4 h-4" />
                <span>السابق</span>
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>المتابعة</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>تأكيد وتسجيل الموعد</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
