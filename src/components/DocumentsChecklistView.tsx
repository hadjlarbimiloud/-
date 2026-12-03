import React, { useState } from 'react';
import { CheckSquare, FileCheck2, Square } from 'lucide-react';
import type { VisaCategoryId } from '../types/visa';
import { getCategoryById, VISA_CATEGORIES } from '../utils/visaData';

interface DocumentsChecklistViewProps {
  savedChecklists: Record<VisaCategoryId, string[]>;
  onToggleItem: (categoryId: VisaCategoryId, items: string[]) => Promise<void>;
  onGoToBooking: () => void;
}

export const DocumentsChecklistView: React.FC<DocumentsChecklistViewProps> = ({
  savedChecklists,
  onToggleItem,
  onGoToBooking,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<VisaCategoryId>('tourism');
  const [imgFailed, setImgFailed] = useState(false);

  const category = getCategoryById(selectedCategory);
  const completedIds = savedChecklists[selectedCategory] || [];
  const totalDocs = category.documents.length;
  const doneCount = category.documents.filter((d) => completedIds.includes(d.id)).length;
  const percent = totalDocs > 0 ? Math.round((doneCount / totalDocs) * 100) : 0;

  const handleToggle = async (docId: string) => {
    const next = completedIds.includes(docId)
      ? completedIds.filter((x) => x !== docId)
      : [...completedIds, docId];
    await onToggleItem(selectedCategory, next);
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              قائمة الوثائق المطلوبة لملف التأشيرة
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              اختر نوع التأشيرة وتأكد من استيفاء جميع المستندات المطلوبة قبل التوجه إلى المركز في الموعد المحدد. تُحفظ علامات الجاهزية تلقائياً لملفك.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {VISA_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {cat.title.split('(')[0].trim()}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                نسبة جاهزية الملف ({category.title})
              </span>
              <span className="font-mono tabular-nums font-bold text-red-800 dark:text-red-400">
                {doneCount} / {totalDocs} ({percent}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-red-800 transition-all duration-200"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[220px]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/card_schengen_visa_file_1796306661348.jpg"
              alt="ملف وثائق تأشيرة شنغن إسبانيا وجواز السفر"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
              <FileCheck2 className="w-8 h-8 text-red-800 dark:text-red-400" />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                تجهيز ملف تأشيرة إسبانيا
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {category.documents.map((doc, idx) => {
          const checked = completedIds.includes(doc.id);
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => handleToggle(doc.id)}
              className="w-full p-4 sm:p-5 flex items-start justify-between gap-4 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-start gap-3.5">
                {checked ? (
                  <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div
                    className={`font-display font-bold text-sm ${
                      checked
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}. {doc.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {doc.detail}
                  </p>
                </div>
              </div>

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
                {doc.required ? 'إلزامي' : 'اختياري'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onGoToBooking}
          className="px-5 py-2.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          الانتقال لتسجيل الموعد الآن
        </button>
      </div>
    </section>
  );
};
