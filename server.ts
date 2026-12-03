import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeCenterSlots,
  generateReferenceNumber,
  readVisaDatabase,
  writeVisaDatabase,
} from './server/store.ts';
import type {
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
  VisaAppointment,
  VisaCategoryId,
  VisaCenterId,
} from './src/types/visa.ts';
import {
  calculateFees,
  getTodayISO,
  VISA_CATEGORIES,
  VISA_CENTERS,
} from './src/utils/visaData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

function isValidCenter(id: unknown): id is VisaCenterId {
  return VISA_CENTERS.some((c) => c.id === id);
}

function isValidCategory(id: unknown): id is VisaCategoryId {
  return VISA_CATEGORIES.some((c) => c.id === id);
}

// Get full database + slot availability for a center
app.get('/api/visa-data', (req, res) => {
  try {
    const db = readVisaDatabase();
    const centerParam = req.query.centerId;
    const centerId: VisaCenterId = isValidCenter(centerParam) ? centerParam : 'bls-oran';
    const slots = computeCenterSlots(db, centerId);
    res.json({ db, slots });
  } catch (err) {
    console.error('Failed to read visa database:', err);
    res.status(500).json({ error: 'تعذر تحميل بيانات مواعيد التأشيرة.' });
  }
});

// Get available slots for a specific center
app.get('/api/slots', (req, res) => {
  try {
    const db = readVisaDatabase();
    const centerParam = req.query.centerId;
    const centerId: VisaCenterId = isValidCenter(centerParam) ? centerParam : 'bls-oran';
    const slots = computeCenterSlots(db, centerId);
    res.json({ centerId, slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تحميل جدول المواعيد المتاحة.' });
  }
});

// Create new appointment request
app.post('/api/appointments', (req, res) => {
  try {
    const db = readVisaDatabase();
    const body = req.body as Partial<CreateAppointmentPayload>;

    if (!isValidCenter(body.centerId)) {
      res.status(400).json({ error: 'يرجى اختيار مركز قنصلي أو مركز BLS صالح.' });
      return;
    }
    if (!isValidCategory(body.visaType)) {
      res.status(400).json({ error: 'يرجى اختيار نوع التأشيرة المطلوب.' });
      return;
    }
    const primary = body.primaryApplicant;
    if (
      !primary ||
      !primary.fullNameLatin?.trim() ||
      !primary.passportNumber?.trim() ||
      !primary.phone?.trim() ||
      !primary.email?.trim()
    ) {
      res.status(400).json({
        error: 'يرجى استكمال الاسم باللاتينية، رقم جواز السفر، البريد الإلكتروني، ورقم الهاتف.',
      });
      return;
    }

    const bookingMode = body.bookingMode === 'waitlist' ? 'waitlist' : 'scheduled';
    const applicantsCount = Math.max(
      1,
      Math.min(6, body.applicationMode === 'family' ? Number(body.applicantsCount) || 2 : 1),
    );

    if (bookingMode === 'scheduled') {
      if (!body.appointmentDate || !body.appointmentTime) {
        res.status(400).json({ error: 'يرجى اختيار تاريخ وتوقيت الموعد.' });
        return;
      }
      const slots = computeCenterSlots(db, body.centerId);
      const day = slots.find((d) => d.date === body.appointmentDate);
      const slot = day?.slots.find((s) => s.time === body.appointmentTime);
      if (!slot || slot.available < applicantsCount) {
        res.status(409).json({
          error: 'عذراً، هذا التوقيت لم يعد يتسع لعدد المتقدمين المطلوب. يرجى اختيار توقيت آخر أو التسجيل في قائمة الانتظار.',
        });
        return;
      }
    }

    const today = getTodayISO();
    const newAppointment: VisaAppointment = {
      id: `apt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      referenceNumber: generateReferenceNumber(body.centerId, db),
      centerId: body.centerId,
      visaType: body.visaType,
      applicationMode: body.applicationMode === 'family' ? 'family' : 'individual',
      applicantsCount,
      primaryApplicant: {
        fullNameLatin: primary.fullNameLatin.trim().toUpperCase(),
        fullNameArabic: primary.fullNameArabic?.trim() || primary.fullNameLatin.trim(),
        passportNumber: primary.passportNumber.trim().toUpperCase(),
        passportIssueDate: primary.passportIssueDate || '',
        passportExpiryDate: primary.passportExpiryDate || '',
        dateOfBirth: primary.dateOfBirth || '',
        nationality: primary.nationality?.trim() || 'الجزائر',
        email: primary.email.trim(),
        phone: primary.phone.trim(),
      },
      companions: Array.isArray(body.companions)
        ? body.companions
            .filter((c) => c.fullNameLatin?.trim() && c.passportNumber?.trim())
            .map((c) => ({
              fullNameLatin: c.fullNameLatin.trim().toUpperCase(),
              passportNumber: c.passportNumber.trim().toUpperCase(),
              dateOfBirth: c.dateOfBirth || '',
              relationship: c.relationship || 'مرافق عائلي',
            }))
        : [],
      travelInfo: {
        departureDate: body.travelInfo?.departureDate || '',
        returnDate: body.travelInfo?.returnDate || '',
        destinationCity: body.travelInfo?.destinationCity || 'مدريد (Madrid)',
        accommodationType: body.travelInfo?.accommodationType || 'حجز فندقي',
      },
      bookingMode,
      appointmentDate: body.appointmentDate || today,
      appointmentTime: bookingMode === 'waitlist' ? 'قائمة انتظار' : body.appointmentTime || '09:15',
      fees: calculateFees(body.visaType, applicantsCount),
      status: bookingMode === 'waitlist' ? 'waitlist' : 'confirmed',
      checklistCompleted: Array.isArray(body.checklistCompleted) ? body.checklistCompleted : [],
      notes: body.notes?.trim() || undefined,
      createdAt: today,
      updatedAt: today,
    };

    db.appointments.unshift(newAppointment);
    writeVisaDatabase(db);
    const slots = computeCenterSlots(db, body.centerId);
    res.status(201).json({ db, created: newAppointment, slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تسجيل طلب الموعد.' });
  }
});

// Update / reschedule / cancel appointment
app.put('/api/appointments/:id', (req, res) => {
  try {
    const db = readVisaDatabase();
    const idx = db.appointments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'طلب الموعد غير موجود.' });
      return;
    }

    const current = db.appointments[idx];
    const body = req.body as UpdateAppointmentPayload;
    const nextCenterId = body.centerId && isValidCenter(body.centerId) ? body.centerId : current.centerId;
    const nextBookingMode = body.bookingMode ?? current.bookingMode;
    const nextDate = body.appointmentDate ?? current.appointmentDate;
    const nextTime = body.appointmentTime ?? current.appointmentTime;
    const nextStatus = body.status ?? current.status;

    if (
      nextStatus !== 'cancelled' &&
      nextBookingMode === 'scheduled' &&
      (nextDate !== current.appointmentDate ||
        nextTime !== current.appointmentTime ||
        nextCenterId !== current.centerId ||
        current.status === 'cancelled')
    ) {
      const slots = computeCenterSlots(db, nextCenterId);
      const day = slots.find((d) => d.date === nextDate);
      const slot = day?.slots.find((s) => s.time === nextTime);
      if (!slot || slot.available < current.applicantsCount) {
        res.status(409).json({
          error: 'التوقيت الجديد غير متاح لهذا العدد من المتقدمين.',
        });
        return;
      }
    }

    db.appointments[idx] = {
      ...current,
      centerId: nextCenterId,
      bookingMode: nextBookingMode,
      appointmentDate: nextDate,
      appointmentTime: nextBookingMode === 'waitlist' ? 'قائمة انتظار' : nextTime,
      status: nextStatus,
      primaryApplicant: {
        ...current.primaryApplicant,
        phone: body.phone?.trim() || current.primaryApplicant.phone,
        email: body.email?.trim() || current.primaryApplicant.email,
      },
      travelInfo: {
        ...current.travelInfo,
        destinationCity: body.destinationCity || current.travelInfo.destinationCity,
      },
      notes: body.notes !== undefined ? body.notes.trim() || undefined : current.notes,
      updatedAt: getTodayISO(),
    };

    writeVisaDatabase(db);
    const slots = computeCenterSlots(db, nextCenterId);
    res.json({ db, updated: db.appointments[idx], slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر تحديث طلب الموعد.' });
  }
});

// Delete appointment
app.delete('/api/appointments/:id', (req, res) => {
  try {
    const db = readVisaDatabase();
    const existing = db.appointments.find((a) => a.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'طلب الموعد غير موجود.' });
      return;
    }
    db.appointments = db.appointments.filter((a) => a.id !== req.params.id);
    writeVisaDatabase(db);
    const slots = computeCenterSlots(db, existing.centerId);
    res.json({ db, slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر حذف طلب الموعد.' });
  }
});

// Save document readiness checklist for a category
app.put('/api/checklist/:categoryId', (req, res) => {
  try {
    const categoryId = req.params.categoryId;
    if (!isValidCategory(categoryId)) {
      res.status(400).json({ error: 'فئة التأشيرة غير صالحة.' });
      return;
    }
    const db = readVisaDatabase();
    const items = Array.isArray(req.body?.items)
      ? req.body.items.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    db.savedChecklists = {
      ...db.savedChecklists,
      [categoryId]: items,
    };
    writeVisaDatabase(db);
    res.json({ db });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'تعذر حفظ قائمة الوثائق.' });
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
