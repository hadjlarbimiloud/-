import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Customer,
  EquipmentCategory,
  EquipmentItem,
  ShopDatabase,
} from '../types/rental';
import { getAvailableQty, getTodayISO } from '../utils/rentalMath';

const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
  'الخرسانة والخلط',
  'التكسير والحفر',
  'الطاقة والهواء',
  'السقالات والرفع',
  'الضغط والتمهيد',
  'أدوات القياس والتشطيب',
];

const BUILTIN_IMAGES = [
  { label: 'بدون صورة', value: '' },
  {
    label: 'خلاطة إسمنت',
    value: '/src/assets/images/equip_concrete_mixer_1796235557375.jpg',
  },
  {
    label: 'مطرقة تكسير (هيلتي)',
    value: '/src/assets/images/equip_jackhammer_drill_1796235558630.jpg',
  },
  {
    label: 'مولد كهربائي',
    value: '/src/assets/images/equip_power_generator_1796235557459.jpg',
  },
  {
    label: 'دكاكة تربة',
    value: '/src/assets/images/equip_plate_compactor_1796235560008.jpg',
  },
  {
    label: 'سقالة معدنية',
    value: '/src/assets/images/equip_scaffolding_tower_1796235557165.jpg',
  },
];

/* ---------------- Equipment Modal ---------------- */

interface EquipmentModalProps {
  editingItem: EquipmentItem | null;
  currency: string;
  onClose: () => void;
  onSave: (
    payload: Omit<EquipmentItem, 'id' | 'createdAt' | 'maintenanceQty'>,
    existingId?: string,
  ) => Promise<void>;
}

export const EquipmentModal: React.FC<EquipmentModalProps> = ({
  editingItem,
  currency,
  onClose,
  onSave,
}) => {
  const [code, setCode] = useState(editingItem?.code || '');
  const [name, setName] = useState(editingItem?.name || '');
  const [category, setCategory] = useState<EquipmentCategory>(
    editingItem?.category || 'الخرسانة والخلط',
  );
  const [totalQty, setTotalQty] = useState(String(editingItem?.totalQty ?? 1));
  const [dailyRate, setDailyRate] = useState(String(editingItem?.dailyRate ?? 1000));
  const [weeklyRate, setWeeklyRate] = useState(String(editingItem?.weeklyRate ?? 6000));
  const [depositPerUnit, setDepositPerUnit] = useState(
    String(editingItem?.depositPerUnit ?? 5000),
  );
  const [imageUrl, setImageUrl] = useState(editingItem?.imageUrl || '');
  const [notes, setNotes] = useState(editingItem?.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSave(
        {
          code: code.trim(),
          name: name.trim(),
          category,
          totalQty: Math.max(1, Math.floor(Number(totalQty) || 1)),
          dailyRate: Math.max(0, Number(dailyRate) || 0),
          weeklyRate: Math.max(0, Number(weeklyRate) || 0),
          depositPerUnit: Math.max(0, Number(depositPerUnit) || 0),
          imageUrl: imageUrl.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        editingItem?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المعدة.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingItem ? 'تعديل بيانات المعدة' : 'إضافة معدة جديدة للمخزون'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                اسم المعدة *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: خلاطة إسمنت 350 لتر"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الرمز
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="EQ-109"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                التصنيف
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {EQUIPMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الكمية الإجمالية *
              </label>
              <input
                type="number"
                min={1}
                required
                value={totalQty}
                onChange={(e) => setTotalQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                اليوم ({currency})
              </label>
              <input
                type="number"
                min={0}
                required
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الأسبوع ({currency})
              </label>
              <input
                type="number"
                min={0}
                value={weeklyRate}
                onChange={(e) => setWeeklyRate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الكفالة ({currency})
              </label>
              <input
                type="number"
                min={0}
                value={depositPerUnit}
                onChange={(e) => setDepositPerUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              صورة توضيحية
            </label>
            <select
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              {BUILTIN_IMAGES.map((img) => (
                <option key={img.label} value={img.value}>
                  {img.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              ملاحظات ومواصفات
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="الملحقات المرافقة أو شروط التشغيل..."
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
              {submitting ? 'جاري الحفظ...' : editingItem ? 'حفظ التعديلات' : 'إضافة المعدة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ---------------- Customer Modal ---------------- */

interface CustomerModalProps {
  editingCustomer: Customer | null;
  onClose: () => void;
  onSave: (payload: Omit<Customer, 'id' | 'createdAt'>, existingId?: string) => Promise<void>;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  editingCustomer,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(editingCustomer?.name || '');
  const [type, setType] = useState<'contractor' | 'individual'>(
    editingCustomer?.type || 'individual',
  );
  const [company, setCompany] = useState(editingCustomer?.company || '');
  const [phone, setPhone] = useState(editingCustomer?.phone || '');
  const [nationalId, setNationalId] = useState(editingCustomer?.nationalId || '');
  const [address, setAddress] = useState(editingCustomer?.address || '');
  const [notes, setNotes] = useState(editingCustomer?.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSave(
        {
          name: name.trim(),
          type,
          company: company.trim() || undefined,
          phone: phone.trim(),
          nationalId: nationalId.trim() || undefined,
          address: address.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        editingCustomer?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ بيانات الزبون.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingCustomer ? 'تعديل بيانات الزبون' : 'إضافة زبون / مقاول جديد'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الاسم الكامل *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                رقم الهاتف *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                نوع الحساب
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'contractor' | 'individual')}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <option value="individual">زبون فردي</option>
                <option value="contractor">مقاول / شركة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                رقم بطاقة التعريف
              </label>
              <input
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              اسم المقاولة / الشركة (إن وجد)
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              العنوان
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              ملاحظات
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {submitting ? 'جاري الحفظ...' : 'حفظ البيانات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ---------------- Maintenance Modal ---------------- */

interface MaintenanceModalProps {
  db: ShopDatabase;
  preselectedEquipmentId?: string;
  onClose: () => void;
  onSave: (payload: {
    equipmentId: string;
    quantity: number;
    issue: string;
    cost?: number;
    startDate?: string;
    technician?: string;
  }) => Promise<void>;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({
  db,
  preselectedEquipmentId,
  onClose,
  onSave,
}) => {
  const availableList = db.equipment.filter(
    (e) => getAvailableQty(e, db.contracts) > 0,
  );
  const [equipmentId, setEquipmentId] = useState(
    preselectedEquipmentId || availableList[0]?.id || '',
  );
  const [quantity, setQuantity] = useState('1');
  const [issue, setIssue] = useState('');
  const [cost, setCost] = useState('0');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [technician, setTechnician] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedEquip = db.equipment.find((e) => e.id === equipmentId);
  const maxAvail = selectedEquip ? getAvailableQty(selectedEquip, db.contracts) : 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSave({
        equipmentId,
        quantity: Math.max(1, Math.min(maxAvail, Number(quantity) || 1)),
        issue: issue.trim() || 'صيانة دورية',
        cost: Math.max(0, Number(cost) || 0),
        startDate,
        technician: technician.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الصيانة.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            إدخال معدة إلى الصيانة
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              المعدة
            </label>
            <select
              value={equipmentId}
              onChange={(e) => setEquipmentId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              {availableList.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} (متاح: {getAvailableQty(eq, db.contracts)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الكمية (أقصاها {maxAvail})
              </label>
              <input
                type="number"
                min={1}
                max={maxAvail}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                التكلفة التقديرية ({db.settings.currency})
              </label>
              <input
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              وصف العطل أو الصيانة المطلوبة *
            </label>
            <input
              type="text"
              required
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              placeholder="تغيير فحمات، فحص المحرك، تبديل زيت..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                تاريخ الإدخال
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الفني / الورشة
              </label>
              <input
                type="text"
                value={technician}
                onChange={(e) => setTechnician(e.target.value)}
                placeholder="ورشة..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>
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
              disabled={submitting || availableList.length === 0}
              className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? 'جاري التسجيل...' : 'تأكيد إدخال الصيانة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
