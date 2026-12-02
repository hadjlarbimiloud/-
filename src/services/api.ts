import type {
  Customer,
  DepositStatus,
  EquipmentItem,
  PaymentMethod,
  ShopDatabase,
  ShopSettings,
} from '../types/rental';
import { localStore } from './localDb';

export const rentalApi = {
  getShopData(): Promise<ShopDatabase> {
    return localStore.getShopData();
  },

  updateSettings(settings: Partial<ShopSettings>): Promise<ShopDatabase> {
    return localStore.updateSettings(settings);
  },

  addEquipment(
    item: Omit<EquipmentItem, 'id' | 'createdAt' | 'maintenanceQty'> & {
      maintenanceQty?: number;
    },
  ): Promise<ShopDatabase> {
    return localStore.addEquipment(item);
  },

  updateEquipment(id: string, item: Partial<EquipmentItem>): Promise<ShopDatabase> {
    return localStore.updateEquipment(id, item);
  },

  deleteEquipment(id: string): Promise<ShopDatabase> {
    return localStore.deleteEquipment(id);
  },

  addCustomer(
    customer: Omit<Customer, 'id' | 'createdAt'>,
  ): Promise<{ db: ShopDatabase; createdCustomer: Customer }> {
    return localStore.addCustomer(customer);
  },

  updateCustomer(id: string, customer: Partial<Customer>): Promise<ShopDatabase> {
    return localStore.updateCustomer(id, customer);
  },

  deleteCustomer(id: string): Promise<ShopDatabase> {
    return localStore.deleteCustomer(id);
  },

  createContract(payload: {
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
  }): Promise<{ db: ShopDatabase }> {
    return localStore.createContract(payload);
  },

  addPayment(
    contractId: string,
    payload: { amount: number; method: PaymentMethod; date: string; note?: string },
  ): Promise<ShopDatabase> {
    return localStore.addPayment(contractId, payload);
  },

  extendContract(
    contractId: string,
    payload: { expectedReturnDate: string; note?: string },
  ): Promise<ShopDatabase> {
    return localStore.extendContract(contractId, payload);
  },

  returnContractItems(
    contractId: string,
    payload: {
      returnDate: string;
      billedDaysOverride?: number;
      damageFee?: number;
      discount?: number;
      depositStatus?: DepositStatus;
      finalPayment?: number;
      paymentMethod?: PaymentMethod;
      items: Array<{
        equipmentId: string;
        returnNowQty: number;
        conditionOnReturn?: string;
      }>;
    },
  ): Promise<ShopDatabase> {
    return localStore.returnContractItems(contractId, payload);
  },

  deleteContract(contractId: string): Promise<ShopDatabase> {
    return localStore.deleteContract(contractId);
  },

  addMaintenance(payload: {
    equipmentId: string;
    quantity: number;
    issue: string;
    cost?: number;
    startDate?: string;
    technician?: string;
  }): Promise<ShopDatabase> {
    return localStore.addMaintenance(payload);
  },

  resolveMaintenance(id: string, finalCost?: number): Promise<ShopDatabase> {
    return localStore.resolveMaintenance(id, finalCost);
  },

  importBackup(db: ShopDatabase): Promise<ShopDatabase> {
    return localStore.importBackup(db);
  },

  resetDatabase(mode: 'empty' | 'seed'): Promise<ShopDatabase> {
    return localStore.resetDatabase(mode);
  },
};
