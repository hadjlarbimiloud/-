import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AppointmentStatus, VisaAppointment } from '../types/visa';
import {
  formatArabicDate,
  getCategoryById,
  getCenterById,
  STATUS_LABELS,
} from '../utils/visaData';

interface AppointmentsTrackerProps {
  appointments: VisaAppointment[];
  onViewReceipt: (apt: VisaAppointment) => void;
  onReschedule: (apt: VisaAppointment) => void;
  onCancel: (apt: VisaAppointment) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onStartNewBooking: () => void;
}

const STATUS_FILTERS: Array<{ id: 'all' | AppointmentStatus; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'confirmed', label: 'موعد مؤكد' },
  { id: 'pending_review', label: 'قيد المراجعة' },
  { id: 'waitlist', label: 'قائمة الانتظار' },
  { id: 'cancelled', label: 'ملغى' },
];

export const AppointmentsTracker: React.FC<AppointmentsTrackerProps> = ({
  appointments,
  onViewReceipt,
  onReschedule,
  onCancel,
  onDelete,
  onStartNewBooking,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appointments.filter((apt) => {
      if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        apt.referenceNumber.toLowerCase().includes(q) ||
        apt.primaryApplicant.passportNumber.toLowerCase().includes(q) ||
        apt.primaryApplicant.fullNameLatin.toLowerCase().includes(q) ||
        apt.primaryApplicant.fullNameArabic.toLowerCase().includes(q) ||
        apt.primaryApplicant.phone.toLowerCase().includes(q)
      );
    });
  }, [appointments, query, statusFilter]);

  const renderStatus = (status: AppointmentStatus) => {
    const info = STATUS_LABELS[status];
    const colorClass =
      info.tone === 'emerald'
        ? 'text-emerald-700 dark:text-emerald-400'
        : info.tone === 'amber'
          ? 'text-amber-700 dark:text-amber-400'
          : info.tone === 'sky'
            ? 'text-sky-700 dark:text-sky-400'
            : 'text-rose-700 dark:text-rose-400';

    const Icon =
      info.tone === 'emerald'
        ? CheckCircle2
        : info.tone === 'amber'
          ? Clock
          : info.tone === 'sky'
            ? CalendarClock
            : XCircle;

    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${colorClass}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{info.label}</span>
      </span>
    );
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            تتبع وإدارة طلبات المواعيد
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ابحث برقم المرجع أو رقم جواز السفر لمعاينة وصل التأكيد، تعديل التوقيت، أو إلغاء الطلب.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewBooking}
          className="px-4 py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          تسجيل طلب جديد
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم المرجع (ESP-...) أو رقم الجواز أو الاسم..."
            className="w-full h-10 pr-9 pl-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-800/30"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {STATUS_FILTERS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results List / Table */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="font-display font-bold text-base text-slate-900 dark:text-white">
            لا توجد طلبات مواعيد مطابقة للبحث
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            يمكنك تغيير معايير التصفية أو تسجيل طلب موعد جديد لتأشيرة إسبانيا.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNewBooking}
              className="px-4 py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors"
            >
              تسجيل طلب موعد الآن
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">رقم المرجع</th>
                  <th className="py-3 px-4 whitespace-nowrap">مقدم الطلب</th>
                  <th className="py-3 px-4 whitespace-nowrap">المركز ونوع التأشيرة</th>
                  <th className="py-3 px-4 whitespace-nowrap">تاريخ الموعد</th>
                  <th className="py-3 px-4 whitespace-nowrap">الرسوم</th>
                  <th className="py-3 px-4 whitespace-nowrap">الحالة</th>
                  <th className="py-3 px-4 whitespace-nowrap">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((apt) => {
                  const center = getCenterById(apt.centerId);
                  const category = getCategoryById(apt.visaType);
                  const isBusy = busyId === apt.id;

                  return (
                    <tr
                      key={apt.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white text-xs">
                          {apt.referenceNumber}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                          {apt.createdAt}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {apt.primaryApplicant.fullNameArabic}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="font-mono">{apt.primaryApplicant.fullNameLatin}</span>
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {apt.primaryApplicant.passportNumber}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {center.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {category.title} · {apt.applicantsCount}{' '}
                          {apt.applicantsCount === 1 ? 'متقدم' : 'متقدمين'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-white text-xs">
                          {formatArabicDate(apt.appointmentDate)}
                        </div>
                        <div className="font-mono tabular-nums text-xs text-red-800 dark:text-red-400 font-semibold mt-0.5">
                          {apt.appointmentTime}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          €{apt.fees.totalEur}
                        </div>
                        <div className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {apt.fees.totalDzdApprox.toLocaleString('fr-DZ')} د.ج
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        {renderStatus(apt.status)}
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(apt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>الوصل</span>
                          </button>

                          {apt.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => onReschedule(apt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>
                          )}

                          {apt.status !== 'cancelled' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyId(apt.id);
                                try {
                                  await onCancel(apt);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>إلغاء</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyId(apt.id);
                                try {
                                  await onDelete(apt.id);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-700 hover:border-rose-200 disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
