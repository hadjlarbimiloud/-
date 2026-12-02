import React from 'react';
import {
  Banknote,
  ClipboardList,
  Hammer,
  LayoutDashboard,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type NavSection =
  | 'overview'
  | 'contracts'
  | 'equipment'
  | 'customers'
  | 'maintenance'
  | 'cashbox'
  | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  shopName: string;
  activeContractsCount: number;
  overdueCount: number;
  openMaintenanceCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  shopName,
  activeContractsCount,
  overdueCount,
  openMaintenanceCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    counter?: number;
    alert?: boolean;
  }> = [
    { id: 'overview', label: 'لوحة العمليات', icon: LayoutDashboard },
    {
      id: 'contracts',
      label: 'عقود الكراء',
      icon: ClipboardList,
      counter: activeContractsCount,
      alert: overdueCount > 0,
    },
    { id: 'equipment', label: 'مخزون المعدات', icon: Hammer },
    { id: 'customers', label: 'الزبائن والمقاولين', icon: Users },
    {
      id: 'maintenance',
      label: 'سجل الصيانة',
      icon: Wrench,
      counter: openMaintenanceCount > 0 ? openMaintenanceCount : undefined,
    },
    { id: 'cashbox', label: 'الصندوق والمالية', icon: Banknote },
    { id: 'settings', label: 'إعدادات المحل', icon: Settings },
  ];

  const handleNav = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            ورشتي
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            {shopName}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق القائمة"
          className="lg:hidden p-2 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="التنقل الرئيسي">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.counter === 'number' && (
                <span
                  className={`font-mono tabular-nums text-xs ${
                    item.alert
                      ? 'text-red-600 dark:text-red-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.counter}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <PWAInstallButton />
        <div className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
          تسيير كراء معدات البناء
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 right-0 w-72 max-w-[85vw] z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
