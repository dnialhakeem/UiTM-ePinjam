export type Lang = 'BM' | 'EN';

export type PersonaRole = 'STUDENT' | 'ADVISOR' | 'OFFICER' | 'ORG_ADMIN';

export interface Persona {
  id: string;
  name: string;
  email: string;
  role: PersonaRole;
  roleLabelBM: string;
  roleLabelEN: string;
  unit: string;
  phone: string;
  studentOrStaffId: string;
  icon: string;
  avatarUrl?: string;
}

export type EquipmentUnit = 'PTAR' | 'HEP' | 'Pusat Sukan';
export type EquipmentCategory = 'AV' | 'IT' | 'Sukan' | 'Luar & Acara';

export interface EquipmentSpec {
  icon: string;
  labelBM: string;
  labelEN: string;
}

export interface EquipmentRules {
  maxDays: number;
  requiresAdvisor: boolean;
  requiresSpecialApproval: boolean;
  leadTimeHours: number;
  maxPerBooking: number;
}

export interface EquipmentItem {
  id: string;
  nameBM: string;
  nameEN: string;
  unit: EquipmentUnit;
  unitFullName: string;
  category: EquipmentCategory;
  available: number;
  total: number;
  imageUrl: string;
  imageAlt: string;
  icon: string;
  specs: EquipmentSpec[];
  rules: EquipmentRules;
  decemberAvailability: Record<number, number>;
}

export interface CartItem {
  equipmentId: string;
  quantity: number;
}

export type BookingStatus =
  | 'MENUNGGU_PENASIHAT'
  | 'MENUNGGU_PEGAWAI'
  | 'DILULUSKAN'
  | 'DIAMBIL'
  | 'DIPULANGKAN'
  | 'DITOLAK'
  | 'DIBATALKAN';

export type SlaLevel = 'RED' | 'AMBER' | 'GREEN';

export interface TimelineStep {
  key: 'submitted' | 'endorsed' | 'approved' | 'pickup' | 'return';
  labelBM: string;
  labelEN: string;
  timestamp?: string;
  actor?: string;
  completed: boolean;
}

export interface BookingEquipmentLine {
  equipmentId: string;
  nameBM: string;
  nameEN: string;
  quantity: number;
  icon: string;
}

export interface Booking {
  id: string; // e.g. BK-2026-000012
  pickupCode: string; // 6-digit code e.g. 482915
  applicantName: string;
  applicantPhone: string;
  applicantId: string;
  programName: string;
  programType: string;
  organizer: string;
  location: string;
  participants: number;
  advisorName: string;
  supportingDocUrl: string;
  unit: EquipmentUnit;
  unitFullName: string;
  pickupDate: string;
  returnDate: string;
  status: BookingStatus;
  slaLevel: SlaLevel;
  slaHoursLabelBM: string;
  slaHoursLabelEN: string;
  items: BookingEquipmentLine[];
  timeline: TimelineStep[];
  rejectionReason?: string;
  handedOverAt?: string;
  returnedAt?: string;
}

export interface OverdueRecord {
  id: string;
  bookingRef: string;
  borrowerName: string;
  equipmentNameBM: string;
  equipmentNameEN: string;
  phone: string;
  daysOverdue: number;
  remindedAt?: string;
}

export interface IncidentRecord {
  id: string;
  bookingRef: string;
  equipmentName: string;
  borrowerName: string;
  severity: 'RINGAN' | 'SEDERHANA' | 'KRITIKAL';
  description: string;
  reportedAt: string;
  status: 'TERBUKA' | 'SELESAI';
}

export interface AppNotification {
  id: string;
  titleBM: string;
  titleEN: string;
  bodyBM: string;
  bodyEN: string;
  time: string;
  read: boolean;
  bookingId?: string;
}

export interface AppConfig {
  demoMode: boolean;
  allowedDomains: string[];
  defaultLanguage: Lang;
  fridayBreakStart: string;
  fridayBreakEnd: string;
  slaAmberHours: number;
  slaRedHours: number;
  updatedBy?: string;
}

export interface OrganizationDoc {
  id: string;
  code: string;
  name: string;
  type: 'UNIT' | 'FACULTY' | 'CLUB';
  counterLocation?: string;
  active: boolean;
}

export interface CategoryDoc {
  id: string;
  code: string;
  nameBM: string;
  nameEN: string;
  requiresAdvisor: boolean;
  requiresSpecialApproval: boolean;
  active: boolean;
  sortOrder: number;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  role: PersonaRole;
  organizationId?: string;
  studentOrStaffId?: string;
  phone?: string;
  facultyOrClub?: string;
  preferredLang: Lang;
  profileCompleted: boolean;
}

export interface RoleAssignmentDoc {
  email: string;
  role: PersonaRole;
  organizationId: string;
  active: boolean;
  assignedBy?: string;
}

export type AppScreen =
  | 'login'
  | 'profileCompletion'
  | 'catalogue'
  | 'detail'
  | 'wizard'
  | 'bookings'
  | 'profile'
  | 'officer';
