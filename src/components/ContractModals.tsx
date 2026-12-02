import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, Trash2, X } from 'lucide-react';
import type {
  Customer,
  DepositStatus,
  PaymentMethod,
  RentalContract,
  ShopDatabase,
} from '../types/rental';
import {
  addDaysISO,
  calculateContractTotals,
  diffDays,
  formatDateArabic,
  formatMoney,
  getAvailableQty,
  getTodayISO,
} from '../utils/rentalMath';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-2xl',
  children,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl my-8 overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/* ---------------- 1. New Contract Modal ---------------- */

interface NewContractModalProps {
  db: ShopDatabase;
  initialEquipmentId?: string;
  initialCustomerId?: string;
  onClose: () => void;
  onQuickAddCustomer: (payload: Omit<Customer, 'id' | 'createdAt'>) => Promise<Customer>;
  onCreateContract: (payload: {
    customerId: string;
    siteAddress?: string;
    startDate: string;
    expectedReturnDate: string;
    items: Array<{ equipmentId: string; quantity: number; dailyRate: number }>;
    deliveryFee?: number;
    discount?: number;
    depositAmount?: number;
    depositDocument?: string;
    initialPayment?: number;
    paymentMethod?: PaymentMethod;
    notes?: string;
  }) => Promise<void>;
}

export const NewContractModal: React.FC<NewContractModalProps> = ({
  db,
  initialEquipmentId,
  initialCustomerId,
  onClose,
  onQuickAddCustomer,
  onCreateContract,
}) => {
  const todayISO = getTodayISO();
  const currency = db.settings.currency;

  const availableEquipment = useMemo(
    () =>
      db.equipment
        .map((eq) => ({ eq, avail: getAvailableQty(eq, db.contracts) }))
        .filter((x) => x.avail > 0),
    [db.equipment, db.contracts],
  );

  const defaultEquip =
    availableEquipment.find((x) => x.eq.id === initialEquipmentId)?.eq ??
    availableEquipment[0]?.eq;

  const [customerId, setCustomerId] = useState(
    initialCustomerId || db.customers[0]?.id || '',
  );
  const [showQuickCust, setShowQuickCust] = useState(db.customers.length === 0);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustType, setNewCustType] = useState<'contractor' | 'individual'>('individual');
  const [newCustCompany, setNewCustCompany] = useState('');

  const [siteAddress, setSiteAddress] = useState('');
  const [startDate, setStartDate] = useState(todayISO);
  const [expectedReturnDate, setExpectedReturnDate] = useState(addDaysISO(todayISO, 3));

  const [lines, setLines] = useState<
    Array<{ equipmentId: string; quantity: number; dailyRate: number }>
  >(() =>
    defaultEquip
      ? [{ equipmentId: defaultEquip.id, quantity: 1, dailyRate: defaultEquip.dailyRate }]
      : [],
  );

  const [deliveryFee, setDeliveryFee] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [depositDocument, setDepositDocument] = useState('بطاقة التعريف الوطنية');
  const [depositAmount, setDepositAmount] = useState(() =>
    defaultEquip ? String(defaultEquip.depositPerUnit) : '0',
  );
  const [depositManuallyEdited, setDepositManuallyEdited] = useState(false);

  const [initialPayment, setInitialPayment] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('نقدي');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const suggestedDeposit = useMemo(() => {
    return lines.reduce((sum, line) => {
      const eq = db.equipment.find((e) => e.id === line.equipmentId);
      return sum + (eq ? eq.depositPerUnit * line.quantity : 0);
    }, 0);
  }, [lines, db.equipment]);

  useEffect(() => {
    if (!depositManuallyEdited) {
      setDepositAmount(String(suggestedDeposit));
    }
  }, [suggestedDeposit, depositManuallyEdited]);

  const plannedDays = diffDays(startDate, expectedReturnDate);
  const itemsSubtotal = lines.reduce(
    (sum, line) => sum + line.quantity * line.dailyRate * plannedDays,
    0,
  );
  const estimatedTotal = Math.max(
    0,
    itemsSubtotal + (Number(deliveryFee) || 0) - (Number(discount) || 0),
  );

  const handleAddLine = () => {
    const unused = availableEquipment.find(
      (x) => !lines.some((l) => l.equipmentId === x.eq.id),
    );
    const pick = unused?.eq ?? availableEquipment[0]?.eq;
    if (!pick) return;
    setLines((prev) => [
      ...prev,
      { equipmentId: pick.id, quantity: 1, dailyRate: pick.dailyRate },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (lines.length === 0) {
      setError('يرجى إضافة معدة واحدة على الأقل.');
      return;
    }

    setSubmitting(true);
    try {
      let targetCustomerId = customerId;
      if (showQuickCust) {
        if (!newCustName.trim() || !newCustPhone.trim()) {
          throw new Error('يرجى إدخال اسم الزبون ورقم الهاتف.');
        }
        const created = await onQuickAddCustomer({
          name: newCustName.trim(),
          phone: newCustPhone.trim(),
          type: newCustType,
          company: newCustCompany.trim() || undefined,
          address: siteAddress.trim() || undefined,
        });
        targetCustomerId = created.id;
      }

      if (!targetCustomerId) {
        throw new Error('يرجى اختيار زبون أو إضافة زبون جديد.');
      }

      await onCreateContract({
        customerId: targetCustomerId,
        siteAddress: siteAddress.trim() || undefined,
        startDate,
        expectedReturnDate,
        items: lines,
        deliveryFee: Math.max(0, Number(deliveryFee) || 0),
        discount: Math.max(0, Number(discount) || 0),
        depositAmount: Math.max(0, Number(depositAmount) || 0),
        depositDocument,
        initialPayment: Math.max(0, Number(initialPayment) || 0),
        paymentMethod,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء العقد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="إنشاء عقد كراء جديد"
      subtitle="حدد الزبون والمعدات ومدة الكراء والكفالة"
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Customer Section */}
        <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              بيانات الزبون والورشة
            </label>
            <button
              type="button"
              onClick={() => setShowQuickCust((s) => !s)}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
            >
              {showQuickCust ? 'اختيار زبون مسجل' : '+ تسجيل زبون جديد سريعاً'}
            </button>
          </div>

          {showQuickCust ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                placeholder="اسم الزبون الكامل *"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <input
                type="text"
                required
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                placeholder="رقم الهاتف *"
                className="px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <select
                value={newCustType}
                onChange={(e) => setNewCustType(e.target.value as 'contractor' | 'individual')}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <option value="individual">زبون فردي</option>
                <option value="contractor">مقاول / شركة</option>
              </select>
              <input
                type="text"
                value={newCustCompany}
                onChange={(e) => setNewCustCompany(e.target.value)}
                placeholder="اسم المقاولة (اختياري)"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {db.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.company ? `(${c.company})` : ''} — {c.phone}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={siteAddress}
                onChange={(e) => setSiteAddress(e.target.value)}
                placeholder="عنوان الورشة / موقع العمل"
                className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          )}

          {showQuickCust && (
            <input
              type="text"
              value={siteAddress}
              onChange={(e) => setSiteAddress(e.target.value)}
              placeholder="عنوان الورشة / موقع العمل"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          )}
        </div>

        {/* Dates */}
        <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                تاريخ الخروج
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (expectedReturnDate < e.target.value) {
                    setExpectedReturnDate(addDaysISO(e.target.value, 1));
                  }
                }}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                تاريخ الإرجاع المتوقع ({plannedDays} يوم)
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">مدة سريعة:</span>
            {[
              { days: 1, label: 'يوم واحد' },
              { days: 3, label: '3 أيام' },
              { days: 7, label: 'أسبوع' },
              { days: 15, label: '15 يوم' },
              { days: 30, label: 'شهر' },
            ].map((preset) => (
              <button
                key={preset.days}
                type="button"
                onClick={() => setExpectedReturnDate(addDaysISO(startDate, preset.days))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Equipment Lines */}
        <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              المعدات المؤجرة
            </label>
            <button
              type="button"
              disabled={availableEquipment.length === 0}
              onClick={handleAddLine}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة معدة أخرى</span>
            </button>
          </div>

          {availableEquipment.length === 0 ? (
            <div className="rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 p-3 text-xs text-amber-800 dark:text-amber-300">
              لا توجد معدات متاحة حالياً في المخزون للتأجير.
            </div>
          ) : (
            <div className="space-y-2.5">
              {lines.map((line, index) => {
                const selectedEquip = db.equipment.find((e) => e.id === line.equipmentId);
                const maxAvail = selectedEquip ? getAvailableQty(selectedEquip, db.contracts) : 1;
                return (
                  <div
                    key={`${line.equipmentId}-${index}`}
                    className="grid grid-cols-12 gap-2 items-center"
                  >
                    <select
                      value={line.equipmentId}
                      onChange={(e) => {
                        const eq = db.equipment.find((item) => item.id === e.target.value);
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === index
                              ? {
                                  equipmentId: e.target.value,
                                  quantity: 1,
                                  dailyRate: eq?.dailyRate ?? l.dailyRate,
                                }
                              : l,
                          ),
                        );
                      }}
                      className="col-span-12 sm:col-span-6 px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                    >
                      {availableEquipment.map(({ eq, avail }) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.name} (متاح: {avail})
                        </option>
                      ))}
                    </select>

                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        max={maxAvail}
                        value={line.quantity}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(maxAvail, Number(e.target.value) || 1));
                          setLines((prev) =>
                            prev.map((l, i) => (i === index ? { ...l, quantity: val } : l)),
                          );
                        }}
                        title="الكمية"
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </div>

                    <div className="col-span-6 sm:col-span-3">
                      <input
                        type="number"
                        min={0}
                        value={line.dailyRate}
                        onChange={(e) => {
                          const rate = Math.max(0, Number(e.target.value) || 0);
                          setLines((prev) =>
                            prev.map((l, i) => (i === index ? { ...l, dailyRate: rate } : l)),
                          );
                        }}
                        title={`السعر اليومي (${currency})`}
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== index))
                        }
                        className="p-2 rounded text-slate-400 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Financials & Deposit */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              مصاريف النقل والتوصيل ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              تخفيض / خصم ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              مبلغ الكفالة / الضمان ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={depositAmount}
              onChange={(e) => {
                setDepositManuallyEdited(true);
                setDepositAmount(e.target.value);
              }}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              وثيقة الضمان
            </label>
            <select
              value={depositDocument}
              onChange={(e) => setDepositDocument(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="بطاقة التعريف الوطنية">بطاقة التعريف الوطنية</option>
              <option value="رخصة السياقة">رخصة السياقة</option>
              <option value="صك ضمان">صك ضمان</option>
              <option value="جواز السفر">جواز السفر</option>
              <option value="كفالة نقدية فقط">كفالة نقدية فقط</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              التسبيق / الدفعة الأولى ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={initialPayment}
              onChange={(e) => setInitialPayment(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              طريقة الدفع
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="نقدي">نقدي</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="صك">صك</option>
            </select>
          </div>
        </div>

        <div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظات إضافية (حالة المعدة عند التسليم، اسم السائق...)"
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        {/* Summary Footer */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="text-slate-500 dark:text-slate-400">
              التكلفة التقديرية لمدة{' '}
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {plannedDays}
              </span>{' '}
              أيام
            </div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              {formatMoney(estimatedTotal, currency)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || availableEquipment.length === 0}
              className="px-5 py-2 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? 'جاري الحفظ...' : 'تأكيد وإصدار العقد'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 2. Return & Settle Modal ---------------- */

interface ReturnContractModalProps {
  contract: RentalContract;
  currency: string;
  onClose: () => void;
  onSubmitReturn: (
    contractId: string,
    payload: {
      returnDate: string;
      billedDaysOverride?: number;
      damageFee?: number;
      discount?: number;
      depositStatus?: DepositStatus;
      finalPayment?: number;
      paymentMethod?: PaymentMethod;
      items: Array<{ equipmentId: string; returnNowQty: number; conditionOnReturn?: string }>;
    },
  ) => Promise<void>;
}

export const ReturnContractModal: React.FC<ReturnContractModalProps> = ({
  contract,
  currency,
  onClose,
  onSubmitReturn,
}) => {
  const todayISO = getTodayISO();
  const baseTotals = calculateContractTotals(contract, todayISO);

  const [returnDate, setReturnDate] = useState(todayISO);
  const [billedDays, setBilledDays] = useState(String(baseTotals.elapsedDays));
  const [damageFee, setDamageFee] = useState(String(contract.damageFee));
  const [discount, setDiscount] = useState(String(contract.discount));
  const [depositStatus, setDepositStatus] = useState<DepositStatus>('returned');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('نقدي');

  const [itemReturns, setItemReturns] = useState(() =>
    contract.items.map((item) => ({
      equipmentId: item.equipmentId,
      equipmentName: item.equipmentName,
      remaining: Math.max(0, item.quantity - item.returnedQty),
      returnNowQty: Math.max(0, item.quantity - item.returnedQty),
      conditionOnReturn: 'سليمة ونظيفة',
    })),
  );

  const daysNum = Math.max(1, Number(billedDays) || 1);
  const itemsSubtotal = contract.items.reduce(
    (sum, item) => sum + item.quantity * item.dailyRate * daysNum,
    0,
  );
  const recalculatedTotal = Math.max(
    0,
    itemsSubtotal +
      contract.deliveryFee +
      (Number(damageFee) || 0) -
      (Number(discount) || 0),
  );
  const remainingDue = Math.max(0, recalculatedTotal - baseTotals.totalPaid);

  const [finalPayment, setFinalPayment] = useState(String(remainingDue));
  const [finalPayEdited, setFinalPayEdited] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!finalPayEdited) {
      setFinalPayment(String(remainingDue));
    }
  }, [remainingDue, finalPayEdited]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmitReturn(contract.id, {
        returnDate,
        billedDaysOverride: daysNum,
        damageFee: Math.max(0, Number(damageFee) || 0),
        discount: Math.max(0, Number(discount) || 0),
        depositStatus,
        finalPayment: Math.max(0, Number(finalPayment) || 0),
        paymentMethod,
        items: itemReturns.map((r) => ({
          equipmentId: r.equipmentId,
          returnNowQty: r.returnNowQty,
          conditionOnReturn: r.conditionOnReturn,
        })),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الإرجاع.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={`إرجاع وتصفية العقد ${contract.contractNumber}`}
      subtitle={`الزبون: ${contract.customerName} · الكفالة المحتجزة: ${formatMoney(contract.depositAmount, currency)} (${contract.depositDocument})`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Equipment Return Quantities */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            الكميات المسترجعة وحالة المعدات
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {itemReturns.map((row, idx) => (
              <div
                key={row.equipmentId}
                className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <div className="sm:col-span-5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {row.equipmentName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    متبقي عند الزبون: {row.remaining}
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="number"
                    min={0}
                    max={row.remaining}
                    disabled={row.remaining === 0}
                    value={row.returnNowQty}
                    onChange={(e) => {
                      const val = Math.max(
                        0,
                        Math.min(row.remaining, Number(e.target.value) || 0),
                      );
                      setItemReturns((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, returnNowQty: val } : r)),
                      );
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={row.conditionOnReturn}
                    onChange={(e) =>
                      setItemReturns((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, conditionOnReturn: e.target.value } : r,
                        ),
                      )
                    }
                    placeholder="حالة المعدة"
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Billing Adjustments */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              تاريخ الإرجاع
            </label>
            <input
              type="date"
              value={returnDate}
              onChange={(e) => {
                setReturnDate(e.target.value);
                setBilledDays(String(diffDays(contract.startDate, e.target.value)));
              }}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              الأيام المحتسبة
            </label>
            <input
              type="number"
              min={1}
              value={billedDays}
              onChange={(e) => setBilledDays(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              تعويض أضرار ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={damageFee}
              onChange={(e) => setDamageFee(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              خصم إضافي ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
        </div>

        {/* Final Settlement */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              حالة الكفالة عند الإرجاع
            </label>
            <select
              value={depositStatus}
              onChange={(e) => setDepositStatus(e.target.value as DepositStatus)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="returned">إرجاع الكفالة للزبون</option>
              <option value="deducted">اقتطاع من الكفالة لتغطية العجز/الأضرار</option>
              <option value="held">إبقاء الكفالة محتجزة مؤقتاً</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              الدفعة المحصلة الآن ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={finalPayment}
              onChange={(e) => {
                setFinalPayEdited(true);
                setFinalPayment(e.target.value);
              }}
              className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              طريقة التحصيل
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="نقدي">نقدي</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="صك">صك</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-x-3 space-x-reverse font-mono tabular-nums">
            <span>الإجمالي النهائي: {formatMoney(recalculatedTotal, currency)}</span>
            <span>·</span>
            <span>المدفوع مسبقاً: {formatMoney(baseTotals.totalPaid, currency)}</span>
            <span>·</span>
            <span className="font-bold text-amber-700 dark:text-amber-400">
              المتبقي: {formatMoney(remainingDue, currency)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-700 disabled:opacity-50"
            >
              {submitting ? 'جاري التصفية...' : 'تأكيد الإرجاع'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 3. Payment Modal ---------------- */

interface PaymentModalProps {
  contract: RentalContract;
  currency: string;
  onClose: () => void;
  onSubmitPayment: (
    contractId: string,
    payload: { amount: number; method: PaymentMethod; date: string; note?: string },
  ) => Promise<void>;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  contract,
  currency,
  onClose,
  onSubmitPayment,
}) => {
  const totals = calculateContractTotals(contract);
  const [amount, setAmount] = useState(String(totals.remainingBalance));
  const [method, setMethod] = useState<PaymentMethod>('نقدي');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmitPayment(contract.id, {
        amount: Number(amount) || 0,
        method,
        date,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدفعة.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={`تسجيل دفعة للعقد ${contract.contractNumber}`}
      subtitle={`الزبون: ${contract.customerName} · الرصيد المتبقي: ${formatMoney(totals.remainingBalance, currency)}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              المبلغ المدفوع ({currency})
            </label>
            <button
              type="button"
              onClick={() => setAmount(String(totals.remainingBalance))}
              className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
            >
              كامل المتبقي
            </button>
          </div>
          <input
            type="number"
            min={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              طريقة الدفع
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="نقدي">نقدي</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="صك">صك</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              التاريخ
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            ملاحظة (اختياري)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="دفعة حساب..."
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'جاري التسجيل...' : 'حفظ الدفعة'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 4. Extend Contract Modal ---------------- */

interface ExtendContractModalProps {
  contract: RentalContract;
  onClose: () => void;
  onExtend: (
    contractId: string,
    payload: { expectedReturnDate: string; note?: string },
  ) => Promise<void>;
}

export const ExtendContractModal: React.FC<ExtendContractModalProps> = ({
  contract,
  onClose,
  onExtend,
}) => {
  const [newDate, setNewDate] = useState(addDaysISO(contract.expectedReturnDate, 3));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onExtend(contract.id, {
        expectedReturnDate: newDate,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تمديد العقد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={`تمديد مدة العقد ${contract.contractNumber}`}
      subtitle={`الزبون: ${contract.customerName} · الموعد الحالي: ${formatDateArabic(contract.expectedReturnDate)}`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            تاريخ الإرجاع الجديد
          </label>
          <input
            type="date"
            min={contract.startDate}
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
          <div className="flex items-center gap-1.5 mt-2">
            {[1, 3, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setNewDate(addDaysISO(contract.expectedReturnDate, d))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                +{d} يوم
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            سبب التمديد (اختياري)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="تمديد بطلب المقاول عبر الهاتف..."
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'جاري الحفظ...' : 'حفظ الموعد الجديد'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 5. Printable Receipt / Contract Modal ---------------- */

interface ReceiptModalProps {
  contract: RentalContract;
  db: ShopDatabase;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ contract, db, onClose }) => {
  const totals = calculateContractTotals(contract);
  const currency = db.settings.currency;

  const depositStatusText =
    contract.depositStatus === 'returned'
      ? 'مُسترجعة للزبون'
      : contract.depositStatus === 'deducted'
        ? 'مقتطعة'
        : 'محتجزة لدى المحل';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white text-slate-900 border border-slate-200 rounded-lg shadow-xl my-8 overflow-hidden print:shadow-none print:border-0 print:my-0 print:max-w-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Action Bar (hidden when printing) */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between no-print">
          <span className="text-xs font-semibold text-slate-700">
            معاينة وصل وعقد الكراء — {contract.contractNumber}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الوصل</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 text-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {db.settings.shopName}
              </h2>
              {db.settings.address && (
                <div className="text-xs text-slate-600 mt-1">{db.settings.address}</div>
              )}
              {db.settings.phone && (
                <div className="text-xs text-slate-600 font-mono mt-0.5">
                  هاتف: {db.settings.phone}
                </div>
              )}
            </div>
            <div className="text-right sm:text-left">
              <div className="text-xs text-slate-500">عقد / وصل كراء معدات</div>
              <div className="font-mono text-lg font-bold text-slate-900">
                {contract.contractNumber}
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                التاريخ: {formatDateArabic(contract.startDate)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-md border border-slate-200">
            <div className="space-y-1">
              <div>
                <span className="text-slate-500">المستأجر: </span>
                <span className="font-bold text-slate-900">{contract.customerName}</span>
              </div>
              <div>
                <span className="text-slate-500">الهاتف: </span>
                <span className="font-mono text-slate-800">{contract.customerPhone}</span>
              </div>
              <div>
                <span className="text-slate-500">موقع الورشة: </span>
                <span className="text-slate-800">{contract.siteAddress}</span>
              </div>
            </div>
            <div className="space-y-1">
              <div>
                <span className="text-slate-500">الإرجاع المتوقع: </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatDateArabic(contract.expectedReturnDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">الأيام المحتسبة: </span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {totals.billableDays} يوم
                </span>
              </div>
              <div>
                <span className="text-slate-500">الكفالة: </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatMoney(contract.depositAmount, currency)} ({contract.depositDocument} ·{' '}
                  {depositStatusText})
                </span>
              </div>
            </div>
          </div>

          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-slate-600">
                <th className="py-2">المعدة</th>
                <th className="py-2 text-center">الكمية</th>
                <th className="py-2 text-center">السعر اليومي</th>
                <th className="py-2 text-center">الأيام</th>
                <th className="py-2 text-left">المجموع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {contract.items.map((item) => (
                <tr key={item.equipmentId}>
                  <td className="py-2.5 font-medium text-slate-900">{item.equipmentName}</td>
                  <td className="py-2.5 text-center font-mono tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 text-center font-mono tabular-nums">
                    {formatMoney(item.dailyRate, currency)}
                  </td>
                  <td className="py-2.5 text-center font-mono tabular-nums">
                    {totals.billableDays}
                  </td>
                  <td className="py-2.5 text-left font-mono tabular-nums font-semibold">
                    {formatMoney(
                      item.quantity * item.dailyRate * totals.billableDays,
                      currency,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-3 border-t border-slate-200 text-xs">
            <div className="space-y-1 text-slate-600">
              {contract.payments.length > 0 && (
                <div>
                  <div className="font-semibold text-slate-800 mb-1">الدفعات المسجلة:</div>
                  {contract.payments.map((p) => (
                    <div key={p.id} className="font-mono tabular-nums">
                      {formatDateArabic(p.date)} — {formatMoney(p.amount, currency)} ({p.method})
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="min-w-[220px] space-y-1.5 font-mono tabular-nums">
              {contract.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">النقل والتوصيل:</span>
                  <span>{formatMoney(contract.deliveryFee, currency)}</span>
                </div>
              )}
              {contract.damageFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">أضرار:</span>
                  <span>{formatMoney(contract.damageFee, currency)}</span>
                </div>
              )}
              {contract.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">الخصم:</span>
                  <span>-{formatMoney(contract.discount, currency)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm border-t border-slate-300 pt-1.5">
                <span>الإجمالي المستحق:</span>
                <span>{formatMoney(totals.totalDue, currency)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>المدفوع:</span>
                <span>{formatMoney(totals.totalPaid, currency)}</span>
              </div>
              <div className="flex justify-between font-bold text-red-600">
                <span>المتبقي للدفع:</span>
                <span>{formatMoney(totals.remainingBalance, currency)}</span>
              </div>
            </div>
          </div>

          {db.settings.termsText && (
            <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
              <strong>شروط الكراء: </strong>
              {db.settings.termsText}
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 pt-6 text-xs text-slate-600">
            <div className="border-t border-slate-300 pt-2 text-center">توقيع المستأجر</div>
            <div className="border-t border-slate-300 pt-2 text-center">
              توقيع وختم {db.settings.shopName}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
