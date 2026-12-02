import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Wrench } from 'lucide-react';
import type { MaintenanceRecord, ShopDatabase } from '../types/rental';
import { formatDateArabic, formatMoney } from '../utils/rentalMath';

interface MaintenanceViewProps {
  db: ShopDatabase;
  onAddMaintenance: () => void;
  onResolveMaintenance: (record: MaintenanceRecord, finalCost?: number) => Promise<void>;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  db,
  onAddMaintenance,
  onResolveMaintenance,
}) => {
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [costInput, setCostInput] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const currency = db.settings.currency;

  const filtered = useMemo(() => {
    return db.maintenance.filter((m) => {
      if (filter === 'open') return m.status === 'open';
      if (filter === 'resolved') return m.status === 'resolved';
      return true;
    });
  }, [db.maintenance, filter]);

  const totalCost = useMemo(
    () => db.maintenance.reduce((sum, m) => sum + m.cost, 0),
    [db.maintenance],
  );

  const openCount = db.maintenance.filter((m) => m.status === 'open').length;

  const handleConfirmResolve = async (rec: MaintenanceRecord) => {
    setSubmitting(true);
    try {
      const parsed = costInput.trim() === '' ? rec.cost : Math.max(0, Number(costInput) || 0);
      await onResolveMaintenance(rec, parsed);
      setResolvingId(null);
      setCostInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary & Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'all', label: `الكل (${db.maintenance.length})` },
                { id: 'open', label: `قيد الإصلاح (${openCount})` },
                { id: 'resolved', label: 'مكتملة' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            إجمالي مصاريف الصيانة:{' '}
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {formatMoney(totalCost, currency)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddMaintenance}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-700 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>تسجيل عطل / صيانة</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-6 py-14 text-center">
          <Wrench className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            لا توجد سجلات صيانة
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            يمكنك تحويل أي معدة معطلة إلى الصيانة لعدم تأجيرها لحين إصلاحها.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {rec.equipmentName}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                    الكمية: {rec.quantity}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  {rec.status === 'open' ? (
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      قيد الإصلاح
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      تم الإصلاح ({formatDateArabic(rec.completedDate || '')})
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{rec.issue}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums">
                    تاريخ الدخول: {formatDateArabic(rec.startDate)}
                  </span>
                  {rec.technician && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>الفني/الورشة: {rec.technician}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                    التكلفة: {formatMoney(rec.cost, currency)}
                  </span>
                </div>
              </div>

              {rec.status === 'open' && (
                <div className="shrink-0">
                  {resolvingId === rec.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={costInput}
                        onChange={(e) => setCostInput(e.target.value)}
                        placeholder={`التكلفة (${currency})`}
                        className="w-32 px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleConfirmResolve(rec)}
                        className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        تأكيد الإرجاع للمخزون
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResolvingId(null);
                          setCostInput('');
                        }}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setResolvingId(rec.id);
                        setCostInput(String(rec.cost));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>إتمام الصيانة وإرجاع للمخزون</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
