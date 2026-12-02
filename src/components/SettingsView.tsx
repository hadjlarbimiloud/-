import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import type { ShopDatabase, ShopSettings } from '../types/rental';

interface SettingsViewProps {
  db: ShopDatabase;
  onSaveSettings: (settings: Partial<ShopSettings>) => Promise<void>;
  onImportBackup: (data: ShopDatabase) => Promise<void>;
  onResetDatabase: (mode: 'empty' | 'seed') => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  db,
  onSaveSettings,
  onImportBackup,
  onResetDatabase,
}) => {
  const [form, setForm] = useState<ShopSettings>({ ...db.settings });
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<'empty' | 'seed' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await onSaveSettings(form);
      setStatusMessage('تم حفظ إعدادات المحل بنجاح.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warshati-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ShopDatabase;
      await onImportBackup(parsed);
      setForm({ ...parsed.settings });
      setStatusMessage('تم استيراد النسخة الاحتياطية بنجاح.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ملف النسخة الاحتياطية غير صالح.');
    }
  };

  const handleReset = async (mode: 'empty' | 'seed') => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await onResetDatabase(mode);
      setConfirmReset(null);
      setStatusMessage(
        mode === 'seed'
          ? 'تم استعادة البيانات التجريبية للمحل.'
          : 'تم تفريغ جميع السجلات للبدء من جديد.',
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر إعادة التهيئة.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {statusMessage && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-800 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* Shop Identity Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            بيانات المحل وإعدادات الوصل
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تظهر هذه المعلومات في ترويسة عقود الكراء والفواتير المطبوعة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              اسم المحل / المؤسسة
            </label>
            <input
              type="text"
              required
              value={form.shopName}
              onChange={(e) => setForm((f) => ({ ...f, shopName: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              اسم المسير / المالك
            </label>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              رقم الهاتف
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              العملة المعتمدة
            </label>
            <input
              type="text"
              required
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
              placeholder="مثال: د.ج أو ر.س أو د.م"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            عنوان المحل
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            شروط الكراء المطبوعة أسفل العقد
          </label>
          <textarea
            rows={3}
            value={form.termsText}
            onChange={(e) => setForm((f) => ({ ...f, termsText: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              المظهر الافتراضي:
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, theme: 'light' }))}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  form.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                نهاري
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, theme: 'dark' }))}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  form.theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                ليلي
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
          </button>
        </div>
      </form>

      {/* Backup & Reset */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            النسخ الاحتياطي وإدارة البيانات
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            صدّر نسخة احتياطية كاملة من قاعدة بيانات المحل أو استعدها في أي وقت.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleImportFile}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            <span>تحميل نسخة احتياطية (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-4 h-4" />
            <span>استيراد نسخة احتياطية</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            إعادة تهيئة البيانات
          </div>
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md p-3">
              <span className="text-xs text-red-700 dark:text-red-300 font-medium">
                {confirmReset === 'empty'
                  ? 'سيتم مسح جميع المعدات والزبائن والعقود للبدء بمحلك الخاص من الصفر. هل أنت متأكد؟'
                  : 'سيتم استبدال البيانات الحالية بالبيانات التجريبية الافتراضية. هل أنت متأكد؟'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReset(confirmReset)}
                  className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                >
                  تأكيد التنفيذ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(null)}
                  className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset('empty')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>تفريغ السجلات (بدء محل فارغ)</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('seed')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة البيانات التجريبية</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
