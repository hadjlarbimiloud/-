import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  CalendarClock,
  Check,
  Copy,
  PackageCheck,
  Phone,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import type { RentalContract, ShopDatabase } from '../types/rental';
import {
  calculateContractTotals,
  formatDateArabic,
  formatMoney,
  getAvailableQty,
  getRentedQtyForEquipment,
  getTodayISO,
} from '../utils/rentalMath';

interface OverviewViewProps {
  db: ShopDatabase;
  onOpenNewContract: (preselectedEquipmentId?: string) => void;
  onOpenReturnModal: (contract: RentalContract) => void;
  onOpenExtendModal: (contract: RentalContract) => void;
  onOpenReceiptModal: (contract: RentalContract) => void;
  onNavigate: (section: 'contracts' | 'equipment' | 'maintenance' | 'cashbox') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  db,
  onOpenNewContract,
  onOpenReturnModal,
  onOpenExtendModal,
  onOpenReceiptModal,
  onNavigate,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const todayISO = getTodayISO();
  const currentMonthPrefix = todayISO.slice(0, 7);
  const currency = db.settings.currency;

  const activeContracts = db.contracts.filter((c) => c.status !== 'completed');

  const rentedUnitsTotal = db.equipment.reduce(
    (sum, eq) => sum + getRentedQtyForEquipment(eq.id, db.contracts),
    0,
  );

  const overdueContracts = activeContracts.filter(
    (c) => calculateContractTotals(c, todayISO).isOverdue,
  );
  const dueTodayContracts = activeContracts.filter(
    (c) => calculateContractTotals(c, todayISO).isDueToday,
  );

  const urgentContracts = [...overdueContracts, ...dueTodayContracts];

  const monthlyIncome = db.contracts.reduce((sum, c) => {
    const monthPayments = c.payments
      .filter((p) => p.date.startsWith(currentMonthPrefix))
      .reduce((pSum, p) => pSum + p.amount, 0);
    return sum + monthPayments;
  }, 0);

  const heldDepositsTotal = activeContracts
    .filter((c) => c.depositStatus === 'held')
    .reduce((sum, c) => sum + c.depositAmount, 0);

  const totalOutstandingReceivables = db.contracts.reduce((sum, c) => {
    return sum + calculateContractTotals(c, todayISO).remainingBalance;
  }, 0);

  const openMaintenance = db.maintenance.filter((m) => m.status === 'open');

  const handleCopyReminder = async (contract: RentalContract) => {
    const totals = calculateContractTotals(contract, todayISO);
    const equipSummary = contract.items
      .filter((i) => i.quantity - i.returnedQty > 0)
      .map((i) => `${i.equipmentName} (×${i.quantity - i.returnedQty})`)
      .join('، ');
    const statusLine = totals.isOverdue
      ? `تجاوز موعد الإرجاع بـ ${totals.overdueDays} يوم`
      : 'موعد الإرجاع اليوم';
    const message = `السلام عليكم ${contract.customerName}، تذكير من ${db.settings.shopName} بخصوص العقد رقم ${contract.contractNumber} (${statusLine}). المعدات: ${equipSummary}. المستحقات الحالية: ${formatMoney(totals.remainingBalance, currency)}. شكراً لتعاونكم.`;
    try {
      await navigator.clipboard.writeText(message);
      setCopiedId(contract.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored safely
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Strip */}
      <section aria-label="ملخص المؤشرات اليومية">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              معدات مؤجرة حالياً
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                {rentedUnitsTotal}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {activeContracts.length} عقود مفتوحة
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              متأخرة وتسليم اليوم
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span
                className={`font-mono tabular-nums text-2xl font-bold ${
                  overdueContracts.length > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {urgentContracts.length}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {overdueContracts.length} متأخر · {dueTodayContracts.length} اليوم
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              مداخيل هذا الشهر
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatMoney(monthlyIncome, currency)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                مستحق: {formatMoney(totalOutstandingReceivables, currency)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              الكفالات المحتجزة
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                {formatMoney(heldDepositsTotal, currency)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                أمانات لدى المحل
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Operations Split: Urgent Returns + Fleet Status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Urgent Queue */}
        <section className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                المتابعة العاجلة للإرجاع والتحصيل
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                العقود التي انتهى موعدها أو يحين إرجاعها اليوم
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contracts')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>كل العقود</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentContracts.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <PackageCheck className="w-9 h-9 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                لا توجد عقود متأخرة أو مستحقة الإرجاع اليوم
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                جميع العقود النشطة ضمن مواعيدها المحددة.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {urgentContracts.map((contract) => {
                const totals = calculateContractTotals(contract, todayISO);
                const activeItems = contract.items.filter(
                  (i) => i.quantity - i.returnedQty > 0,
                );
                return (
                  <div
                    key={contract.id}
                    className="px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReceiptModal(contract)}
                            className="font-mono text-xs font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400"
                          >
                            {contract.contractNumber}
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {contract.customerName}
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          {totals.isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              متأخر {totals.overdueDays} يوم
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                              <CalendarClock className="w-3.5 h-3.5" />
                              موعد الإرجاع اليوم
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {activeItems
                            .map((i) => `${i.equipmentName} (×${i.quantity - i.returnedQty})`)
                            .join(' · ')}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                          <span className="font-mono tabular-nums">
                            الإرجاع المقرر: {formatDateArabic(contract.expectedReturnDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                            المتبقي: {formatMoney(totals.remainingBalance, currency)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center flex-wrap gap-2 shrink-0">
                        <a
                          href={`tel:${contract.customerPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          title="اتصال هاتفي"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>اتصال</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyReminder(contract)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          {copiedId === contract.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>نسخ تذكير</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenExtendModal(contract)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>تمديد</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReturnModal(contract)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-amber-700 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>إرجاع وتصفية</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Fleet Quick Availability & Maintenance */}
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                جاهزية المخزون السريع
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('equipment')}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
              >
                المخزون الكامل
              </button>
            </div>
            {db.equipment.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لم يتم إضافة معدات بعد.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {db.equipment.slice(0, 6).map((item) => {
                  const avail = getAvailableQty(item, db.contracts);
                  const pct = item.totalQty > 0 ? Math.round((avail / item.totalQty) * 100) : 0;
                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {item.name}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">
                            متاح {avail} / {item.totalQty}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatMoney(item.dailyRate, currency)}/يوم
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              avail === 0
                                ? 'bg-red-500'
                                : avail <= 1
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={avail === 0}
                        onClick={() => onOpenNewContract(item.id)}
                        className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                      >
                        تأجير
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                معدات قيد الصيانة
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('maintenance')}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
              >
                إدارة الصيانة
              </button>
            </div>
            {openMaintenance.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لا توجد معدات معطلة حالياً.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {openMaintenance.map((m) => (
                  <div key={m.id} className="px-5 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {m.equipmentName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        <Wrench className="w-3 h-3" />
                        ×{m.quantity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.issue}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
