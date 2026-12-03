import type {
  CreateAppointmentPayload,
  DaySlotAvailability,
  UpdateAppointmentPayload,
  VisaAppointment,
  VisaCategoryId,
  VisaCenterId,
  VisaDatabase,
} from '../types/visa';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error
        ? data.error
        : 'حدث خطأ أثناء الاتصال بالخادم.',
    );
  }
  return data as T;
}

export const visaApi = {
  getInitialData(centerId: VisaCenterId = 'bls-oran'): Promise<{
    db: VisaDatabase;
    slots: DaySlotAvailability[];
  }> {
    return requestJson(`/api/visa-data?centerId=${encodeURIComponent(centerId)}`);
  },

  getSlots(centerId: VisaCenterId): Promise<{
    centerId: VisaCenterId;
    slots: DaySlotAvailability[];
  }> {
    return requestJson(`/api/slots?centerId=${encodeURIComponent(centerId)}`);
  },

  createAppointment(payload: CreateAppointmentPayload): Promise<{
    db: VisaDatabase;
    created: VisaAppointment;
    slots: DaySlotAvailability[];
  }> {
    return requestJson('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAppointment(
    id: string,
    payload: UpdateAppointmentPayload,
  ): Promise<{
    db: VisaDatabase;
    updated: VisaAppointment;
    slots: DaySlotAvailability[];
  }> {
    return requestJson(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAppointment(id: string): Promise<{
    db: VisaDatabase;
    slots: DaySlotAvailability[];
  }> {
    return requestJson(`/api/appointments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  saveChecklist(
    categoryId: VisaCategoryId,
    items: string[],
  ): Promise<{ db: VisaDatabase }> {
    return requestJson(`/api/checklist/${encodeURIComponent(categoryId)}`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
  },
};
