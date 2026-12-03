import React from 'react';
import {
  EUR_TO_DZD_OFFICIAL,
  VISA_CATEGORIES,
  VISA_CENTERS,
} from '../utils/visaData';

interface FeesGuideViewProps {
  onGoToBooking: () => void;
}

export const FeesGuideView: React.FC<FeesGuideViewProps> = ({ onGoToBooking }) => {
  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          الرسوم القنصلية ومراكز إيداع الملفات
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          جدول الرسوم المعتمد لتأشيرات شنغن والتأشيرات الوطنية لإسبانيا، مع عناوين وأوقات استقبال المراكز المعتمدة.
        </p>
      </div>

      {/* Fees Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            01. جدول الرسوم القنصلية ورسوم الخدمة
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3 px-4">نوع التأشيرة</th>
                <th className="py-3 px-4">الرسم القنصلي</th>
                <th className="py-3 px-4">رسوم المركز (BLS)</th>
                <th className="py-3 px-4">الإجمالي (أورو)</th>
                <th className="py-3 px-4">المقابل التقريبي (د.ج)</th>
                <th className="py-3 px-4">مدة المعالجة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {VISA_CATEGORIES.map((cat) => {
                const total = cat.consularFeeEur + cat.serviceFeeEur;
                const dzd = total * EUR_TO_DZD_OFFICIAL;
                return (
                  <tr key={cat.id}>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {cat.title}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      €{cat.consularFeeEur}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      €{cat.serviceFeeEur}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      €{total}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {dzd.toLocaleString('fr-DZ')} د.ج
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {cat.processingDays}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          الأطفال بين 6 و 12 سنة يستفيدون من رسم قنصلي مخفض (€45 لتأشيرة شنغن)، والأطفال دون 6 سنوات معفون من الرسم القنصلي.
        </div>
      </div>

      {/* Centers Grid */}
      <div className="space-y-3">
        <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
          02. عناوين وأوقات عمل المراكز والقنصليات
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {VISA_CENTERS.map((center) => (
            <div
              key={center.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {center.name}
                </h4>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {center.code}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{center.address}</p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {center.hours}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
            هل ملفك جاهز للتقديم؟
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            اختر الموعد المناسب واحصل فوراً على رقم المرجع ووصل التأكيد الرسمي.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToBooking}
          className="px-5 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          ابدأ تسجيل طلب الموعد
        </button>
      </div>
    </section>
  );
};
