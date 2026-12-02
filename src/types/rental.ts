export type EquipmentCategory =
  | 'الخرسانة والخلط'
  | 'التكسير والحفر'
  | 'الطاقة والهواء'
  | 'السقالات والرفع'
  | 'الضغط والتمهيد'
  | 'أدوات القياس والتشطيب';

export interface EquipmentItem {
  id: string;
  code: string;
  name: string;
  category: EquipmentCategory;
  totalQty: number;
  maintenanceQty: number;
  dailyRate: number;
  weeklyRate: number;
  depositPerUnit: number;
  imageUrl?: string;
  notes?: string;
  createdAt: string;
}

export type CustomerType = 'contractor' | 'individual';

export interface Customer {
  id: string;
  name: string;
  company?: string;
  phone: string;
  nationalId?: string;
  address?: string;
  type: CustomerType;
  notes?: string;
  createdAt: string;
}

export interface RentalLineItem {
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  returnedQty: number;
  dailyRate: number;
  depositPerUnit: number;
  conditionOnReturn?: string;
}

export type PaymentMethod = 'نقدي' | 'تحويل بنكي' | 'صك';

export interface PaymentRecord {
  id: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export type ContractStatus = 'active' | 'partial' | 'completed';
export type DepositStatus = 'held' | 'returned' | 'deducted';

export interface RentalContract {
  id: string;
  contractNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  siteAddress: string;
  startDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  billedDaysOverride?: number;
  items: RentalLineItem[];
  deliveryFee: number;
  discount: number;
  damageFee: number;
  depositAmount: number;
  depositDocument: string;
  depositStatus: DepositStatus;
  payments: PaymentRecord[];
  status: ContractStatus;
  notes?: string;
  createdAt: string;
}

export type MaintenanceStatus = 'open' | 'resolved';

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  issue: string;
  cost: number;
  startDate: string;
  completedDate?: string;
  status: MaintenanceStatus;
  technician?: string;
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  currency: string;
  termsText: string;
  theme: 'light' | 'dark';
}

export interface ShopDatabase {
  settings: ShopSettings;
  equipment: EquipmentItem[];
  customers: Customer[];
  contracts: RentalContract[];
  maintenance: MaintenanceRecord[];
}
