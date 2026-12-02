import React, { useMemo, useState } from 'react';
import {
  Building2,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { Customer, RentalContract, ShopDatabase } from '../types/rental';
import {
  calculateContractTotals,
  formatDateArabic,
  formatMoney,
  getTodayISO,
} from '../utils/rentalMath';

interface CustomersViewProps {
  db: ShopDatabase;
  onAddCustomer: () => void;
  onEditCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onNewContractForCustomer: (customerId: string) => void;
  onOpenPaymentModal: (contract: RentalContract) => void;
  onOpenReceiptModal: (contract: RentalContract) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  db,
  onAddCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onNewContractForCustomer,
  onOpenPaymentModal,
  onOpenReceiptModal,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'contractor' | 'individual' | 'debt'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    db.customers[0]?.id ?? null,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const currency = db.settings.currency;

  const customerSummaries = useMemo(() => {
    return db.customers.map((customer) => {
      const custContracts = db.contracts.filter((c) => c.customerId === customer.id);
      let totalBilled = 0;
      let totalPaid = 0;
      let activeCount = 0;
      for (const c of custContracts) {
        const t = calculateContractTotals(c, todayISO);
        totalBilled += t.totalDue;
        totalPaid += t.totalPaid;
        if (c.status !== 'completed') activeCount++;
      }
      const balance = Math.max(0, totalBilled - totalPaid);
      return {
        customer,
        contracts: custContracts,
        totalBilled,
        totalPaid,
        balance,
        activeCount,
      };
    });
  }, [db.customers, db.contracts, todayISO]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerSummaries.filter((entry) => {
      if (typeFilter === 'contractor' && entry.customer.type !== 'contractor') return false;
      if (typeFilter === 'individual' && entry.customer.type !== 'individual') return false;
      if (typeFilter === 'debt' && entry.balance <= 0) return false;
      if (!q) return true;
      return (
        entry.customer.name.toLowerCase().includes(q) ||
        (entry.customer.company || '').toLowerCase().includes(q) ||
        entry.customer.phone.toLowerCase().includes(q) ||
        (entry.customer.nationalId || '').toLowerCase().includes(q)
      );
    });
  }, [customerSummaries, search, typeFilter]);

  const selectedEntry =
    customerSummaries.find((e) => e.customer.id === selectedCustomerId) ??
    filtered[0] ??
    null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم، المقاولة، الهاتف، أو رقم الهوية..."
            className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'contractor', label: 'مقاولون' },
                { id: 'individual', label: 'أفراد' },
                { id: 'debt', label: 'عليهم مستحقات' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-700 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة زبون</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-6 py-14 text-center">
          <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            لا يوجد زبائن مطابقون
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            أضف زبوناً أو مقاولاً لتسهيل إصدار العقود ومتابعة المستحقات.
          </p>
          <button
            type="button"
            onClick={onAddCustomer}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة زبون جديد</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Customer List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map(({ customer, balance, activeCount, contracts }) => {
              const isSelected = selectedEntry?.customer.id === customer.id;
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className={`w-full text-right px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-amber-50/70 dark:bg-amber-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {customer.type === 'contractor' ? (
                        <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : (
                        <User className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {customer.name}
                      </span>
                    </div>
                    {customer.company && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {customer.company}
                      </div>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>{customer.phone}</span>
                      <span aria-hidden="true">·</span>
                      <span>{contracts.length} عقود</span>
                      {activeCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400 font-semibold">
                            {activeCount} نشط
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      المستحقات
                    </div>
                    <div
                      className={`font-mono tabular-nums text-sm font-bold ${
                        balance > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatMoney(balance, currency)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Customer Detail Ledger */}
          {selectedEntry && (
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedEntry.customer.type === 'contractor' ? 'مقاول / شركة' : 'زبون فردي'}
                    {selectedEntry.customer.nationalId
                      ? ` · الهوية: ${selectedEntry.customer.nationalId}`
                      : ''}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {selectedEntry.customer.name}
                  </h3>
                  {selectedEntry.customer.company && (
                    <div className="text-sm text-slate-600 dark:text-slate-300">
                      {selectedEntry.customer.company}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <a
                      href={`tel:${selectedEntry.customer.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-200 hover:text-amber-600"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {selectedEntry.customer.phone}
                    </a>
                    {selectedEntry.customer.address && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{selectedEntry.customer.address}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNewContractForCustomer(selectedEntry.customer.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>عقد جديد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditCustomer(selectedEntry.customer)}
                    title="تعديل بيانات الزبون"
                    className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {selectedEntry.contracts.length === 0 && (
                    confirmDeleteId === selectedEntry.customer.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCustomer(selectedEntry.customer.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-md bg-red-600 text-white text-xs font-medium"
                      >
                        تأكيد الحذف
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedEntry.customer.id)}
                        title="حذف الزبون"
                        className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Financial Summary Strip */}
              <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">إجمالي المعاملات</div>
                  <div className="mt-1 font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                    {formatMoney(selectedEntry.totalBilled, currency)}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">المدفوع</div>
                  <div className="mt-1 font-mono tabular-nums text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {formatMoney(selectedEntry.totalPaid, currency)}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">الرصيد المتبقي</div>
                  <div
                    className={`mt-1 font-mono tabular-nums text-sm font-bold ${
                      selectedEntry.balance > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatMoney(selectedEntry.balance, currency)}
                  </div>
                </div>
              </div>

              {/* Contracts History */}
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                <div className="px-5 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  سجل عقود الزبون ({selectedEntry.contracts.length})
                </div>
                {selectedEntry.contracts.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    لا توجد عقود مسجلة لهذا الزبون بعد.
                  </div>
                ) : (
                  selectedEntry.contracts.map((contract) => {
                    const totals = calculateContractTotals(contract, todayISO);
                    return (
                      <div
                        key={contract.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenReceiptModal(contract)}
                              className="font-mono text-xs font-bold text-slate-900 dark:text-white hover:text-amber-600"
                            >
                              {contract.contractNumber}
                            </button>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                              {formatDateArabic(contract.startDate)}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span
                              className={`text-xs font-semibold ${
                                contract.status === 'completed'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : totals.isOverdue
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {contract.status === 'completed'
                                ? 'مكتمل'
                                : totals.isOverdue
                                  ? `متأخر ${totals.overdueDays} ي`
                                  : 'نشط'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                            {contract.items
                              .map((i) => `${i.equipmentName} (×${i.quantity})`)
                              .join(' · ')}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-left">
                            <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white">
                              {formatMoney(totals.totalDue, currency)}
                            </div>
                            {totals.remainingBalance > 0 && (
                              <div className="font-mono tabular-nums text-[11px] text-red-600 dark:text-red-400">
                                متبقي: {formatMoney(totals.remainingBalance, currency)}
                              </div>
                            )}
                          </div>
                          {totals.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(contract)}
                              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                            >
                              تسديد دفعة
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
