import React, { useMemo, useState } from 'react';
import {
  Hammer,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { EquipmentCategory, EquipmentItem, ShopDatabase } from '../types/rental';
import {
  formatMoney,
  getAvailableQty,
  getRentedQtyForEquipment,
} from '../utils/rentalMath';

interface EquipmentViewProps {
  db: ShopDatabase;
  onAddEquipment: () => void;
  onEditEquipment: (item: EquipmentItem) => void;
  onDeleteEquipment: (id: string) => void;
  onSendToMaintenance: (item: EquipmentItem) => void;
  onQuickRent: (equipmentId: string) => void;
}

const CATEGORIES: Array<'الكل' | EquipmentCategory> = [
  'الكل',
  'الخرسانة والخلط',
  'التكسير والحفر',
  'الطاقة والهواء',
  'السقالات والرفع',
  'الضغط والتمهيد',
  'أدوات القياس والتشطيب',
];

export const EquipmentView: React.FC<EquipmentViewProps> = ({
  db,
  onAddEquipment,
  onEditEquipment,
  onDeleteEquipment,
  onSendToMaintenance,
  onQuickRent,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | EquipmentCategory>('الكل');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'out' | 'maintenance'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currency = db.settings.currency;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.equipment.filter((item) => {
      if (selectedCategory !== 'الكل' && item.category !== selectedCategory) return false;
      const avail = getAvailableQty(item, db.contracts);
      if (statusFilter === 'available' && avail === 0) return false;
      if (statusFilter === 'out' && avail > 0) return false;
      if (statusFilter === 'maintenance' && item.maintenanceQty === 0) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [db.equipment, db.contracts, search, selectedCategory, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم المعدة أو الرمز..."
              className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'available', label: 'متاح' },
                  { id: 'out', label: 'منفذ' },
                  { id: 'maintenance', label: 'صيانة' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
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
              onClick={onAddEquipment}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-700 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة معدة</span>
            </button>
          </div>
        </div>

        {/* Category filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-6 py-14 text-center">
          <Hammer className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            لا توجد معدات مطابقة
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            قم بتغيير معايير البحث أو أضف معدة جديدة إلى مخزون المحل.
          </p>
          <button
            type="button"
            onClick={onAddEquipment}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول معدة</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const rented = getRentedQtyForEquipment(item.id, db.contracts);
            const avail = getAvailableQty(item, db.contracts);
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col"
              >
                {/* Image Header */}
                <div className="aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800 relative">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400 dark:text-slate-500 px-4 text-center">
                      <Hammer className="w-9 h-9 mb-2" />
                      <span className="text-xs font-medium">{item.category}</span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{item.code}</span>
                      <span>{item.category}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.name}
                    </h3>
                    {item.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.notes}
                      </p>
                    )}

                    {/* Availability Strip */}
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          المتاح
                        </div>
                        <div
                          className={`font-mono tabular-nums text-sm font-bold ${
                            avail > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {avail}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          مؤجر
                        </div>
                        <div className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                          {rented}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          صيانة
                        </div>
                        <div
                          className={`font-mono tabular-nums text-sm font-bold ${
                            item.maintenanceQty > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.maintenanceQty}
                        </div>
                      </div>
                    </div>

                    {/* Pricing Line */}
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">اليوم: </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatMoney(item.dailyRate, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">الكفالة: </span>
                        <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                          {formatMoney(item.depositPerUnit, currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Row */}
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                        تأكيد الحذف؟
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEquipment(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={avail === 0}
                        onClick={() => onQuickRent(item.id)}
                        className="flex-1 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        تأجير الآن
                      </button>
                      <button
                        type="button"
                        disabled={avail === 0}
                        onClick={() => onSendToMaintenance(item)}
                        title="إرسال للصيانة"
                        className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditEquipment(item)}
                        title="تعديل"
                        className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={rented > 0}
                        onClick={() => setConfirmDeleteId(item.id)}
                        title={rented > 0 ? 'لا يمكن حذف معدة مؤجرة' : 'حذف'}
                        className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
