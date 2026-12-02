import type {
  Customer,
  DepositStatus,
  EquipmentItem,
  MaintenanceRecord,
  PaymentMethod,
  RentalContract,
  ShopDatabase,
  ShopSettings,
} from '../types/rental';
import { createEmptyDatabase, createSeedDatabase } from './seedData';

const IDB_NAME = 'warshati_rental_db_v1';
const IDB_STORE = 'shop_state';
const IDB_KEY = 'main';
const LS_BACKUP_KEY = 'warshati_shop_db_backup_v1';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function readFromIdb(): Promise<ShopDatabase | null> {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as ShopDatabase | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeToIdb(data: ShopDatabase): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(data, IDB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback handled by localStorage mirror below
  }
}

function readFromLocalStorage(): ShopDatabase | null {
  try {
    const raw = localStorage.getItem(LS_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShopDatabase;
    if (parsed && parsed.settings && Array.isArray(parsed.equipment)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeToLocalStorage(data: ShopDatabase): void {
  try {
    localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded ignored safely
  }
}

let persistenceRequested = false;
function requestPersistentStorage() {
  if (persistenceRequested) return;
  persistenceRequested = true;
  try {
    if (navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported environments
  }
}

export async function readLocalDatabase(): Promise<ShopDatabase> {
  requestPersistentStorage();
  const fromIdb = await readFromIdb();
  if (fromIdb) {
    writeToLocalStorage(fromIdb);
    return fromIdb;
  }

  const fromLs = readFromLocalStorage();
  if (fromLs) {
    await writeToIdb(fromLs);
    return fromLs;
  }

  const seed = createSeedDatabase();
  await writeLocalDatabase(seed);
  return seed;
}

export async function writeLocalDatabase(db: ShopDatabase): Promise<ShopDatabase> {
  const cloned = structuredClone(db);
  writeToLocalStorage(cloned);
  await writeToIdb(cloned);
  return cloned;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function computeRentedQty(db: ShopDatabase, equipmentId: string): number {
  let rented = 0;
  for (const contract of db.contracts) {
    if (contract.status === 'completed') continue;
    for (const item of contract.items) {
      if (item.equipmentId === equipmentId) {
        rented += Math.max(0, item.quantity - item.returnedQty);
      }
    }
  }
  return rented;
}

function nextContractNumber(db: ShopDatabase): string {
  const year = new Date().getFullYear();
  let maxSeq = 100;
  for (const c of db.contracts) {
    const match = c.contractNumber.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `CR-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

function validatePaymentMethod(method: unknown): PaymentMethod {
  if (method === 'تحويل بنكي' || method === 'صك') return method;
  return 'نقدي';
}

export const localStore = {
  async getShopData(): Promise<ShopDatabase> {
    return readLocalDatabase();
  },

  async updateSettings(incoming: Partial<ShopSettings>): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    db.settings = {
      ...db.settings,
      shopName:
        typeof incoming.shopName === 'string' && incoming.shopName.trim()
          ? incoming.shopName.trim()
          : db.settings.shopName,
      ownerName:
        typeof incoming.ownerName === 'string'
          ? incoming.ownerName.trim()
          : db.settings.ownerName,
      phone:
        typeof incoming.phone === 'string' ? incoming.phone.trim() : db.settings.phone,
      address:
        typeof incoming.address === 'string'
          ? incoming.address.trim()
          : db.settings.address,
      currency:
        typeof incoming.currency === 'string' && incoming.currency.trim()
          ? incoming.currency.trim()
          : db.settings.currency,
      termsText:
        typeof incoming.termsText === 'string'
          ? incoming.termsText.trim()
          : db.settings.termsText,
      theme:
        incoming.theme === 'dark' || incoming.theme === 'light'
          ? incoming.theme
          : db.settings.theme,
    };
    return writeLocalDatabase(db);
  },

  async addEquipment(
    body: Omit<EquipmentItem, 'id' | 'createdAt' | 'maintenanceQty'> & {
      maintenanceQty?: number;
    },
  ): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    if (!body.name?.trim()) {
      throw new Error('يرجى إدخال اسم المعدة.');
    }
    const newItem: EquipmentItem = {
      id: generateId('eq'),
      code: body.code?.trim() || `EQ-${100 + db.equipment.length + 1}`,
      name: body.name.trim(),
      category: body.category || 'الخرسانة والخلط',
      totalQty: Math.max(1, Number(body.totalQty) || 1),
      maintenanceQty: Math.max(0, Number(body.maintenanceQty) || 0),
      dailyRate: Math.max(0, Number(body.dailyRate) || 0),
      weeklyRate: Math.max(0, Number(body.weeklyRate) || 0),
      depositPerUnit: Math.max(0, Number(body.depositPerUnit) || 0),
      imageUrl: body.imageUrl || undefined,
      notes: body.notes?.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.equipment.unshift(newItem);
    return writeLocalDatabase(db);
  },

  async updateEquipment(id: string, body: Partial<EquipmentItem>): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const idx = db.equipment.findIndex((e) => e.id === id);
    if (idx === -1) {
      throw new Error('المعدة غير موجودة.');
    }
    const current = db.equipment[idx];
    const rented = computeRentedQty(db, current.id);
    const nextTotalQty = Math.max(1, Number(body.totalQty ?? current.totalQty));
    if (nextTotalQty < rented + current.maintenanceQty) {
      throw new Error(
        `لا يمكن تقليص الكمية الإجمالية لأقل من الكمية المؤجرة وقيد الصيانة (${rented + current.maintenanceQty}).`,
      );
    }
    db.equipment[idx] = {
      ...current,
      code: body.code?.trim() || current.code,
      name: body.name?.trim() || current.name,
      category: body.category || current.category,
      totalQty: nextTotalQty,
      dailyRate: Math.max(0, Number(body.dailyRate ?? current.dailyRate)),
      weeklyRate: Math.max(0, Number(body.weeklyRate ?? current.weeklyRate)),
      depositPerUnit: Math.max(0, Number(body.depositPerUnit ?? current.depositPerUnit)),
      imageUrl: body.imageUrl !== undefined ? body.imageUrl : current.imageUrl,
      notes: body.notes !== undefined ? body.notes?.trim() : current.notes,
    };
    return writeLocalDatabase(db);
  },

  async deleteEquipment(id: string): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const rented = computeRentedQty(db, id);
    if (rented > 0) {
      throw new Error('لا يمكن حذف معدة توجد منها وحدات مؤجرة حالياً.');
    }
    db.equipment = db.equipment.filter((e) => e.id !== id);
    return writeLocalDatabase(db);
  },

  async addCustomer(
    body: Omit<Customer, 'id' | 'createdAt'>,
  ): Promise<{ db: ShopDatabase; createdCustomer: Customer }> {
    const db = await readLocalDatabase();
    if (!body.name?.trim() || !body.phone?.trim()) {
      throw new Error('يرجى إدخال اسم الزبون ورقم الهاتف.');
    }
    const newCustomer: Customer = {
      id: generateId('cust'),
      name: body.name.trim(),
      company: body.company?.trim() || undefined,
      phone: body.phone.trim(),
      nationalId: body.nationalId?.trim() || undefined,
      address: body.address?.trim() || undefined,
      type: body.type === 'contractor' ? 'contractor' : 'individual',
      notes: body.notes?.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.customers.unshift(newCustomer);
    const saved = await writeLocalDatabase(db);
    return { db: saved, createdCustomer: newCustomer };
  },

  async updateCustomer(id: string, body: Partial<Customer>): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const idx = db.customers.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new Error('الزبون غير موجود.');
    }
    const current = db.customers[idx];
    db.customers[idx] = {
      ...current,
      name: body.name?.trim() || current.name,
      company:
        body.company !== undefined
          ? body.company?.trim() || undefined
          : current.company,
      phone: body.phone?.trim() || current.phone,
      nationalId:
        body.nationalId !== undefined
          ? body.nationalId?.trim() || undefined
          : current.nationalId,
      address:
        body.address !== undefined
          ? body.address?.trim() || undefined
          : current.address,
      type:
        body.type === 'contractor' || body.type === 'individual'
          ? body.type
          : current.type,
      notes:
        body.notes !== undefined ? body.notes?.trim() || undefined : current.notes,
    };
    return writeLocalDatabase(db);
  },

  async deleteCustomer(id: string): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const hasContracts = db.contracts.some((c) => c.customerId === id);
    if (hasContracts) {
      throw new Error('لا يمكن حذف زبون مرتبط بعقود كراء مسجلة.');
    }
    db.customers = db.customers.filter((c) => c.id !== id);
    return writeLocalDatabase(db);
  },

  async createContract(body: {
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
    const db = await readLocalDatabase();
    const customer = db.customers.find((c) => c.id === body.customerId);
    if (!customer) {
      throw new Error('يرجى اختيار زبون صحيح.');
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new Error('يرجى اختيار معدة واحدة على الأقل.');
    }

    const lineItems = [];
    for (const reqItem of body.items) {
      const equip = db.equipment.find((e) => e.id === reqItem.equipmentId);
      if (!equip) {
        throw new Error('إحدى المعدات المختارة غير موجودة.');
      }
      const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 0));
      const rented = computeRentedQty(db, equip.id);
      const available = Math.max(0, equip.totalQty - rented - equip.maintenanceQty);
      if (qty > available) {
        throw new Error(`الكمية المتاحة من "${equip.name}" هي ${available} فقط.`);
      }
      lineItems.push({
        equipmentId: equip.id,
        equipmentName: equip.name,
        quantity: qty,
        returnedQty: 0,
        dailyRate: Math.max(0, Number(reqItem.dailyRate) || equip.dailyRate),
        depositPerUnit: equip.depositPerUnit,
      });
    }

    const initialPayment = Math.max(0, Number(body.initialPayment) || 0);
    const contract: RentalContract = {
      id: generateId('ctr'),
      contractNumber: nextContractNumber(db),
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      siteAddress: body.siteAddress?.trim() || customer.address || 'ورشة الزبون',
      startDate: body.startDate,
      expectedReturnDate: body.expectedReturnDate,
      items: lineItems,
      deliveryFee: Math.max(0, Number(body.deliveryFee) || 0),
      discount: Math.max(0, Number(body.discount) || 0),
      damageFee: 0,
      depositAmount: Math.max(0, Number(body.depositAmount) || 0),
      depositDocument: body.depositDocument?.trim() || 'كفالة نقدية فقط',
      depositStatus: 'held',
      payments:
        initialPayment > 0
          ? [
              {
                id: generateId('pay'),
                amount: initialPayment,
                method: validatePaymentMethod(body.paymentMethod),
                date: body.startDate,
                note: 'دفعة أولى عند توقيع العقد',
              },
            ]
          : [],
      status: 'active',
      notes: body.notes?.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    db.contracts.unshift(contract);
    const saved = await writeLocalDatabase(db);
    return { db: saved };
  },

  async addPayment(
    contractId: string,
    payload: { amount: number; method: PaymentMethod; date: string; note?: string },
  ): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) {
      throw new Error('العقد غير موجود.');
    }
    const amount = Number(payload.amount) || 0;
    if (amount <= 0) {
      throw new Error('يرجى إدخال مبلغ دفع صحيح أكبر من الصفر.');
    }
    contract.payments.push({
      id: generateId('pay'),
      amount,
      method: validatePaymentMethod(payload.method),
      date: payload.date || new Date().toISOString().slice(0, 10),
      note:
        typeof payload.note === 'string' && payload.note.trim()
          ? payload.note.trim()
          : 'دفعة مالية',
    });
    return writeLocalDatabase(db);
  },

  async extendContract(
    contractId: string,
    payload: { expectedReturnDate: string; note?: string },
  ): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) {
      throw new Error('العقد غير موجود.');
    }
    const newDate = String(payload.expectedReturnDate || '');
    if (!newDate || newDate < contract.startDate) {
      throw new Error('تاريخ الإرجاع الجديد غير صالح.');
    }
    contract.expectedReturnDate = newDate;
    if (typeof payload.note === 'string' && payload.note.trim()) {
      contract.notes = contract.notes
        ? `${contract.notes} | تمديد: ${payload.note.trim()}`
        : `تمديد: ${payload.note.trim()}`;
    }
    return writeLocalDatabase(db);
  },

  async returnContractItems(
    contractId: string,
    body: {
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
    const db = await readLocalDatabase();
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) {
      throw new Error('العقد غير موجود.');
    }

    if (Array.isArray(body.items)) {
      for (const ret of body.items) {
        const line = contract.items.find((i) => i.equipmentId === ret.equipmentId);
        if (!line) continue;
        const maxRemaining = Math.max(0, line.quantity - line.returnedQty);
        const returnNow = Math.min(
          maxRemaining,
          Math.max(0, Math.floor(Number(ret.returnNowQty) || 0)),
        );
        line.returnedQty += returnNow;
        if (ret.conditionOnReturn?.trim()) {
          line.conditionOnReturn = ret.conditionOnReturn.trim();
        }
      }
    }

    if (typeof body.damageFee === 'number' && body.damageFee >= 0) {
      contract.damageFee = body.damageFee;
    }
    if (typeof body.discount === 'number' && body.discount >= 0) {
      contract.discount = body.discount;
    }
    if (typeof body.billedDaysOverride === 'number' && body.billedDaysOverride > 0) {
      contract.billedDaysOverride = Math.floor(body.billedDaysOverride);
    }

    const finalPay = Math.max(0, Number(body.finalPayment) || 0);
    if (finalPay > 0) {
      contract.payments.push({
        id: generateId('pay'),
        amount: finalPay,
        method: validatePaymentMethod(body.paymentMethod),
        date: body.returnDate || new Date().toISOString().slice(0, 10),
        note: 'تسوية عند إرجاع المعدات',
      });
    }

    const allReturned = contract.items.every(
      (item) => item.returnedQty >= item.quantity,
    );
    const anyReturned = contract.items.some((item) => item.returnedQty > 0);

    if (allReturned) {
      contract.status = 'completed';
      contract.actualReturnDate =
        body.returnDate || new Date().toISOString().slice(0, 10);
      if (
        body.depositStatus === 'returned' ||
        body.depositStatus === 'deducted' ||
        body.depositStatus === 'held'
      ) {
        contract.depositStatus = body.depositStatus;
      } else {
        contract.depositStatus = 'returned';
      }
    } else if (anyReturned) {
      contract.status = 'partial';
    }

    return writeLocalDatabase(db);
  },

  async deleteContract(contractId: string): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    db.contracts = db.contracts.filter((c) => c.id !== contractId);
    return writeLocalDatabase(db);
  },

  async addMaintenance(body: {
    equipmentId: string;
    quantity: number;
    issue: string;
    cost?: number;
    startDate?: string;
    technician?: string;
  }): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const equip = db.equipment.find((e) => e.id === body.equipmentId);
    if (!equip) {
      throw new Error('المعدة غير موجودة.');
    }
    const qty = Math.max(1, Math.floor(Number(body.quantity) || 1));
    const rented = computeRentedQty(db, equip.id);
    const available = Math.max(0, equip.totalQty - rented - equip.maintenanceQty);
    if (qty > available) {
      throw new Error(
        `المتاح حالياً للإدخال إلى الصيانة من "${equip.name}" هو ${available} وحدة فقط.`,
      );
    }
    equip.maintenanceQty += qty;
    const record: MaintenanceRecord = {
      id: generateId('mnt'),
      equipmentId: equip.id,
      equipmentName: equip.name,
      quantity: qty,
      issue: body.issue?.trim() || 'صيانة دورية وفحص تقني',
      cost: Math.max(0, Number(body.cost) || 0),
      startDate: body.startDate || new Date().toISOString().slice(0, 10),
      status: 'open',
      technician: body.technician?.trim() || undefined,
    };
    db.maintenance.unshift(record);
    return writeLocalDatabase(db);
  },

  async resolveMaintenance(id: string, finalCost?: number): Promise<ShopDatabase> {
    const db = await readLocalDatabase();
    const rec = db.maintenance.find((m) => m.id === id);
    if (!rec) {
      throw new Error('سجل الصيانة غير موجود.');
    }
    if (rec.status === 'resolved') {
      return db;
    }
    const equip = db.equipment.find((e) => e.id === rec.equipmentId);
    if (equip) {
      equip.maintenanceQty = Math.max(0, equip.maintenanceQty - rec.quantity);
    }
    rec.status = 'resolved';
    rec.completedDate = new Date().toISOString().slice(0, 10);
    if (typeof finalCost === 'number' && finalCost >= 0) {
      rec.cost = finalCost;
    }
    return writeLocalDatabase(db);
  },

  async importBackup(incoming: ShopDatabase): Promise<ShopDatabase> {
    if (
      !incoming ||
      !incoming.settings ||
      !Array.isArray(incoming.equipment) ||
      !Array.isArray(incoming.customers) ||
      !Array.isArray(incoming.contracts) ||
      !Array.isArray(incoming.maintenance)
    ) {
      throw new Error('ملف النسخة الاحتياطية غير صالح.');
    }
    return writeLocalDatabase(incoming);
  },

  async resetDatabase(mode: 'empty' | 'seed'): Promise<ShopDatabase> {
    const current = await readLocalDatabase();
    const nextDb =
      mode === 'seed'
        ? createSeedDatabase()
        : createEmptyDatabase(current.settings);
    return writeLocalDatabase(nextDb);
  },
};
