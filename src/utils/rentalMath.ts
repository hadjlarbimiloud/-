import type { EquipmentItem, RentalContract } from '../types/rental';

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const [y, m, d] = baseDateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function diffDays(startISO: string, endISO: string): number {
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const startMs = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endMs = Date.UTC(ey, (em || 1) - 1, ed || 1);
  const raw = Math.round((endMs - startMs) / 86400000);
  return Math.max(1, raw);
}

export function getRentedQtyForEquipment(
  equipmentId: string,
  contracts: RentalContract[],
): number {
  let rented = 0;
  for (const contract of contracts) {
    if (contract.status === 'completed') continue;
    for (const item of contract.items) {
      if (item.equipmentId === equipmentId) {
        rented += Math.max(0, item.quantity - item.returnedQty);
      }
    }
  }
  return rented;
}

export function getAvailableQty(
  item: EquipmentItem,
  contracts: RentalContract[],
): number {
  const rented = getRentedQtyForEquipment(item.id, contracts);
  return Math.max(0, item.totalQty - rented - item.maintenanceQty);
}

export interface ContractTotals {
  plannedDays: number;
  elapsedDays: number;
  overdueDays: number;
  isOverdue: boolean;
  isDueToday: boolean;
  billableDays: number;
  itemsSubtotal: number;
  totalDue: number;
  totalPaid: number;
  remainingBalance: number;
  outstandingUnits: number;
}

export function calculateContractTotals(
  contract: RentalContract,
  todayISO: string = getTodayISO(),
): ContractTotals {
  const plannedDays = diffDays(contract.startDate, contract.expectedReturnDate);
  const refEndDate =
    contract.status === 'completed' && contract.actualReturnDate
      ? contract.actualReturnDate
      : todayISO > contract.startDate
        ? todayISO
        : contract.startDate;
  const elapsedDays = diffDays(contract.startDate, refEndDate);

  const isCompleted = contract.status === 'completed';
  const isOverdue = !isCompleted && contract.expectedReturnDate < todayISO;
  const isDueToday = !isCompleted && contract.expectedReturnDate === todayISO;

  let overdueDays = 0;
  if (isOverdue) {
    overdueDays = Math.max(1, diffDays(contract.expectedReturnDate, todayISO));
  }

  const billableDays =
    typeof contract.billedDaysOverride === 'number' && contract.billedDaysOverride > 0
      ? contract.billedDaysOverride
      : isCompleted
        ? elapsedDays
        : Math.max(plannedDays, elapsedDays);

  const itemsSubtotal = contract.items.reduce(
    (sum, item) => sum + item.quantity * item.dailyRate * billableDays,
    0,
  );

  const totalDue = Math.max(
    0,
    itemsSubtotal + contract.deliveryFee + contract.damageFee - contract.discount,
  );

  const totalPaid = contract.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = Math.max(0, totalDue - totalPaid);

  const outstandingUnits = contract.items.reduce(
    (sum, item) => sum + Math.max(0, item.quantity - item.returnedQty),
    0,
  );

  return {
    plannedDays,
    elapsedDays,
    overdueDays,
    isOverdue,
    isDueToday,
    billableDays,
    itemsSubtotal,
    totalDue,
    totalPaid,
    remainingBalance,
    outstandingUnits,
  };
}

export function formatMoney(amount: number, currency: string): string {
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${formatted} ${currency}`;
}

export function formatDateArabic(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
