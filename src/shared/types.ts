export type UserRole =
  | 'customer'
  | 'organisation_owner'
  | 'organisation_admin'
  | 'staff_operator'
  | 'platform_admin';

export type OrganisationCategory =
  | 'Hospitals'
  | 'Clinics'
  | 'Banks'
  | 'Government Offices'
  | 'Salons'
  | 'Restaurants'
  | 'Educational Institutions'
  | 'Service Centres'
  | 'Other Services';

export type ApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type BookingStatus =
  | 'waiting'
  | 'checked_in'
  | 'serving'
  | 'completed'
  | 'cancelled'
  | 'missed';

export type CrowdLevel = 'low' | 'moderate' | 'high' | 'insufficient_data';

export interface UserAccount {
  id: string;
  uid?: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  isSeniorCitizen: boolean;
  language: string;
  easyAccessMode: boolean;
  organisationId?: string;
  assignedBranchId?: string;
  assignedCounterIds?: string[];
  notificationPrefs: {
    inApp: boolean;
    browser: boolean;
    push: boolean;
    email: boolean;
    sms: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface FamilyMember {
  id: string;
  userId: string;
  fullName: string;
  relationship: 'Parent' | 'Senior Family Member' | 'Spouse' | 'Child' | 'Dependant' | 'Other';
  age: number;
  isSenior: boolean;
  consentGranted: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalityNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface CityNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  localities: LocalityNode[];
}

export interface DistrictNode {
  id: string;
  name: string;
  cities: CityNode[];
}

export interface StateNode {
  id: string;
  name: string;
  type: 'state' | 'union_territory';
  districts: DistrictNode[];
}

export interface CountryNode {
  id: string;
  code: string;
  name: string;
  states: StateNode[];
}

export interface OperatingHours {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  open: string; // HH:mm
  close: string; // HH:mm
  closed: boolean;
  breakStart?: string;
  breakEnd?: string;
}

export interface DocumentChecklistItem {
  id: string;
  name: string;
  required: boolean;
  instructions: string;
}

export interface ServiceItem {
  id: string;
  organisationId: string;
  branchId: string;
  name: string;
  description: string;
  prefix: string; // e.g., 'OPD', 'BNK', 'DOC'
  avgDurationMinutes: number;
  dailyLimit: number;
  priorityEligible: boolean;
  active: boolean;
  operatingHoursLabel: string;
  documents: DocumentChecklistItem[];
}

export interface CounterItem {
  id: string;
  organisationId: string;
  branchId: string;
  name: string;
  serviceIds: string[];
  status: 'active' | 'paused' | 'closed';
  assignedStaffId?: string;
  assignedStaffName?: string;
  currentTokenId?: string | null;
  currentTokenNumber?: string | null;
}

export interface QueueRules {
  seniorPriorityEnabled: boolean;
  seniorRatioPerNormal: number; // Fairness rule: e.g., 1 senior served per 2 normal tokens
  noShowGraceMinutes: number;
  maxRecallAttempts: number;
  tokenExpiryMinutes: number;
  allowWalkIns: boolean;
}

export interface BranchItem {
  id: string;
  organisationId: string;
  name: string;
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  address: string;
  lat?: number;
  lng?: number;
  announcement: string;
  operatingHours: OperatingHours[];
  holidays: { date: string; reason: string }[];
  queuePaused: boolean;
  active: boolean;
}

export interface OrganisationItem {
  id: string;
  name: string;
  category: OrganisationCategory;
  ownerId: string;
  ownerName: string;
  officialEmail: string;
  contactNumber: string;
  description: string;
  imageUrl: string;
  status: ApplicationStatus;
  queueRules: QueueRules;
  createdAt: string;
  updatedAt: string;
}

export interface OrganisationApplication {
  id: string;
  applicantUserId?: string;
  organisationName: string;
  category: OrganisationCategory;
  ownerName: string;
  officialEmail: string;
  contactNumber: string;
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  address: string;
  lat?: number;
  lng?: number;
  description: string;
  verificationDocNote: string;
  status: ApplicationStatus;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QueueBooking {
  id: string;
  bookingCode: string;
  tokenNumber: string;
  tokenSeq: number;
  qrVerificationId: string;
  qrSignature: string;
  userId: string; // 'walkin' for kiosk/staff walk-in
  customerName: string;
  beneficiaryName: string;
  beneficiaryRelation: string;
  organisationId: string;
  organisationName: string;
  branchId: string;
  branchName: string;
  serviceId: string;
  serviceName: string;
  counterId?: string;
  counterName: string;
  bookingDate: string; // YYYY-MM-DD
  timeSlot: string;
  source: 'online' | 'voice' | 'walk_in' | 'kiosk';
  isSeniorPriority: boolean;
  seniorVerifiedByStaff: boolean;
  status: BookingStatus;
  recallCount: number;
  preparedDocuments: string[];
  estimatedWaitMinutes: number;
  queuePosition: number;
  checkedInAt?: string;
  servingStartedAt?: string;
  completedAt?: string;
  actualWaitMinutes?: number;
  actualServiceMinutes?: number;
  createdAt: string;
  updatedAt: string;
  auditTrail: {
    at: string;
    actor: string;
    action: string;
    detail: string;
  }[];
}

export interface FeedbackRecord {
  id: string;
  bookingId: string;
  userId: string;
  customerName: string;
  organisationId: string;
  organisationName: string;
  branchId: string;
  branchName: string;
  serviceName: string;
  rating: number;
  serviceExperience: number;
  waitTimeExperience: number;
  comment: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | 'booking_confirmed'
    | 'token_generated'
    | 'position_updated'
    | 'turn_approaching'
    | 'counter_changed'
    | 'delay'
    | 'cancelled'
    | 'rescheduled'
    | 'reminder'
    | 'completed';
  title: string;
  message: string;
  tokenId?: string;
  read: boolean;
  channels: {
    inApp: 'delivered';
    browser: 'sent' | 'not_enabled';
    push: 'delivered' | 'not_configured' | 'not_enabled' | 'fallback';
    email: 'delivered' | 'not_configured' | 'not_enabled' | 'fallback';
    sms: 'delivered' | 'not_configured' | 'not_enabled' | 'fallback';
  };
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}

export interface CrowdPredictionResult {
  level: CrowdLevel;
  label: string;
  basis: 'live_and_historical' | 'live_only' | 'historical_only' | 'insufficient_data';
  estimatedWaitMinutes: number | null;
  waitingCount: number;
  activeCounters: number;
  explanation: string;
}

export interface LiveBoardData {
  organisation: { id: string; name: string; category: string };
  branch: {
    id: string;
    name: string;
    city: string;
    locality: string;
    announcement: string;
    queuePaused: boolean;
  };
  counters: {
    id: string;
    name: string;
    status: string;
    nowServingToken: string | null;
    nowServingService: string | null;
  }[];
  nextTokens: {
    tokenNumber: string;
    serviceName: string;
    counterName: string;
    isSeniorPriority: boolean;
    status: BookingStatus;
  }[];
  waitingTotal: number;
  updatedAt: string;
}

export interface IntegrationStatusItem {
  configured: boolean;
  optional?: boolean;
  status?: 'active' | 'fallback' | 'not_configured' | 'partial_config';
  label: string;
  detail: string;
}

export interface IntegrationStatusReport {
  geminiAi: IntegrationStatusItem;
  firebaseAuthAndFirestore: IntegrationStatusItem;
  webSockets: IntegrationStatusItem;
  fcmPush: IntegrationStatusItem;
  smtpEmail: IntegrationStatusItem;
  smsGateway: IntegrationStatusItem;
}
