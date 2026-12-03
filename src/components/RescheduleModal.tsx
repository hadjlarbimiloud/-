import React, { useEffect, useState } from 'react';
import { Calendar, Loader2, X } from 'lucide-react';
import { visaApi } from '../services/visaApi';
import type {
  DaySlotAvailability,
  UpdateAppointmentPayload,
  VisaAppointment,
  VisaCenterId,
} from '../types/visa';
import {
  formatArabicDate,
  SPANISH_CITIES,
  VISA_CENTERS,
} from '../utils/visaData';

interface RescheduleModalProps {
  appointment: VisaAppointment;
  onClose: () => void;
  onSave: (id: string, payload: UpdateAppointmentPayload) => Promise<void>;
}

export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  appointment,
  onClose,
  onSave,
}) => {
  const [centerId, setCenterId] = useState<VisaCenterId>(appointment.centerId);
  const [slots, setSlots] = useState<DaySlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedDate, setSelectedDate] = useState(appointment.appointmentDate);
  const [selectedTime, setSelectedTime] = useState(appointment.appointmentTime);
  const [phone, setPhone] = useState(appointment.primaryApplicant.phone);
  const [email, setEmail] = useState(appointment.primaryApplicant.email);
  const [destinationCity, setDestinationCity] = useState(
    appointment.travelInfo.destinationCity,
  );
  const [notes, setNotes] = useState(appointment.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    visaApi
      .getSlots(centerId)
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        if (!res.slots.some((d) => d.date === selectedDate)) {
          const firstAvail = res.slots.find((d) => d.totalAvailable >= appointment.applicantsCount);
          if (firstAvail) {
            setSelectedDate(firstAvail.date);
            const firstTime = firstAvail.slots.find(
              (s) => s.available >= appointment.applicantsCount,
            );
            if (firstTime) setSelectedTime(firstTime.time);
          }
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'تعذر جلب المواعيد.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [centerId, appointment.applicantsCount]);

  const currentDay = slots.find((d) => d.date === selectedDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone.trim() || !email.trim()) {
      setError('يرجى إدخال رقم الهاتف والبريد الإلكتروني.');
      return;
    }
    setSubmitting(true);
    try {
      await onSave(appointment.id, {
        centerId,
        appointmentDate: selectedDate,
        appointmentTime: selectedTime,
        bookingMode: 'scheduled',
        status: 'confirmed',
        phone: phone.trim(),
        email: email.trim(),
        destinationCity,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تعديل الموعد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-red-800 dark:text-red-400" />
            <h2
              id="reschedule-title"
              className="font-display font-bold text-base text-slate-900 dark:text-white"
            >
              تعديل الموعد وبيانات الاتصال ·{' '}
              <span className="font-mono tabular-nums">{appointment.referenceNumber}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                المركز القنصلي
              </span>
              <select
                value={centerId}
                onChange={(e) => setCenterId(e.target.value as VisaCenterId)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {VISA_CENTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                المدينة الوجهة في إسبانيا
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
                رقم الهاتف
              </span>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-right text-slate-900 dark:text-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                البريد الإلكتروني
              </span>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-right text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              اختر التاريخ والتوقيت الجديد ({appointment.applicantsCount} متقدم)
            </p>

            {loadingSlots ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تحميل المواعيد المتاحة...</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
                  {slots.map((day) => {
                    const hasEnough = day.totalAvailable >= appointment.applicantsCount;
                    const active = selectedDate === day.date;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={!hasEnough}
                        onClick={() => {
                          setSelectedDate(day.date);
                          const first = day.slots.find(
                            (s) => s.available >= appointment.applicantsCount,
                          );
                          if (first) setSelectedTime(first.time);
                        }}
                        className={`p-2.5 rounded-lg border text-right transition-colors ${
                          active
                            ? 'border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                            : hasEnough
                              ? 'border-slate-200 dark:border-slate-700 hover:border-slate-400 text-slate-800 dark:text-slate-200'
                              : 'border-slate-100 dark:border-slate-800 opacity-45 cursor-not-allowed text-slate-400'
                        }`}
                      >
                        <div className="font-mono tabular-nums text-xs font-semibold">
                          {day.date}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {formatArabicDate(day.date).split('،')[0]} · {day.totalAvailable} متاح
                        </div>
                      </button>
                    );
                  })}
                </div>

                {currentDay && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {currentDay.slots.map((slot) => {
                      const canFit =
                        slot.available >= appointment.applicantsCount ||
                        (selectedDate === appointment.appointmentDate &&
                          slot.time === appointment.appointmentTime &&
                          centerId === appointment.centerId);
                      const isSelected = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!canFit}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'border-red-800 bg-red-800 text-white font-semibold'
                              : canFit
                                ? 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                : 'border-slate-100 dark:border-slate-800 text-slate-400 opacity-50 cursor-not-allowed'
                          }`}
                        >
                          {slot.time} ({slot.available})
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              ملاحظات إضافية
            </span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل إضافية تخص الملف..."
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-red-800 hover:bg-red-900 text-white disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>حفظ التعديلات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
