import React, { useMemo, useState } from 'react';
import { Banknote, Printer, Search } from 'lucide-react';
import type { PaymentMethod, RentalContract, ShopDatabase } from '../types/rental';
import {
  calculateContractTotals,
  formatDateArabic,
  formatMoney,
  getTodayISO,
} from '../utils/rentalMath';

interface CashboxViewProps {
  db: ShopDatabase;
  onOpenPaymentModal: (contract: RentalContract) => void;
  onOpenReceiptModal: (contract: RentalContract) => void;
}

interface PaymentEntry {
  id: string;
  contract: RentalContract;
  amount: number;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export const CashboxView: React.FC<CashboxViewProps> = ({
  db,
  onOpenPaymentModal,
  onOpenReceiptModal,
}) => {
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [search, setSearch] = useState('');

  const todayISO = getTodayISO();
  const currency = db.settings.currency;

  const allPayments = useMemo<PaymentEntry[]>(() => {
    const list: PaymentEntry[] = [];
    for (const contract of db.contracts) {
      for (const p of contract.payments) {
        list.push({
          id: p.id,
          contract,
          amount: p.amount,
          method: p.method,
          date: p.date,
          note: p.note,
        });
      }
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [db.contracts]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPayments.filter((entry) => {
      if (methodFilter !== 'all' && entry.method !== methodFilter) return false;
      if (!q) return true;
      return (
        entry.contract.contractNumber.toLowerCase().includes(q) ||
        entry.contract.customerName.toLowerCase().includes(q) ||
        (entry.note || '').toLowerCase().includes(q)
      );
    });
  }, [allPayments, methodFilter, search]);

  const metrics = useMemo(() => {
    let totalCollected = 0;
    let cashCollected = 0;
    let totalReceivables = 0;
    let heldDeposits = 0;

    for (const c of db.contracts) {
      const totals = calculateContractTotals(c, todayISO);
      totalReceivables += totals.remainingBalance;
      if (c.status !== 'completed' && c.depositStatus === 'held') {
        heldDeposits += c.depositAmount;
      }
      for (const p of c.payments) {
        totalCollected += p.amount;
        if (p.method === 'نقدي') {
          cashCollected += p.amount;
        }
      }
    }

    const maintenanceCosts = db.maintenance.reduce((sum, m) => sum + m.cost, 0);
    const netOperational = totalCollected - maintenanceCosts;

    return {
      totalCollected,
      cashCollected,
      totalReceivables,
      heldDeposits,
      maintenanceCosts,
      netOperational,
    };
  }, [db.contracts, db.maintenance, todayISO]);

  const contractsWithBalance = useMemo(() => {
    return db.contracts
      .map((contract) => ({
        contract,
        totals: calculateContractTotals(contract, todayISO),
      }))
      .filter((entry) => entry.totals.remainingBalance > 0);
  }, [db.contracts, todayISO]);

  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي المداخيل المحصلة
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatMoney(metrics.totalCollected, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            منها نقدي: {formatMoney(metrics.cashCollected, currency)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            مستحقات قيد التحصيل
          </div>
          <div
            className={`mt-2 font-mono tabular-nums text-2xl font-bold ${
              metrics.totalReceivables > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatMoney(metrics.totalReceivables, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            لدى {contractsWithBalance.length} عقود
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            مصاريف الصيانة
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {formatMoney(metrics.maintenanceCosts, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            الصافي التقديري: {formatMoney(metrics.netOperational, currency)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            أمانات الكفالات المحتجزة
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {formatMoney(metrics.heldDeposits, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            تُرد للزبائن عند الإرجاع السليم
          </div>
        </div>
      </div>

      {/* Outstanding Receivables Quick Collect */}
      {contractsWithBalance.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              عقود بها رصيد متبقي للتحصيل
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {contractsWithBalance.map(({ contract, totals }) => (
              <div
                key={contract.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => onOpenReceiptModal(contract)}
                      className="font-mono text-xs font-bold text-slate-900 dark:text-white hover:text-amber-600"
                    >
                      {contract.contractNumber}
                    </button>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {contract.customerName}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {contract.customerPhone}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    الإجمالي: {formatMoney(totals.totalDue, currency)} · المدفوع:{' '}
                    {formatMoney(totals.totalPaid, currency)}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums text-sm font-bold text-red-600 dark:text-red-400">
                    متبقي: {formatMoney(totals.remainingBalance, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPaymentModal(contract)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>تحصيل دفعة</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Payments Ledger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'كل الدفعات' },
                { id: 'نقدي', label: 'نقدي' },
                { id: 'تحويل بنكي', label: 'تحويل بنكي' },
                { id: 'صك', label: 'صك' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMethodFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  methodFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برقم العقد أو الزبون أو البيان..."
              className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Banknote className="w-9 h-9 text-slate-400 mx-auto mb-2" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              لا توجد عمليات دفع مطابقة
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              ستظهر هنا جميع الدفعات المالية المسجلة في عقود الكراء.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">التاريخ</th>
                  <th className="py-3 px-4 whitespace-nowrap">العقد</th>
                  <th className="py-3 px-4 whitespace-nowrap">الزبون</th>
                  <th className="py-3 px-4 whitespace-nowrap">طريقة الدفع</th>
                  <th className="py-3 px-4 whitespace-nowrap">البيان</th>
                  <th className="py-3 px-4 whitespace-nowrap text-left">المبلغ</th>
                  <th className="py-3 px-4 whitespace-nowrap text-left">الوصل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredPayments.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatDateArabic(entry.date)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {entry.contract.contractNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-900 dark:text-white whitespace-nowrap">
                      {entry.contract.customerName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {entry.method}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-[260px] truncate">
                      {entry.note || 'دفعة مالية'}
                    </td>
                    <td className="py-3 px-4 text-left font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatMoney(entry.amount, currency)}
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenReceiptModal(entry.contract)}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        title="عرض الوصل"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
