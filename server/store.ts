import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  DaySlotAvailability,
  VisaAppointment,
  VisaCategoryId,
  VisaCenterId,
  VisaDatabase,
} from '../src/types/visa.ts';
import {
  calculateFees,
  DEFAULT_SLOT_TIMES,
  getCenterById,
  getTodayISO,
  shiftISO,
  SLOT_CAPACITY_PER_TIME,
} from '../src/utils/visaData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'visa-db.json');

export function createSeedVisaDatabase(): VisaDatabase {
  const today = getTodayISO();
  const sampleDate1 = nextWorkingDay(today, 'bls-oran', 4);
  const sampleDate2 = nextWorkingDay(today, 'bls-algiers', 6);
  const sampleDate3 = nextWorkingDay(today, 'consulate-vienna', 5);

  const appointments: VisaAppointment[] = [
    {
      id: 'apt-1001',
      referenceNumber: 'ESP-ORN-2026-4108',
      centerId: 'bls-oran',
      visaType: 'tourism',
      applicationMode: 'individual',
      applicantsCount: 1,
      primaryApplicant: {
        fullNameLatin: 'MANSOURI KARIM',
        fullNameArabic: 'كريم منصوري',
        passportNumber: '240881923',
        passportIssueDate: '2024-03-12',
        passportExpiryDate: '2034-03-11',
        dateOfBirth: '1991-07-19',
        nationality: 'الجزائر',
        email: 'k.mansouri@example.com',
        phone: '0661 48 92 10',
      },
      companions: [],
      travelInfo: {
        departureDate: shiftISO(today, 38),
        returnDate: shiftISO(today, 48),
        destinationCity: 'برشلونة (Barcelona)',
        accommodationType: 'حجز فندقي',
      },
      bookingMode: 'scheduled',
      appointmentDate: sampleDate1,
      appointmentTime: '09:15',
      fees: calculateFees('tourism', 1),
      status: 'confirmed',
      checklistCompleted: ['doc-form', 'doc-passport', 'doc-photos', 'doc-insurance'],
      notes: 'يرجى الحضور قبل الموعد بـ 15 دقيقة مع النسخ الأصلية.',
      createdAt: shiftISO(today, -2),
      updatedAt: shiftISO(today, -2),
    },
    {
      id: 'apt-1002',
      referenceNumber: 'ESP-ALG-2026-4115',
      centerId: 'bls-algiers',
      visaType: 'family',
      applicationMode: 'family',
      applicantsCount: 2,
      primaryApplicant: {
        fullNameLatin: 'BOUKHALFA NADIA',
        fullNameArabic: 'نادية بوخالفة',
        passportNumber: '231049821',
        passportIssueDate: '2023-06-05',
        passportExpiryDate: '2033-06-04',
        dateOfBirth: '1986-11-02',
        nationality: 'الجزائر',
        email: 'nadia.b@example.com',
        phone: '0552 30 71 44',
      },
      companions: [
        {
          fullNameLatin: 'BOUKHALFA YANIS',
          passportNumber: '240119402',
          dateOfBirth: '2016-04-21',
          relationship: 'ابن / ابنة',
        },
      ],
      travelInfo: {
        departureDate: shiftISO(today, 45),
        returnDate: shiftISO(today, 62),
        destinationCity: 'أليكانتي (Alicante)',
        accommodationType: 'دعوة عائلية رسمية',
      },
      bookingMode: 'scheduled',
      appointmentDate: sampleDate2,
      appointmentTime: '10:00',
      fees: calculateFees('family', 2),
      status: 'pending_review',
      checklistCompleted: ['doc-form', 'doc-passport', 'doc-invitation'],
      notes: 'ملف عائلي مع رسالة دعوة مصدقة من أليكانتي.',
      createdAt: shiftISO(today, -1),
      updatedAt: shiftISO(today, -1),
    },
    {
      id: 'apt-1003',
      referenceNumber: 'ESP-VIE-2026-4122',
      centerId: 'consulate-vienna',
      visaType: 'business',
      applicationMode: 'individual',
      applicantsCount: 1,
      primaryApplicant: {
        fullNameLatin: 'HADJALI AMINE',
        fullNameArabic: 'أمين حاج علي',
        passportNumber: '220987441',
        passportIssueDate: '2022-09-18',
        passportExpiryDate: '2032-09-17',
        dateOfBirth: '1989-02-14',
        nationality: 'الجزائر',
        email: 'a.hadjali@example.com',
        phone: '+43 660 412 8890',
      },
      companions: [],
      travelInfo: {
        departureDate: shiftISO(today, 30),
        returnDate: shiftISO(today, 36),
        destinationCity: 'مدريد (Madrid)',
        accommodationType: 'حجز فندقي',
      },
      bookingMode: 'scheduled',
      appointmentDate: sampleDate3,
      appointmentTime: '11:00',
      fees: calculateFees('business', 1),
      status: 'confirmed',
      checklistCompleted: ['doc-form', 'doc-passport', 'doc-company-invite'],
      createdAt: today,
      updatedAt: today,
    },
  ];

  const savedChecklists: Record<VisaCategoryId, string[]> = {
    tourism: [],
    family: [],
    business: [],
    study: [],
    residence: [],
  };

  return { appointments, savedChecklists };
}

function nextWorkingDay(baseISO: string, centerId: VisaCenterId, minOffset: number): string {
  const center = getCenterById(centerId);
  let offset = minOffset;
  while (offset < minOffset + 14) {
    const candidate = shiftISO(baseISO, offset);
    const [y, m, d] = candidate.split('-').map(Number);
    const dayOfWeek = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    if (!center.weekendDays.includes(dayOfWeek)) {
      return candidate;
    }
    offset += 1;
  }
  return shiftISO(baseISO, minOffset);
}

export function readVisaDatabase(): VisaDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedVisaDatabase();
    writeVisaDatabase(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as VisaDatabase;
    if (!Array.isArray(parsed.appointments)) {
      throw new Error('Invalid DB shape');
    }
    return parsed;
  } catch {
    const seed = createSeedVisaDatabase();
    writeVisaDatabase(seed);
    return seed;
  }
}

export function writeVisaDatabase(db: VisaDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function computeCenterSlots(
  db: VisaDatabase,
  centerId: VisaCenterId,
  daysCount = 21,
): DaySlotAvailability[] {
  const center = getCenterById(centerId);
  const today = getTodayISO();
  const result: DaySlotAvailability[] = [];

  for (let offset = 1; offset <= daysCount + 8 && result.length < 15; offset++) {
    const dateISO = shiftISO(today, offset);
    const [y, m, d] = dateISO.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    if (center.weekendDays.includes(weekday)) continue;

    const slots = DEFAULT_SLOT_TIMES.map((time, idx) => {
      // Deterministic baseline occupancy so some popular morning slots appear tighter realistically
      const hash = (y + m * 31 + d * 7 + idx * 13 + center.code.charCodeAt(0)) % 4;
      const baseOccupied = offset <= 2 && idx < 2 ? SLOT_CAPACITY_PER_TIME - 1 : hash === 0 ? 2 : hash === 1 ? 1 : 0;

      const userBooked = db.appointments
        .filter(
          (a) =>
            a.status !== 'cancelled' &&
            a.bookingMode === 'scheduled' &&
            a.centerId === centerId &&
            a.appointmentDate === dateISO &&
            a.appointmentTime === time,
        )
        .reduce((sum, a) => sum + Math.max(1, a.applicantsCount), 0);

      const booked = Math.min(SLOT_CAPACITY_PER_TIME, baseOccupied + userBooked);
      const available = Math.max(0, SLOT_CAPACITY_PER_TIME - booked);
      return {
        time,
        capacity: SLOT_CAPACITY_PER_TIME,
        booked,
        available,
      };
    });

    const totalAvailable = slots.reduce((s, slot) => s + slot.available, 0);
    result.push({
      date: dateISO,
      totalAvailable,
      slots,
    });
  }

  return result;
}

export function generateReferenceNumber(centerId: VisaCenterId, db: VisaDatabase): string {
  const center = getCenterById(centerId);
  const year = new Date().getFullYear();
  let maxSeq = 4125;
  for (const apt of db.appointments) {
    const match = apt.referenceNumber.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `ESP-${center.code}-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}
