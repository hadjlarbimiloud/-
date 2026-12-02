import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeRentedQty,
  createEmptyDatabase,
  createSeedDatabase,
  generateId,
  nextContractNumber,
  readDatabase,
  validatePaymentMethod,
  writeDatabase,
} from './server/store.ts';
import type {
  Customer,
  DepositStatus,
  EquipmentItem,
  MaintenanceRecord,
  PaymentMethod,
  RentalContract,
  ShopDatabase,
  ShopSettings,
} from './src/types/rental.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '5mb' }));

// Fetch full shop database
app.get('/api/shop-data', (_req, res) => {
  try {
    const db = readDatabase();
    res.json(db);
  } catch (err) {
    console.error('Failed to read shop database:', err);
    res.status(500).json({ error: 'تعذر قراءة بيانات المحل.' });
  }
});

// Update shop settings
app.put('/api/settings', (req, res) => {
  try {
    const db = readDatabase();
    const incoming = req.body as Partial<ShopSettings>;
    db.settings = {
      ...db.settings,
      shopName: typeof incoming.shopName === 'string' && incoming.shopName.trim() ? incoming.shopName.trim() : db.settings.shopName,
      ownerName: typeof incoming.ownerName === 'string' ? incoming.ownerName.trim() : db.settings.ownerName,
      phone: typeof incoming.phone === 'string' ? incoming.phone.trim() : db.settings.phone,
      address: typeof incoming.address === 'string' ? incoming.address.trim() : db.settings.address,
      currency: typeof incoming.currency === 'string' && incoming.currency.trim() ? incoming.currency.trim() : db.settings.currency,
      termsText: typeof incoming.termsText === 'string' ? incoming.termsText.trim() : db.settings.termsText,
      theme: incoming.theme === 'dark' ? 'dark' : 'light',
    };
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تحديث إعدادات المحل.' });
  }
});

// Equipment CRUD
app.post('/api/equipment', (req, res) => {
  try {
    const db = readDatabase();
    const body = req.body as Partial<EquipmentItem>;
    if (!body.name?.trim()) {
      res.status(400).json({ error: 'يرجى إدخال اسم المعدة.' });
      return;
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
    writeDatabase(db);
    res.status(201).json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر إضافة المعدة.' });
  }
});

app.put('/api/equipment/:id', (req, res) => {
  try {
    const db = readDatabase();
    const idx = db.equipment.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'المعدة غير موجودة.' });
      return;
    }
    const current = db.equipment[idx];
    const body = req.body as Partial<EquipmentItem>;
    const rented = computeRentedQty(db, current.id);
    const nextTotalQty = Math.max(1, Number(body.totalQty ?? current.totalQty));
    if (nextTotalQty < rented + current.maintenanceQty) {
      res.status(400).json({
        error: `لا يمكن تقليص الكمية الإجمالية لأقل من الكمية المؤجرة وقيد الصيانة (${rented + current.maintenanceQty}).`,
      });
      return;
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
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تعديل المعدة.' });
  }
});

app.delete('/api/equipment/:id', (req, res) => {
  try {
    const db = readDatabase();
    const rented = computeRentedQty(db, req.params.id);
    if (rented > 0) {
      res.status(400).json({ error: 'لا يمكن حذف معدة توجد منها وحدات مؤجرة حالياً.' });
      return;
    }
    db.equipment = db.equipment.filter((e) => e.id !== req.params.id);
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر حذف المعدة.' });
  }
});

// Customers CRUD
app.post('/api/customers', (req, res) => {
  try {
    const db = readDatabase();
    const body = req.body as Partial<Customer>;
    if (!body.name?.trim() || !body.phone?.trim()) {
      res.status(400).json({ error: 'يرجى إدخال اسم الزبون ورقم الهاتف.' });
      return;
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
    writeDatabase(db);
    res.status(201).json({ db, createdCustomer: newCustomer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر إضافة الزبون.' });
  }
});

app.put('/api/customers/:id', (req, res) => {
  try {
    const db = readDatabase();
    const idx = db.customers.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الزبون غير موجود.' });
      return;
    }
    const current = db.customers[idx];
    const body = req.body as Partial<Customer>;
    db.customers[idx] = {
      ...current,
      name: body.name?.trim() || current.name,
      company: body.company !== undefined ? body.company?.trim() || undefined : current.company,
      phone: body.phone?.trim() || current.phone,
      nationalId: body.nationalId !== undefined ? body.nationalId?.trim() || undefined : current.nationalId,
      address: body.address !== undefined ? body.address?.trim() || undefined : current.address,
      type: body.type === 'contractor' || body.type === 'individual' ? body.type : current.type,
      notes: body.notes !== undefined ? body.notes?.trim() || undefined : current.notes,
    };
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تحديث بيانات الزبون.' });
  }
});

app.delete('/api/customers/:id', (req, res) => {
  try {
    const db = readDatabase();
    const hasContracts = db.contracts.some((c) => c.customerId === req.params.id);
    if (hasContracts) {
      res.status(400).json({ error: 'لا يمكن حذف زبون مرتبط بعقود كراء مسجلة.' });
      return;
    }
    db.customers = db.customers.filter((c) => c.id !== req.params.id);
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر حذف الزبون.' });
  }
});

// Contracts
app.post('/api/contracts', (req, res) => {
  try {
    const db = readDatabase();
    const body = req.body as {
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
    };

    const customer = db.customers.find((c) => c.id === body.customerId);
    if (!customer) {
      res.status(400).json({ error: 'يرجى اختيار زبون صحيح.' });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'يرجى اختيار معدة واحدة على الأقل.' });
      return;
    }

    const lineItems = [];
    for (const reqItem of body.items) {
      const equip = db.equipment.find((e) => e.id === reqItem.equipmentId);
      if (!equip) {
        res.status(400).json({ error: 'إحدى المعدات المختارة غير موجودة.' });
        return;
      }
      const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 0));
      const rented = computeRentedQty(db, equip.id);
      const available = Math.max(0, equip.totalQty - rented - equip.maintenanceQty);
      if (qty > available) {
        res.status(400).json({
          error: `الكمية المتاحة من "${equip.name}" هي ${available} فقط.`,
        });
        return;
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
    writeDatabase(db);
    res.status(201).json({ db, createdContract: contract });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر إنشاء عقد الكراء.' });
  }
});

app.post('/api/contracts/:id/payment', (req, res) => {
  try {
    const db = readDatabase();
    const contract = db.contracts.find((c) => c.id === req.params.id);
    if (!contract) {
      res.status(404).json({ error: 'العقد غير موجود.' });
      return;
    }
    const amount = Number(req.body?.amount) || 0;
    if (amount <= 0) {
      res.status(400).json({ error: 'يرجى إدخال مبلغ دفع صحيح أكبر من الصفر.' });
      return;
    }
    contract.payments.push({
      id: generateId('pay'),
      amount,
      method: validatePaymentMethod(req.body?.method),
      date: req.body?.date || new Date().toISOString().slice(0, 10),
      note: typeof req.body?.note === 'string' && req.body.note.trim() ? req.body.note.trim() : 'دفعة مالية',
    });
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تسجيل الدفعة.' });
  }
});

app.post('/api/contracts/:id/extend', (req, res) => {
  try {
    const db = readDatabase();
    const contract = db.contracts.find((c) => c.id === req.params.id);
    if (!contract) {
      res.status(404).json({ error: 'العقد غير موجود.' });
      return;
    }
    const newDate = String(req.body?.expectedReturnDate || '');
    if (!newDate || newDate < contract.startDate) {
      res.status(400).json({ error: 'تاريخ الإرجاع الجديد غير صالح.' });
      return;
    }
    contract.expectedReturnDate = newDate;
    if (typeof req.body?.note === 'string' && req.body.note.trim()) {
      contract.notes = contract.notes
        ? `${contract.notes} | تمديد: ${req.body.note.trim()}`
        : `تمديد: ${req.body.note.trim()}`;
    }
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تمديد العقد.' });
  }
});

app.post('/api/contracts/:id/return', (req, res) => {
  try {
    const db = readDatabase();
    const contract = db.contracts.find((c) => c.id === req.params.id);
    if (!contract) {
      res.status(404).json({ error: 'العقد غير موجود.' });
      return;
    }

    const body = req.body as {
      returnDate: string;
      billedDaysOverride?: number;
      damageFee?: number;
      discount?: number;
      depositStatus?: DepositStatus;
      finalPayment?: number;
      paymentMethod?: PaymentMethod;
      items: Array<{ equipmentId: string; returnNowQty: number; conditionOnReturn?: string }>;
    };

    if (Array.isArray(body.items)) {
      for (const ret of body.items) {
        const line = contract.items.find((i) => i.equipmentId === ret.equipmentId);
        if (!line) continue;
        const maxRemaining = Math.max(0, line.quantity - line.returnedQty);
        const returnNow = Math.min(maxRemaining, Math.max(0, Math.floor(Number(ret.returnNowQty) || 0)));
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

    const allReturned = contract.items.every((item) => item.returnedQty >= item.quantity);
    const anyReturned = contract.items.some((item) => item.returnedQty > 0);

    if (allReturned) {
      contract.status = 'completed';
      contract.actualReturnDate = body.returnDate || new Date().toISOString().slice(0, 10);
      if (body.depositStatus === 'returned' || body.depositStatus === 'deducted' || body.depositStatus === 'held') {
        contract.depositStatus = body.depositStatus;
      } else {
        contract.depositStatus = 'returned';
      }
    } else if (anyReturned) {
      contract.status = 'partial';
    }

    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تسجيل إرجاع المعدات.' });
  }
});

app.delete('/api/contracts/:id', (req, res) => {
  try {
    const db = readDatabase();
    db.contracts = db.contracts.filter((c) => c.id !== req.params.id);
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر حذف العقد.' });
  }
});

// Maintenance
app.post('/api/maintenance', (req, res) => {
  try {
    const db = readDatabase();
    const body = req.body as {
      equipmentId: string;
      quantity: number;
      issue: string;
      cost?: number;
      startDate?: string;
      technician?: string;
    };
    const equip = db.equipment.find((e) => e.id === body.equipmentId);
    if (!equip) {
      res.status(400).json({ error: 'المعدة غير موجودة.' });
      return;
    }
    const qty = Math.max(1, Math.floor(Number(body.quantity) || 1));
    const rented = computeRentedQty(db, equip.id);
    const available = Math.max(0, equip.totalQty - rented - equip.maintenanceQty);
    if (qty > available) {
      res.status(400).json({
        error: `المتاح حالياً للإدخال إلى الصيانة من "${equip.name}" هو ${available} وحدة فقط.`,
      });
      return;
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
    writeDatabase(db);
    res.status(201).json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تسجيل أمر الصيانة.' });
  }
});

app.post('/api/maintenance/:id/resolve', (req, res) => {
  try {
    const db = readDatabase();
    const rec = db.maintenance.find((m) => m.id === req.params.id);
    if (!rec) {
      res.status(404).json({ error: 'سجل الصيانة غير موجود.' });
      return;
    }
    if (rec.status === 'resolved') {
      res.json(db);
      return;
    }
    const equip = db.equipment.find((e) => e.id === rec.equipmentId);
    if (equip) {
      equip.maintenanceQty = Math.max(0, equip.maintenanceQty - rec.quantity);
    }
    rec.status = 'resolved';
    rec.completedDate = new Date().toISOString().slice(0, 10);
    if (typeof req.body?.finalCost === 'number' && req.body.finalCost >= 0) {
      rec.cost = req.body.finalCost;
    }
    writeDatabase(db);
    res.json(db);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر إتمام الصيانة.' });
  }
});

// Backup & Reset
app.post('/api/backup/import', (req, res) => {
  try {
    const incoming = req.body as ShopDatabase;
    if (
      !incoming ||
      !incoming.settings ||
      !Array.isArray(incoming.equipment) ||
      !Array.isArray(incoming.customers) ||
      !Array.isArray(incoming.contracts) ||
      !Array.isArray(incoming.maintenance)
    ) {
      res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح.' });
      return;
    }
    writeDatabase(incoming);
    res.json(incoming);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر استيراد النسخة الاحتياطية.' });
  }
});

app.post('/api/backup/reset', (req, res) => {
  try {
    const mode = req.body?.mode === 'seed' ? 'seed' : 'empty';
    const current = readDatabase();
    const nextDb =
      mode === 'seed'
        ? createSeedDatabase()
        : createEmptyDatabase(current.settings);
    writeDatabase(nextDb);
    res.json(nextDb);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر إعادة تهيئة البيانات.' });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
