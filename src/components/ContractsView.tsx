import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  ClipboardList,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { RentalContract, ShopDatabase } from '../types/rental';
import {
  calculateContractTotals,
  formatDateArabic,
  formatMoney,
  getTodayISO,
} from '../utils/rentalMath';

interface ContractsViewProps {
  db: ShopDatabase;
  onOpenNewContract: () => void;
  onOpenReturnModal: (contract: RentalContract) => void;
  onOpenPaymentModal: (contract: RentalContract) => void;
  onOpenExtendModal: (contract: RentalContract) => void;
  onOpenReceiptModal: (contract: RentalContract) => void;
  onDeleteContract: (contractId: string) => void;
}

type ContractFilter = 'all' | 'active' | 'overdue' | 'partial' | 'completed';

export const ContractsView: React.FC<ContractsViewProps> = ({
  db,
  onOpenNewContract,
  onOpenReturnModal,
  onOpenPaymentModal,
  onOpenExtendModal,
  onOpenReceiptModal,
  onDeleteContract,
}) => {
  const [filter, setFilter] = useState<ContractFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const currency = db.settings.currency;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.contracts.filter((contract) => {
      const totals = calculateContractTotals(contract, todayISO);
      if (filter === 'active' && contract.status === 'completed') return false;
      if (filter === 'overdue' && !totals.isOverdue) return false;
      if (filter === 'partial' && contract.status !== 'partial') return false;
      if (filter === 'completed' && contract.status !== 'completed') return false;

      if (!q) return true;
      const itemNames = contract.items.map((i) => i.equipmentName.toLowerCase()).join(' ');
      return (
        contract.contractNumber.toLowerCase().includes(q) ||
        contract.customerName.toLowerCase().includes(q) ||
        contract.customerPhone.toLowerCase().includes(q) ||
        contract.siteAddress.toLowerCase().includes(q) ||
        itemNames.includes(q)
      );
    });
  }, [db.contracts, filter, search, todayISO]);

  const counts = useMemo(() => {
    let active = 0;
    let overdue = 0;
    let partial = 0;
    let completed = 0;
    for (const c of db.contracts) {
      const t = calculateContractTotals(c, todayISO);
      if (c.status !== 'completed') active++;
      if (t.isOverdue) overdue++;
      if (c.status === 'partial') partial++;
      if (c.status === 'completed') completed++;
    }
    return { all: db.contracts.length, active, overdue, partial, completed };
  }, [db.contracts, todayISO]);

  const renderStatusLabel = (contract: RentalContract) => {
    const totals = calculateContractTotals(contract, todayISO);
    if (contract.status === 'completed') {
      return (
        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          مكتمل ومصفّى
        </span>
      );
    }
    if (totals.isOverdue) {
      return (
        <span className="text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
          متأخر ({totals.overdueDays} ي)
        </span>
      );
    }
    if (totals.isDueToday) {
      return (
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
          يُرجع اليوم
        </span>
      );
    }
    if (contract.status === 'partial') {
      return (
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
          إرجاع جزئي
        </span>
      );
    }
    return (
      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
        ساري المفعول
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: `الكل (${counts.all})` },
              { id: 'active', label: `النشطة (${counts.active})` },
              { id: 'overdue', label: `المتأخرة (${counts.overdue})` },
              { id: 'partial', label: `إرجاع جزئي (${counts.partial})` },
              { id: 'completed', label: `المكتملة (${counts.completed})` },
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

        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم العقد، الزبون، الهاتف، أو المعدة..."
            className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-6 py-14 text-center">
          <ClipboardList className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            لا توجد عقود مطابقة
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            أنشئ عقد كراء جديد لبدء تتبع خروج المعدات والمدفوعات.
          </p>
          <button
            type="button"
            onClick={onOpenNewContract}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
          >
            <Plus className="w-4 h-4" />
            <span>عقد كراء جديد</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop High-Density Table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 whitespace-nowrap">العقد</th>
                    <th className="py-3 px-4 whitespace-nowrap">الزبون والورشة</th>
                    <th className="py-3 px-4 whitespace-nowrap">المعدات</th>
                    <th className="py-3 px-4 whitespace-nowrap">المدة والتاريخ</th>
                    <th className="py-3 px-4 whitespace-nowrap text-left">الإجمالي</th>
                    <th className="py-3 px-4 whitespace-nowrap text-left">المتبقي</th>
                    <th className="py-3 px-4 whitespace-nowrap">الحالة</th>
                    <th className="py-3 px-4 whitespace-nowrap text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filtered.map((contract) => {
                    const totals = calculateContractTotals(contract, todayISO);
                    return (
                      <tr
                        key={contract.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenReceiptModal(contract)}
                            className="font-mono text-xs font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400"
                          >
                            {contract.contractNumber}
                          </button>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                            كفالة: {formatMoney(contract.depositAmount, currency)}
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top max-w-[200px]">
                          <div className="font-medium text-slate-900 dark:text-white truncate">
                            {contract.customerName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {contract.siteAddress}
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top max-w-[240px]">
                          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-0.5">
                            {contract.items.map((item) => {
                              const rem = item.quantity - item.returnedQty;
                              return (
                                <div key={item.equipmentId} className="truncate">
                                  {item.equipmentName}{' '}
                                  <span className="font-mono tabular-nums text-slate-500">
                                    (×{item.quantity}
                                    {contract.status === 'partial' && rem > 0
                                      ? `، متبقي ${rem}`
                                      : ''}
                                    )
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top whitespace-nowrap text-xs">
                          <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {formatDateArabic(contract.startDate)} ←{' '}
                            {formatDateArabic(
                              contract.actualReturnDate || contract.expectedReturnDate,
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                            {totals.billableDays} يوم
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top whitespace-nowrap text-left font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {formatMoney(totals.totalDue, currency)}
                        </td>

                        <td className="py-3 px-4 align-top whitespace-nowrap text-left font-mono tabular-nums">
                          <span
                            className={
                              totals.remainingBalance > 0
                                ? 'font-bold text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }
                          >
                            {formatMoney(totals.remainingBalance, currency)}
                          </span>
                        </td>

                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          {renderStatusLabel(contract)}
                        </td>

                        <td className="py-3 px-4 align-top whitespace-nowrap text-left">
                          {confirmDeleteId === contract.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteContract(contract.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded bg-red-600 text-white text-xs font-medium"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              {contract.status !== 'completed' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onOpenReturnModal(contract)}
                                    title="إرجاع وتصفية"
                                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onOpenExtendModal(contract)}
                                    title="تمديد المدة"
                                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                                  >
                                    <CalendarClock className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              {totals.remainingBalance > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onOpenPaymentModal(contract)}
                                  title="تسجيل دفعة"
                                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-700 dark:text-emerald-400"
                                >
                                  <Banknote className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenReceiptModal(contract)}
                                title="معاينة وطباعة الوصل"
                                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(contract.id)}
                                title="حذف العقد"
                                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile List View */}
          <div className="md:hidden space-y-3">
            {filtered.map((contract) => {
              const totals = calculateContractTotals(contract, todayISO);
              return (
                <div
                  key={contract.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {contract.contractNumber}
                    </span>
                    {renderStatusLabel(contract)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {contract.customerName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {contract.items
                        .map((i) => `${i.equipmentName} (×${i.quantity})`)
                        .join(' · ')}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-mono tabular-nums text-slate-500">
                      {formatDateArabic(contract.startDate)} ←{' '}
                      {formatDateArabic(contract.expectedReturnDate)}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                      متبقي: {formatMoney(totals.remainingBalance, currency)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {contract.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onOpenReturnModal(contract)}
                        className="flex-1 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-medium"
                      >
                        إرجاع وتصفية
                      </button>
                    )}
                    {totals.remainingBalance > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenPaymentModal(contract)}
                        className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                      >
                        دفعة
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenReceiptModal(contract)}
                      className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      الوصل
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
