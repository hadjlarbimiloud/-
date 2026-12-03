export type VisaCenterId =
  | 'bls-oran'
  | 'bls-algiers'
  | 'consulate-oran'
  | 'consulate-vienna';

export type VisaCategoryId =
  | 'tourism'
  | 'family'
  | 'business'
  | 'study'
  | 'residence';

export type AppointmentStatus =
  | 'confirmed'
  | 'pending_review'
  | 'waitlist'
  | 'cancelled';

export type ApplicationMode = 'individual' | 'family';
export type BookingMode = 'scheduled' | 'waitlist';

export interface VisaCenterInfo {
  id: VisaCenterId;
  code: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  weekendDays: number[]; // 0=Sun .. 6=Sat
  supportedCategories: VisaCategoryId[];
}

export interface VisaCategoryInfo {
  id: VisaCategoryId;
  title: string;
  subtitle: string;
  consularFeeEur: number;
  serviceFeeEur: number;
  processingDays: string;
  documents: Array<{
    id: string;
    title: string;
    detail: string;
    required: boolean;
  }>;
}

export interface CompanionApplicant {
  fullNameLatin: string;
  passportNumber: string;
  dateOfBirth: string;
  relationship: string;
}

export interface PrimaryApplicant {
  fullNameLatin: string;
  fullNameArabic: string;
  passportNumber: string;
  passportIssueDate: string;
  passportExpiryDate: string;
  dateOfBirth: string;
  nationality: string;
  email: string;
  phone: string;
}

export interface TravelInfo {
  departureDate: string;
  returnDate: string;
  destinationCity: string;
  accommodationType: 'حجز فندقي' | 'دعوة عائلية رسمية' | 'سكن جامعي / عقد إيجار';
}

export interface FeeSummary {
  consularEur: number;
  serviceEur: number;
  totalEur: number;
  totalDzdApprox: number;
}

export interface VisaAppointment {
  id: string;
  referenceNumber: string;
  centerId: VisaCenterId;
  visaType: VisaCategoryId;
  applicationMode: ApplicationMode;
  applicantsCount: number;
  primaryApplicant: PrimaryApplicant;
  companions: CompanionApplicant[];
  travelInfo: TravelInfo;
  bookingMode: BookingMode;
  appointmentDate: string;
  appointmentTime: string;
  fees: FeeSummary;
  status: AppointmentStatus;
  checklistCompleted: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeSlotAvailability {
  time: string;
  capacity: number;
  booked: number;
  available: number;
}

export interface DaySlotAvailability {
  date: string;
  totalAvailable: number;
  slots: TimeSlotAvailability[];
}

export interface VisaDatabase {
  appointments: VisaAppointment[];
  savedChecklists: Record<VisaCategoryId, string[]>;
}

export interface CreateAppointmentPayload {
  centerId: VisaCenterId;
  visaType: VisaCategoryId;
  applicationMode: ApplicationMode;
  applicantsCount: number;
  primaryApplicant: PrimaryApplicant;
  companions: CompanionApplicant[];
  travelInfo: TravelInfo;
  bookingMode: BookingMode;
  appointmentDate: string;
  appointmentTime: string;
  checklistCompleted: string[];
  notes?: string;
}

export interface UpdateAppointmentPayload {
  appointmentDate?: string;
  appointmentTime?: string;
  centerId?: VisaCenterId;
  bookingMode?: BookingMode;
  status?: AppointmentStatus;
  phone?: string;
  email?: string;
  destinationCity?: string;
  notes?: string;
}
