import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Moon, Plus, RefreshCw, Sun } from 'lucide-react';
import { CashboxView } from './components/CashboxView';
import { CustomerModal, EquipmentModal, MaintenanceModal } from './components/CatalogModals';
import {
  ExtendContractModal,
  NewContractModal,
  PaymentModal,
  ReceiptModal,
  ReturnContractModal,
} from './components/ContractModals';
import { ContractsView } from './components/ContractsView';
import { CustomersView } from './components/CustomersView';
import { EquipmentView } from './components/EquipmentView';
import { MaintenanceView } from './components/MaintenanceView';
import { OverviewView } from './components/OverviewView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { Sidebar, type NavSection } from './components/Sidebar';
import { rentalApi } from './services/api';
import type {
  Customer,
  EquipmentItem,
  MaintenanceRecord,
  RentalContract,
  ShopDatabase,
  ShopSettings,
} from './types/rental';
import { calculateContractTotals, getTodayISO } from './utils/rentalMath';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'لوحة العمليات اليومية',
  contracts: 'عقود الكراء والإرجاع',
  equipment: 'مخزون المعدات والأسعار',
  customers: 'سجل الزبائن والمقاولين',
  maintenance: 'سجل الصيانة والأعطال',
  cashbox: 'الصندوق والمالية',
  settings: 'إعدادات المحل والنسخ الاحتياطي',
};

export default function App() {
  const [db, setDb] = useState<ShopDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals state
  const [newContractContext, setNewContractContext] = useState<{
    open: boolean;
    equipmentId?: string;
    customerId?: string;
  }>({ open: false });

  const [returnContract, setReturnContract] = useState<RentalContract | null>(null);
  const [paymentContract, setPaymentContract] = useState<RentalContract | null>(null);
  const [extendContract, setExtendContract] = useState<RentalContract | null>(null);
  const [receiptContract, setReceiptContract] = useState<RentalContract | null>(null);

  const [equipmentModal, setEquipmentModal] = useState<{
    open: boolean;
    editing: EquipmentItem | null;
  }>({ open: false, editing: null });

  const [customerModal, setCustomerModal] = useState<{
    open: boolean;
    editing: Customer | null;
  }>({ open: false, editing: null });

  const [maintenanceModal, setMaintenanceModal] = useState<{
    open: boolean;
    equipmentId?: string;
  }>({ open: false });

  const fetchShopData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await rentalApi.getShopData();
      setDb(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذر تحميل بيانات المحل.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShopData();
  }, [fetchShopData]);

  useEffect(() => {
    const isDark = db?.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [db?.settings.theme]);

  const todayISO = getTodayISO();

  const summaryCounts = useMemo(() => {
    if (!db) return { active: 0, overdue: 0, openMaint: 0 };
    const activeContracts = db.contracts.filter((c) => c.status !== 'completed');
    const overdue = activeContracts.filter(
      (c) => calculateContractTotals(c, todayISO).isOverdue,
    ).length;
    const openMaint = db.maintenance.filter((m) => m.status === 'open').length;
    return { active: activeContracts.length, overdue, openMaint };
  }, [db, todayISO]);

  const runDbAction = async (fn: () => Promise<ShopDatabase>) => {
    setActionError(null);
    try {
      const updated = await fn();
      setDb(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر تنفيذ العملية.');
      throw err;
    }
  };

  const handleToggleTheme = async () => {
    if (!db) return;
    const nextTheme = db.settings.theme === 'dark' ? 'light' : 'dark';
    await runDbAction(() => rentalApi.updateSettings({ theme: nextTheme }));
  };

  const handleSaveEquipment = async (
    payload: Omit<EquipmentItem, 'id' | 'createdAt' | 'maintenanceQty'>,
    existingId?: string,
  ) => {
    await runDbAction(() =>
      existingId
        ? rentalApi.updateEquipment(existingId, payload)
        : rentalApi.addEquipment(payload),
    );
  };

  const handleSaveCustomer = async (
    payload: Omit<Customer, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      await runDbAction(() => rentalApi.updateCustomer(existingId, payload));
    } else {
      setActionError(null);
      const res = await rentalApi.addCustomer(payload);
      setDb(res.db);
    }
  };

  const handleQuickAddCustomer = async (
    payload: Omit<Customer, 'id' | 'createdAt'>,
  ): Promise<Customer> => {
    const res = await rentalApi.addCustomer(payload);
    setDb(res.db);
    return res.createdCustomer;
  };

  const handleSaveSettings = async (settings: Partial<ShopSettings>) => {
    await runDbAction(() => rentalApi.updateSettings(settings));
  };

  const handleResolveMaintenance = async (
    record: MaintenanceRecord,
    finalCost?: number,
  ) => {
    await runDbAction(() => rentalApi.resolveMaintenance(record.id, finalCost));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
        <div className="hidden lg:block w-64 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="h-7 w-28 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="space-y-2 pt-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-9 w-full bg-slate-100 dark:bg-slate-800/70 rounded-lg animate-pulse"
              />
            ))}
          </div>
        </div>
        <div className="flex-1 p-6 space-y-6">
          <div className="h-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !db) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            تعذر الاتصال بقاعدة بيانات المحل
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || 'حدث خطأ غير متوقع أثناء تحميل البيانات.'}
          </p>
          <button
            type="button"
            onClick={fetchShopData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        shopName={db.settings.shopName}
        activeContractsCount={summaryCounts.active}
        overdueCount={summaryCounts.overdue}
        openMaintenanceCount={summaryCounts.openMaint}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                {db.settings.shopName}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">
                /
              </span>
              <h1 className="font-display font-bold text-slate-900 dark:text-white truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              title={db.settings.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              aria-label="تبديل المظهر"
              className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {db.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNewContractContext({ open: true })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>عقد كراء جديد</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5 no-print">
          {actionError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-4">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="font-semibold hover:underline whitespace-nowrap"
              >
                إغلاق
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              db={db}
              onOpenNewContract={(equipmentId) =>
                setNewContractContext({ open: true, equipmentId })
              }
              onOpenReturnModal={setReturnContract}
              onOpenExtendModal={setExtendContract}
              onOpenReceiptModal={setReceiptContract}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'contracts' && (
            <ContractsView
              db={db}
              onOpenNewContract={() => setNewContractContext({ open: true })}
              onOpenReturnModal={setReturnContract}
              onOpenPaymentModal={setPaymentContract}
              onOpenExtendModal={setExtendContract}
              onOpenReceiptModal={setReceiptContract}
              onDeleteContract={(id) =>
                runDbAction(() => rentalApi.deleteContract(id)).catch(() => {})
              }
            />
          )}

          {activeSection === 'equipment' && (
            <EquipmentView
              db={db}
              onAddEquipment={() => setEquipmentModal({ open: true, editing: null })}
              onEditEquipment={(item) => setEquipmentModal({ open: true, editing: item })}
              onDeleteEquipment={(id) =>
                runDbAction(() => rentalApi.deleteEquipment(id)).catch(() => {})
              }
              onSendToMaintenance={(item) =>
                setMaintenanceModal({ open: true, equipmentId: item.id })
              }
              onQuickRent={(equipmentId) =>
                setNewContractContext({ open: true, equipmentId })
              }
            />
          )}

          {activeSection === 'customers' && (
            <CustomersView
              db={db}
              onAddCustomer={() => setCustomerModal({ open: true, editing: null })}
              onEditCustomer={(cust) => setCustomerModal({ open: true, editing: cust })}
              onDeleteCustomer={(id) =>
                runDbAction(() => rentalApi.deleteCustomer(id)).catch(() => {})
              }
              onNewContractForCustomer={(customerId) =>
                setNewContractContext({ open: true, customerId })
              }
              onOpenPaymentModal={setPaymentContract}
              onOpenReceiptModal={setReceiptContract}
            />
          )}

          {activeSection === 'maintenance' && (
            <MaintenanceView
              db={db}
              onAddMaintenance={() => setMaintenanceModal({ open: true })}
              onResolveMaintenance={handleResolveMaintenance}
            />
          )}

          {activeSection === 'cashbox' && (
            <CashboxView
              db={db}
              onOpenPaymentModal={setPaymentContract}
              onOpenReceiptModal={setReceiptContract}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              db={db}
              onSaveSettings={handleSaveSettings}
              onImportBackup={(data) => runDbAction(() => rentalApi.importBackup(data))}
              onResetDatabase={(mode) => runDbAction(() => rentalApi.resetDatabase(mode))}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {newContractContext.open && (
        <NewContractModal
          db={db}
          initialEquipmentId={newContractContext.equipmentId}
          initialCustomerId={newContractContext.customerId}
          onClose={() => setNewContractContext({ open: false })}
          onQuickAddCustomer={handleQuickAddCustomer}
          onCreateContract={async (payload) => {
            setActionError(null);
            const res = await rentalApi.createContract(payload);
            setDb(res.db);
          }}
        />
      )}

      {returnContract && (
        <ReturnContractModal
          contract={returnContract}
          currency={db.settings.currency}
          onClose={() => setReturnContract(null)}
          onSubmitReturn={(contractId, payload) =>
            runDbAction(() => rentalApi.returnContractItems(contractId, payload))
          }
        />
      )}

      {paymentContract && (
        <PaymentModal
          contract={paymentContract}
          currency={db.settings.currency}
          onClose={() => setPaymentContract(null)}
          onSubmitPayment={(contractId, payload) =>
            runDbAction(() => rentalApi.addPayment(contractId, payload))
          }
        />
      )}

      {extendContract && (
        <ExtendContractModal
          contract={extendContract}
          onClose={() => setExtendContract(null)}
          onExtend={(contractId, payload) =>
            runDbAction(() => rentalApi.extendContract(contractId, payload))
          }
        />
      )}

      {receiptContract && (
        <ReceiptModal
          contract={receiptContract}
          db={db}
          onClose={() => setReceiptContract(null)}
        />
      )}

      {equipmentModal.open && (
        <EquipmentModal
          editingItem={equipmentModal.editing}
          currency={db.settings.currency}
          onClose={() => setEquipmentModal({ open: false, editing: null })}
          onSave={handleSaveEquipment}
        />
      )}

      {customerModal.open && (
        <CustomerModal
          editingCustomer={customerModal.editing}
          onClose={() => setCustomerModal({ open: false, editing: null })}
          onSave={handleSaveCustomer}
        />
      )}

      {maintenanceModal.open && (
        <MaintenanceModal
          db={db}
          preselectedEquipmentId={maintenanceModal.equipmentId}
          onClose={() => setMaintenanceModal({ open: false })}
          onSave={(payload) => runDbAction(() => rentalApi.addMaintenance(payload))}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
