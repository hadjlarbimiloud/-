import React, { useMemo } from 'react';
import { CheckCircle2, Copy, Printer, X } from 'lucide-react';
import type { VisaAppointment } from '../types/visa';
import {
  formatArabicDate,
  getCategoryById,
  getCenterById,
  STATUS_LABELS,
} from '../utils/visaData';

interface AppointmentReceiptModalProps {
  appointment: VisaAppointment;
  onClose: () => void;
}

export const AppointmentReceiptModal: React.FC<AppointmentReceiptModalProps> = ({
  appointment,
  onClose,
}) => {
  const center = getCenterById(appointment.centerId);
  const category = getCategoryById(appointment.visaType);
  const statusMeta = STATUS_LABELS[appointment.status];
  const [copied, setCopied] = React.useState(false);

  // Deterministic 7x7 matrix for clean visual verification block
  const matrix = useMemo(() => {
    const seed = appointment.referenceNumber
      .split('')
      .reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 1), 0);
    return Array.from({ length: 49 }, (_, i) => {
      const r = Math.floor(i / 7);
      const c = i % 7;
      const isCorner =
        (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      if (isCorner) return true;
      return ((seed + i * 17) % 3) !== 0;
    });
  }, [appointment.referenceNumber]);

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(appointment.referenceNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 no-print">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 id="receipt-title" className="font-display font-bold text-base">
              وصل تأكيد طلب موعد تأشيرة إسبانيا
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                المرجع القنصلي للطلب · {center.name}
              </p>
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {appointment.referenceNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                حالة الطلب: <span className="font-semibold">{statusMeta.label}</span>
                {' · '}
                تاريخ التسجيل:{' '}
                <span className="font-mono tabular-nums">{appointment.createdAt}</span>
              </p>
            </div>

            <div
              className="w-20 h-20 p-2 bg-white border border-slate-200 rounded-lg grid grid-cols-7 gap-0.5 shrink-0"
              aria-hidden="true"
            >
              {matrix.map((filled, idx) => (
                <span
                  key={idx}
                  className={filled ? 'bg-slate-900 rounded-[1px]' : 'bg-transparent'}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">مقدم الطلب الرئيسي</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {appointment.primaryApplicant.fullNameArabic}
              </p>
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {appointment.primaryApplicant.fullNameLatin}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">رقم جواز السفر</p>
              <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {appointment.primaryApplicant.passportNumber}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                الجنسية: {appointment.primaryApplicant.nationality}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">تاريخ وتوقيت الموعد</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {formatArabicDate(appointment.appointmentDate)}
              </p>
              <p className="font-mono tabular-nums text-xs text-red-800 dark:text-red-400 font-semibold mt-0.5">
                الساعة: {appointment.appointmentTime}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">نوع التأشيرة والوجهة</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {category.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {appointment.travelInfo.destinationCity} · عدد المتقدمين:{' '}
                <span className="font-mono tabular-nums">{appointment.applicantsCount}</span>
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">عنوان المركز</p>
              <p className="text-slate-800 dark:text-slate-200 mt-0.5">{center.address}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">الرسوم التقديرية المستحقة</p>
              <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                €{appointment.fees.totalEur} (≈ {appointment.fees.totalDzdApprox.toLocaleString('fr-DZ')} د.ج)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تُسدد بالمركز عند إيداع الملف
              </p>
            </div>
          </div>

          {appointment.companions.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                المرافقون في نفس الطلب العائلي
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {appointment.companions.map((comp, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between text-xs gap-4"
                  >
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {comp.fullNameLatin}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {comp.relationship} · جواز{' '}
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {comp.passportNumber}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">
              تنبيهات الحضور إلى المركز:
            </p>
            <p>
              1. الحضور شخصياً قبل الموعد بـ 15 دقيقة لأخذ البصمات البيومترية (إلزامي لمن هم فوق 12 سنة).
            </p>
            <p>
              2. إحضار نسخة مطبوعة من هذا الوصل مع أصل جواز السفر وكافة الوثائق الداعمة مرتبة.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            إغلاق
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-red-800 hover:bg-red-900 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة الوصل / حفظ PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
