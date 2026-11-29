import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildDefaultCountries, haversineKm } from '../src/shared/indiaRegions.ts';
import type {
  AuditLogItem,
  BranchHeatmapData,
  BranchItem,
  CounterActivitySummary,
  CounterAllocationOption,
  CounterAllocationSuggestion,
  CounterItem,
  CountryNode,
  CrowdPredictionResult,
  FamilyMember,
  FeedbackRecord,
  HeatmapHourCell,
  LiveBoardData,
  NotificationItem,
  OperatingHours,
  OrganisationApplication,
  OrganisationCategory,
  OrganisationItem,
  QueueBooking,
  ServiceItem,
  UserAccount,
  WaitTimePredictionBreakdown,
} from '../src/shared/types.ts';
import { getEnvConfig, resolveWritableDataDir } from './env.ts';
import { sendOptionalEmail, sendOptionalFcmPush, sendOptionalSms } from './notifications.ts';
import { generateShortCode, hashPassword, signQrVerification } from './security.ts';
import { broadcastToRoom } from './ws.ts';

export interface StoredUser extends UserAccount {
  passwordHash?: string;
  verificationCode?: string;
  resetCode?: string;
  resetCodeExpiresAt?: number;
}

export interface DatabaseState {
  version: number;
  seededForDev: boolean;
  users: StoredUser[];
  familyMembers: FamilyMember[];
  countries: CountryNode[];
  categories: OrganisationCategory[];
  organisations: OrganisationItem[];
  applications: OrganisationApplication[];
  branches: BranchItem[];
  services: ServiceItem[];
  counters: CounterItem[];
  bookings: QueueBooking[];
  feedback: FeedbackRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  tokenCounters: Record<string, number>;
  languageOverrides: Record<string, Record<string, string>>;
  systemSettings: {
    platformName: string;
    defaultNoShowGraceMinutes: number;
    allowPublicRegistration: boolean;
    maintenanceMode: boolean;
  };
}

const DATA_DIR = resolveWritableDataDir();
const DATA_FILE = path.join(DATA_DIR, 'queueless-store.json');

const DEFAULT_HOURS: OperatingHours[] = [
  { day: 'Mon', open: '09:00', close: '18:00', closed: false, breakStart: '13:00', breakEnd: '13:45' },
  { day: 'Tue', open: '09:00', close: '18:00', closed: false, breakStart: '13:00', breakEnd: '13:45' },
  { day: 'Wed', open: '09:00', close: '18:00', closed: false, breakStart: '13:00', breakEnd: '13:45' },
  { day: 'Thu', open: '09:00', close: '18:00', closed: false, breakStart: '13:00', breakEnd: '13:45' },
  { day: 'Fri', open: '09:00', close: '18:00', closed: false, breakStart: '13:00', breakEnd: '13:45' },
  { day: 'Sat', open: '09:30', close: '15:00', closed: false },
  { day: 'Sun', open: '00:00', close: '00:00', closed: true },
];

export const DEFAULT_CATEGORIES: OrganisationCategory[] = [
  'Hospitals',
  'Clinics',
  'Banks',
  'Government Offices',
  'Salons',
  'Restaurants',
  'Educational Institutions',
  'Service Centres',
  'Other Services',
];

function createInitialState(): DatabaseState {
  const now = new Date().toISOString();
  const countries = buildDefaultCountries();

  const state: DatabaseState = {
    version: 1,
    seededForDev: true,
    users: [
      {
        id: 'user-admin-bootstrap',
        email: getEnvConfig().adminEmail,
        fullName: 'Platform Administrator',
        phone: '',
        role: 'platform_admin',
        emailVerified: true,
        isSeniorCitizen: false,
        language: 'en',
        easyAccessMode: false,
        notificationPrefs: { inApp: true, browser: true, push: false, email: false, sms: false },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-owner-apex',
        email: 'director@apexcare-demo.local',
        fullName: 'Dr. Meera Deshmukh',
        phone: '',
        role: 'organisation_owner',
        emailVerified: true,
        isSeniorCitizen: false,
        language: 'en',
        easyAccessMode: false,
        organisationId: 'org-apex-hospital',
        notificationPrefs: { inApp: true, browser: false, push: false, email: false, sms: false },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-staff-bhopal',
        email: 'counter1@apexcare-demo.local',
        fullName: 'Rohan Tiwari',
        phone: '',
        role: 'staff_operator',
        emailVerified: true,
        isSeniorCitizen: false,
        language: 'en',
        easyAccessMode: false,
        organisationId: 'org-apex-hospital',
        assignedBranchId: 'br-apex-bhopal',
        assignedCounterIds: ['ctr-apex-opd-1', 'ctr-apex-lab-1'],
        notificationPrefs: { inApp: true, browser: false, push: false, email: false, sms: false },
        createdAt: now,
        updatedAt: now,
      },
    ],
    familyMembers: [],
    countries,
    categories: [...DEFAULT_CATEGORIES],
    organisations: [
      {
        id: 'org-apex-hospital',
        name: 'Apex Care Multi-Specialty Hospital',
        category: 'Hospitals',
        ownerId: 'user-owner-apex',
        ownerName: 'Dr. Meera Deshmukh',
        officialEmail: 'director@apexcare-demo.local',
        contactNumber: 'Configured in branch profile',
        description:
          'Multi-specialty outpatient clinics, diagnostics, and pharmacy token counters with dedicated senior citizen priority handling.',
        imageUrl: '/src/assets/images/org_hospital_facility_1795900506582.jpg',
        status: 'approved',
        queueRules: {
          seniorPriorityEnabled: true,
          seniorRatioPerNormal: 2,
          noShowGraceMinutes: 10,
          maxRecallAttempts: 2,
          tokenExpiryMinutes: 120,
          allowWalkIns: true,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'org-janata-bank',
        name: 'Janata National Bank',
        category: 'Banks',
        ownerId: 'user-admin-bootstrap',
        ownerName: 'Branch Operations',
        officialEmail: 'ops@janatabank-demo.local',
        contactNumber: 'Configured in branch profile',
        description:
          'Retail banking branch counters for account services, KYC updates, pension verification, and loan desk consultations.',
        imageUrl: '/src/assets/images/org_bank_branch_1795900507238.jpg',
        status: 'approved',
        queueRules: {
          seniorPriorityEnabled: true,
          seniorRatioPerNormal: 2,
          noShowGraceMinutes: 8,
          maxRecallAttempts: 2,
          tokenExpiryMinutes: 90,
          allowWalkIns: true,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'org-citizen-seva',
        name: 'Citizen Seva Kendra',
        category: 'Government Offices',
        ownerId: 'user-admin-bootstrap',
        ownerName: 'District e-Governance Unit',
        officialEmail: 'seva@civic-demo.local',
        contactNumber: 'Configured in branch profile',
        description:
          'Public citizen facilitation centre for document attestation, address updates, pension certificates, and civic certificates.',
        imageUrl: '/src/assets/images/org_civic_centre_1795900507812.jpg',
        status: 'approved',
        queueRules: {
          seniorPriorityEnabled: true,
          seniorRatioPerNormal: 1,
          noShowGraceMinutes: 12,
          maxRecallAttempts: 3,
          tokenExpiryMinutes: 150,
          allowWalkIns: true,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'org-swasthya-clinic',
        name: 'Swasthya Eye & Dental Clinic',
        category: 'Clinics',
        ownerId: 'user-admin-bootstrap',
        ownerName: 'Dr. Kavita Nair',
        officialEmail: 'care@swasthya-demo.local',
        contactNumber: 'Configured in branch profile',
        description:
          'Specialist ophthalmology, dental consultations, and vision screening with streamlined digital queue management.',
        imageUrl: '/src/assets/images/org_hospital_facility_1795900506582.jpg',
        status: 'approved',
        queueRules: {
          seniorPriorityEnabled: true,
          seniorRatioPerNormal: 2,
          noShowGraceMinutes: 10,
          maxRecallAttempts: 2,
          tokenExpiryMinutes: 120,
          allowWalkIns: true,
        },
        createdAt: now,
        updatedAt: now,
      },
    ],
    applications: [],
    branches: [
      {
        id: 'br-apex-bhopal',
        organisationId: 'org-apex-hospital',
        name: 'Arera Colony Main Wing',
        country: 'India',
        state: 'Madhya Pradesh',
        district: 'Bhopal',
        city: 'Bhopal',
        locality: 'Arera Colony',
        address: 'E-4 Sector, Main Road, Arera Colony, Bhopal, Madhya Pradesh',
        lat: 23.2245,
        lng: 77.4342,
        announcement: 'Please keep your digital QR token ready when 2 tokens remain ahead of you.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
      {
        id: 'br-apex-indore',
        organisationId: 'org-apex-hospital',
        name: 'Vijay Nagar Outpatient Centre',
        country: 'India',
        state: 'Madhya Pradesh',
        district: 'Indore',
        city: 'Indore',
        locality: 'Vijay Nagar',
        address: 'Scheme 54, AB Road, Vijay Nagar, Indore, Madhya Pradesh',
        lat: 22.7533,
        lng: 75.8937,
        announcement: 'Senior citizen verification is handled directly at Reception Desk 1.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
      {
        id: 'br-janata-mumbai',
        organisationId: 'org-janata-bank',
        name: 'Andheri West Retail Branch',
        country: 'India',
        state: 'Maharashtra',
        district: 'Mumbai Suburban',
        city: 'Mumbai',
        locality: 'Andheri West',
        address: 'Link Road Commercial Arcade, Andheri West, Mumbai, Maharashtra',
        lat: 19.1364,
        lng: 72.8296,
        announcement: 'Bring original photo ID for KYC updates and pension verification.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
      {
        id: 'br-janata-bhopal',
        organisationId: 'org-janata-bank',
        name: 'MP Nagar Zone 1 Branch',
        country: 'India',
        state: 'Madhya Pradesh',
        district: 'Bhopal',
        city: 'Bhopal',
        locality: 'MP Nagar',
        address: 'Plot 14, Zone 1, MP Nagar, Bhopal, Madhya Pradesh',
        lat: 23.2332,
        lng: 77.4343,
        announcement: 'Digital tokens and walk-in tokens are served in a unified queue.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
      {
        id: 'br-seva-delhi',
        organisationId: 'org-citizen-seva',
        name: 'Connaught Place Facilitation Hub',
        country: 'India',
        state: 'Delhi',
        district: 'New Delhi',
        city: 'New Delhi',
        locality: 'Connaught Place',
        address: 'Outer Circle Civic Block, Connaught Place, New Delhi',
        lat: 28.6315,
        lng: 77.2167,
        announcement: 'Check your service document checklist before arriving at the counter.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
      {
        id: 'br-swasthya-bengaluru',
        organisationId: 'org-swasthya-clinic',
        name: 'Indiranagar Specialist Centre',
        country: 'India',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city: 'Bengaluru',
        locality: 'Indiranagar',
        address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka',
        lat: 12.9784,
        lng: 77.6408,
        announcement: 'Arrive 10 minutes before your estimated turn for vision pre-screening.',
        operatingHours: DEFAULT_HOURS,
        holidays: [],
        queuePaused: false,
        active: true,
      },
    ],
    services: [
      {
        id: 'srv-apex-opd',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-bhopal',
        name: 'General Medicine OPD',
        description: 'Primary physician consultation and prescription review.',
        prefix: 'OPD',
        avgDurationMinutes: 12,
        dailyLimit: 120,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '09:00 – 18:00',
        documents: [
          { id: 'doc-opd-1', name: 'Government Photo ID', required: true, instructions: 'Carry any valid original ID for patient registration.' },
          { id: 'doc-opd-2', name: 'Previous Medical Prescriptions', required: false, instructions: 'Helpful for follow-up consultations or chronic care.' },
          { id: 'doc-opd-3', name: 'Health Insurance / Cashless Card', required: false, instructions: 'Bring card details if applicable.' },
        ],
      },
      {
        id: 'srv-apex-lab',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-bhopal',
        name: 'Pathology & Sample Collection',
        description: 'Blood work, ECG intake, and diagnostic report pickup.',
        prefix: 'LAB',
        avgDurationMinutes: 8,
        dailyLimit: 150,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '08:00 – 17:00',
        documents: [
          { id: 'doc-lab-1', name: 'Doctor Test Requisition Slip', required: true, instructions: 'Bring printed or digital lab order from physician.' },
          { id: 'doc-lab-2', name: 'Fasting Confirmation (if applicable)', required: false, instructions: 'Confirm 10-hour fasting for lipid or glucose tests.' },
        ],
      },
      {
        id: 'srv-apex-indore-opd',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-indore',
        name: 'Cardiology & General OPD',
        description: 'Outpatient heart and general health consultation.',
        prefix: 'CRD',
        avgDurationMinutes: 15,
        dailyLimit: 80,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '09:00 – 17:30',
        documents: [
          { id: 'doc-crd-1', name: 'Photo ID', required: true, instructions: 'Required for patient file verification.' },
          { id: 'doc-crd-2', name: 'Recent ECG / Lab Reports', required: false, instructions: 'Carry reports from the past 6 months if available.' },
        ],
      },
      {
        id: 'srv-bank-kyc',
        organisationId: 'org-janata-bank',
        branchId: 'br-janata-mumbai',
        name: 'KYC Update & Account Services',
        description: 'Re-KYC verification, passbook printing, and account modification.',
        prefix: 'KYC',
        avgDurationMinutes: 10,
        dailyLimit: 100,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '10:00 – 16:30',
        documents: [
          { id: 'doc-kyc-1', name: 'Original Photo & Address Proof', required: true, instructions: 'Bring original plus one self-attested photocopy.' },
          { id: 'doc-kyc-2', name: 'Passbook or Account Number', required: true, instructions: 'Needed to locate your branch account record.' },
        ],
      },
      {
        id: 'srv-bank-bhopal-pension',
        organisationId: 'org-janata-bank',
        branchId: 'br-janata-bhopal',
        name: 'Pension & Senior Desk',
        description: 'Life certificate verification, pension credit enquiries, and account updates.',
        prefix: 'PEN',
        avgDurationMinutes: 10,
        dailyLimit: 90,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '10:00 – 16:30',
        documents: [
          { id: 'doc-pen-1', name: 'Pension Payment Order (PPO) / Account Passbook', required: true, instructions: 'Required for pension verification.' },
          { id: 'doc-pen-2', name: 'Government Photo ID', required: true, instructions: 'Original photo identification for verification.' },
        ],
      },
      {
        id: 'srv-seva-cert',
        organisationId: 'org-citizen-seva',
        branchId: 'br-seva-delhi',
        name: 'Citizen Certificate & Attestation',
        description: 'Income, residence, and civic certificate application verification.',
        prefix: 'SEV',
        avgDurationMinutes: 14,
        dailyLimit: 110,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '09:30 – 17:00',
        documents: [
          { id: 'doc-sev-1', name: 'Application Reference Number', required: true, instructions: 'Printed or SMS reference from your civic portal submission.' },
          { id: 'doc-sev-2', name: 'Proof of Residence', required: true, instructions: 'Utility bill or valid address document.' },
        ],
      },
      {
        id: 'srv-swasthya-eye',
        organisationId: 'org-swasthya-clinic',
        branchId: 'br-swasthya-bengaluru',
        name: 'Comprehensive Eye Checkup',
        description: 'Optometry refraction, retinal scan, and ophthalmologist consultation.',
        prefix: 'EYE',
        avgDurationMinutes: 15,
        dailyLimit: 70,
        priorityEligible: true,
        active: true,
        operatingHoursLabel: '09:30 – 18:00',
        documents: [
          { id: 'doc-eye-1', name: 'Current Eyeglasses / Prescription', required: false, instructions: 'Bring existing spectacles for power comparison.' },
          { id: 'doc-eye-2', name: 'Photo ID', required: true, instructions: 'Required for first-time clinic visitors.' },
        ],
      },
    ],
    counters: [
      {
        id: 'ctr-apex-opd-1',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-bhopal',
        name: 'Counter 1 — OPD Desk A',
        serviceIds: ['srv-apex-opd'],
        status: 'active',
        assignedStaffId: 'user-staff-bhopal',
        assignedStaffName: 'Rohan Tiwari',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-apex-lab-1',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-bhopal',
        name: 'Counter 2 — Diagnostics Intake',
        serviceIds: ['srv-apex-lab'],
        status: 'active',
        assignedStaffId: 'user-staff-bhopal',
        assignedStaffName: 'Rohan Tiwari',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-apex-indore-1',
        organisationId: 'org-apex-hospital',
        branchId: 'br-apex-indore',
        name: 'Counter 1 — Cardiology Desk',
        serviceIds: ['srv-apex-indore-opd'],
        status: 'active',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-bank-mumbai-1',
        organisationId: 'org-janata-bank',
        branchId: 'br-janata-mumbai',
        name: 'Desk 1 — KYC & Accounts',
        serviceIds: ['srv-bank-kyc'],
        status: 'active',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-bank-bhopal-1',
        organisationId: 'org-janata-bank',
        branchId: 'br-janata-bhopal',
        name: 'Desk 1 — Senior & Pension Services',
        serviceIds: ['srv-bank-bhopal-pension'],
        status: 'active',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-seva-delhi-1',
        organisationId: 'org-citizen-seva',
        branchId: 'br-seva-delhi',
        name: 'Window 1 — Certificate Verification',
        serviceIds: ['srv-seva-cert'],
        status: 'active',
        currentTokenId: null,
        currentTokenNumber: null,
      },
      {
        id: 'ctr-swasthya-blr-1',
        organisationId: 'org-swasthya-clinic',
        branchId: 'br-swasthya-bengaluru',
        name: 'Suite 1 — Optometry & Consultation',
        serviceIds: ['srv-swasthya-eye'],
        status: 'active',
        currentTokenId: null,
        currentTokenNumber: null,
      },
    ],
    bookings: [],
    feedback: [],
    notifications: [],
    auditLogs: [
      {
        id: 'audit-init',
        timestamp: now,
        actorId: 'system',
        actorName: 'System Bootstrap',
        actorRole: 'system',
        action: 'platform.initialized',
        targetType: 'platform',
        targetId: 'queueless',
        summary: 'Initialized SmartQueue database with India 28 States + 8 Union Territories dataset and development sample organisations.',
      },
    ],
    tokenCounters: {},
    languageOverrides: {},
    systemSettings: {
      platformName: 'SmartQueue',
      defaultNoShowGraceMinutes: 10,
      allowPublicRegistration: true,
      maintenanceMode: false,
    },
  };

  return state;
}

class QueueLessStore {
  private state: DatabaseState;
  private lockPromise: Promise<void> = Promise.resolve();

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.countries) && parsed.countries.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read existing data file, creating clean state:', err);
    }
    const initial = createInitialState();
    this.persist(initial);
    return initial;
  }

  private persist(state: DatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${DATA_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmp, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  public getState(): DatabaseState {
    return this.state;
  }

  public save(): void {
    this.persist();
  }

  public async withAtomicLock<T>(fn: () => T | Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = this.lockPromise;
    this.lockPromise = new Promise<void>((res) => {
      release = res;
    });
    await prev;
    try {
      const result = await fn();
      this.persist();
      return result;
    } finally {
      release();
    }
  }

  public addAuditLog(entry: Omit<AuditLogItem, 'id' | 'timestamp'>): void {
    this.state.auditLogs.unshift({
      ...entry,
      id: `aud-${crypto.randomBytes(5).toString('hex')}`,
      timestamp: new Date().toISOString(),
    });
    if (this.state.auditLogs.length > 500) {
      this.state.auditLogs.length = 500;
    }
  }

  public createNotification(
    userId: string,
    type: NotificationItem['type'],
    title: string,
    message: string,
    tokenId?: string
  ): NotificationItem | null {
    if (!userId || userId === 'walkin') return null;
    const user = this.state.users.find((u) => u.id === userId);
    const cfg = getEnvConfig();

    const shouldSendEmail = cfg.smtp.configured && Boolean(user?.notificationPrefs.email) && Boolean(user?.email);
    const shouldSendSms = cfg.sms.configured && Boolean(user?.notificationPrefs.sms) && Boolean(user?.phone);
    const shouldSendPush = cfg.fcm.configured && Boolean(user?.notificationPrefs.push);

    const notif: NotificationItem = {
      id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
      userId,
      type,
      title,
      message,
      tokenId,
      read: false,
      channels: {
        inApp: 'delivered',
        browser: user?.notificationPrefs.browser ? 'sent' : 'not_enabled',
        push: !cfg.fcm.configured ? 'not_configured' : user?.notificationPrefs.push ? 'fallback' : 'not_enabled',
        email: !cfg.smtp.configured ? 'not_configured' : user?.notificationPrefs.email ? 'fallback' : 'not_enabled',
        sms: !cfg.sms.configured ? 'not_configured' : user?.notificationPrefs.sms ? 'fallback' : 'not_enabled',
      },
      createdAt: new Date().toISOString(),
    };
    this.state.notifications.unshift(notif);
    // Real-time in-app & browser notification push over WebSocket
    broadcastToRoom(`user:${userId}`, 'notification:new', notif);

    // Fire-and-forget optional external channel dispatches; failures never crash or block queue operations
    if (shouldSendEmail && user?.email) {
      void sendOptionalEmail({
        to: user.email,
        subject: `SmartQueue: ${title}`,
        text: message,
      })
        .then((res) => {
          notif.channels.email = res.channelStatus;
          this.persist();
        })
        .catch(() => {
          notif.channels.email = 'fallback';
        });
    }

    if (shouldSendSms && user?.phone) {
      void sendOptionalSms({
        to: user.phone,
        message: `${title} - ${message}`,
      })
        .then((res) => {
          notif.channels.sms = res.channelStatus;
          this.persist();
        })
        .catch(() => {
          notif.channels.sms = 'fallback';
        });
    }

    if (shouldSendPush) {
      void sendOptionalFcmPush({
        title,
        body: message,
      })
        .then((res) => {
          notif.channels.push = res.channelStatus;
          this.persist();
        })
        .catch(() => {
          notif.channels.push = 'fallback';
        });
    }

    return notif;
  }

  /**
   * Computes fair unified queue ordering combining online appointments and walk-in/kiosk customers:
   * 1. Checked-in online appointments & scheduled online tokens are interleaved fairly with walk-ins
   *    using the organisation's configurable walkInInterleaveRatio (default 2 online per 1 walk-in).
   * 2. Eligible Senior Citizen Priority tokens are interleaved using seniorRatioPerNormal without
   *    starving regular customers.
   */
  public getOrderedWaitingQueue(branchId: string, serviceId?: string): QueueBooking[] {
    const branch = this.state.branches.find((b) => b.id === branchId);
    const org = branch ? this.state.organisations.find((o) => o.id === branch.organisationId) : undefined;
    const seniorRatio = Math.max(1, org?.queueRules.seniorRatioPerNormal ?? 2);
    const seniorEnabled = org?.queueRules.seniorPriorityEnabled ?? true;
    const walkInRatio = Math.max(1, org?.queueRules.walkInInterleaveRatio ?? 2);

    const waiting = this.state.bookings
      .filter(
        (b) =>
          b.branchId === branchId &&
          (!serviceId || b.serviceId === serviceId) &&
          (b.status === 'waiting' || b.status === 'checked_in')
      );

    const sortByArrival = (a: QueueBooking, b: QueueBooking) => {
      // Checked-in customers who are already physically present get slight tie-break preference within same stream
      const checkedDiff = (b.status === 'checked_in' ? 1 : 0) - (a.status === 'checked_in' ? 1 : 0);
      if (checkedDiff !== 0) return checkedDiff;
      return a.createdAt.localeCompare(b.createdAt) || a.tokenSeq - b.tokenSeq;
    };

    const interleaveOnlineAndWalkIn = (list: QueueBooking[]): QueueBooking[] => {
      const online = list
        .filter((b) => b.source !== 'walk_in' && b.source !== 'kiosk')
        .sort(sortByArrival);
      const walkIns = list
        .filter((b) => b.source === 'walk_in' || b.source === 'kiosk')
        .sort(sortByArrival);
      if (online.length === 0) return walkIns;
      if (walkIns.length === 0) return online;

      const merged: QueueBooking[] = [];
      let oIdx = 0;
      let wIdx = 0;
      while (oIdx < online.length || wIdx < walkIns.length) {
        for (let k = 0; k < walkInRatio && oIdx < online.length; k++) {
          merged.push(online[oIdx++]);
        }
        if (wIdx < walkIns.length) {
          merged.push(walkIns[wIdx++]);
        }
      }
      return merged;
    };

    if (!seniorEnabled) return interleaveOnlineAndWalkIn(waiting);

    const seniors = interleaveOnlineAndWalkIn(waiting.filter((b) => b.isSeniorPriority));
    const regulars = interleaveOnlineAndWalkIn(waiting.filter((b) => !b.isSeniorPriority));
    const ordered: QueueBooking[] = [];

    let sIdx = 0;
    let rIdx = 0;
    while (sIdx < seniors.length || rIdx < regulars.length) {
      if (sIdx < seniors.length) {
        ordered.push(seniors[sIdx++]);
      }
      for (let k = 0; k < seniorRatio && rIdx < regulars.length; k++) {
        ordered.push(regulars[rIdx++]);
      }
    }
    return ordered;
  }

  /**
   * Intelligent counter allocation engine: scores eligible counters for a service based on
   * active availability, service capability match, current waiting/serving workload, and
   * historical average service speed.
   */
  public suggestOptimalCounter(branchId: string, serviceId: string): CounterAllocationSuggestion {
    const service = this.state.services.find((s) => s.id === serviceId && s.branchId === branchId);
    const baselineMinutes = service?.avgDurationMinutes ?? 10;

    const branchCounters = this.state.counters.filter((c) => c.branchId === branchId && c.status !== 'closed');
    const eligible = branchCounters.filter((c) => c.serviceIds.length === 0 || c.serviceIds.includes(serviceId));
    const candidates = eligible.length > 0 ? eligible : branchCounters;

    const options: CounterAllocationOption[] = candidates.map((ctr) => {
      const capabilityMatch = ctr.serviceIds.includes(serviceId) || ctr.serviceIds.length === 0;
      const waitingAssigned = this.state.bookings.filter(
        (b) =>
          b.branchId === branchId &&
          b.counterId === ctr.id &&
          (b.status === 'waiting' || b.status === 'checked_in')
      ).length;
      const servingBooking = ctr.currentTokenId
        ? this.state.bookings.find((b) => b.id === ctr.currentTokenId && b.status === 'serving')
        : undefined;
      const isServing = Boolean(servingBooking);

      const completedAtCounter = this.state.bookings.filter(
        (b) => b.counterId === ctr.id && b.status === 'completed' && typeof b.actualServiceMinutes === 'number'
      );
      const avgCounterMinutes =
        completedAtCounter.length >= 2
          ? Math.round(
              completedAtCounter.reduce((acc, b) => acc + (b.actualServiceMinutes ?? baselineMinutes), 0) /
                completedAtCounter.length
            )
          : baselineMinutes;

      let remainingCurrent = 0;
      if (servingBooking?.servingStartedAt) {
        const elapsed = Math.max(0, (Date.now() - new Date(servingBooking.servingStartedAt).getTime()) / 60000);
        remainingCurrent = Math.max(1, Math.round(avgCounterMinutes - elapsed));
      } else if (isServing) {
        remainingCurrent = Math.max(1, Math.round(avgCounterMinutes * 0.5));
      }

      const estimatedClearMinutes = remainingCurrent + waitingAssigned * avgCounterMinutes;
      const reasons: string[] = [];
      let score = 100;

      if (ctr.status === 'active') {
        score += 30;
        reasons.push('Active');
      } else {
        score -= 45;
        reasons.push('Paused');
      }

      if (capabilityMatch) {
        score += 20;
        reasons.push('Service capable');
      } else {
        score -= 30;
        reasons.push('General overflow');
      }

      if (!isServing) {
        score += 15;
        reasons.push('Idle now');
      } else {
        reasons.push(`Serving (~${remainingCurrent}m left)`);
      }

      score -= waitingAssigned * 12;
      score -= Math.round(estimatedClearMinutes * 0.8);
      if (avgCounterMinutes < baselineMinutes) {
        score += Math.min(10, baselineMinutes - avgCounterMinutes);
        reasons.push(`Fast avg ${avgCounterMinutes}m`);
      } else {
        reasons.push(`Avg ${avgCounterMinutes}m/visit`);
      }
      reasons.push(`${waitingAssigned} queued`);

      return {
        counterId: ctr.id,
        counterName: ctr.name,
        status: ctr.status,
        capabilityMatch,
        waitingAssigned,
        isServing,
        avgCounterMinutes,
        estimatedClearMinutes,
        score: Math.max(0, Math.round(score)),
        reason: reasons.join(' · '),
      };
    });

    options.sort((a, b) => b.score - a.score || a.estimatedClearMinutes - b.estimatedClearMinutes);
    const best = options[0];

    return {
      branchId,
      serviceId,
      serviceName: service?.name ?? 'Service',
      recommendedCounterId: best?.counterId ?? null,
      recommendedCounterName: best?.counterName ?? 'Auto-assigned Counter',
      reason: best
        ? `Best match (${best.reason}) — est. ${best.estimatedClearMinutes} min queue clearance.`
        : 'No open counters are currently available for this service.',
      alternatives: options,
    };
  }

  /**
   * Computes exponentially weighted historical service completion average blended smoothly with
   * configured baseline when sample size is small (Bayesian smoothing).
   */
  private computeWeightedServiceDuration(serviceId: string, fallbackMinutes: number): {
    effectiveMinutes: number;
    historicalAvgMinutes: number | null;
    sampleCount: number;
  } {
    const completed = this.state.bookings
      .filter((b) => b.serviceId === serviceId && b.status === 'completed' && typeof b.actualServiceMinutes === 'number')
      .sort((a, b) => (a.completedAt ?? a.updatedAt).localeCompare(b.completedAt ?? b.updatedAt))
      .slice(-25);

    if (completed.length === 0) {
      return { effectiveMinutes: fallbackMinutes, historicalAvgMinutes: null, sampleCount: 0 };
    }

    // Exponential recency weighting so recent queue speed shifts reflect promptly
    let weightedSum = 0;
    let weightTotal = 0;
    completed.forEach((b, idx) => {
      const weight = Math.pow(1.15, idx);
      weightedSum += (b.actualServiceMinutes ?? fallbackMinutes) * weight;
      weightTotal += weight;
    });
    const histAvg = weightedSum / weightTotal;
    // Blend with prior baseline (weight = 3) so 1-2 noisy samples don't swing wildly
    const priorWeight = 3;
    const blended = (histAvg * completed.length + fallbackMinutes * priorWeight) / (completed.length + priorWeight);

    return {
      effectiveMinutes: Math.max(1, Math.round(blended * 10) / 10),
      historicalAvgMinutes: Math.round(histAvg * 10) / 10,
      sampleCount: completed.length,
    };
  }

  public recalculateBranchQueue(branchId: string): void {
    const branchCounters = this.state.counters.filter((c) => c.branchId === branchId && c.status !== 'closed');
    const activeCounters = branchCounters.filter((c) => c.status === 'active');
    const services = this.state.services.filter((s) => s.branchId === branchId);

    for (const srv of services) {
      const ordered = this.getOrderedWaitingQueue(branchId, srv.id);
      const srvAllCounters = branchCounters.filter((c) => c.serviceIds.length === 0 || c.serviceIds.includes(srv.id));
      const srvActiveCounters = activeCounters.filter((c) => c.serviceIds.length === 0 || c.serviceIds.includes(srv.id));

      const totalCounters = Math.max(1, srvAllCounters.length);
      const activeCount = srvActiveCounters.length;
      const counterAvailabilityRatio = Math.round((activeCount / totalCounters) * 100) / 100;

      const { effectiveMinutes, historicalAvgMinutes, sampleCount } = this.computeWeightedServiceDuration(
        srv.id,
        srv.avgDurationMinutes
      );

      // Estimate average remaining time across currently busy active counters serving this service
      const servingDurations: number[] = [];
      let idleActiveCounters = 0;
      for (const ctr of srvActiveCounters) {
        if (!ctr.currentTokenId) {
          idleActiveCounters += 1;
        } else {
          const serving = this.state.bookings.find((b) => b.id === ctr.currentTokenId && b.status === 'serving');
          if (serving?.servingStartedAt) {
            const elapsed = Math.max(0, (Date.now() - new Date(serving.servingStartedAt).getTime()) / 60000);
            servingDurations.push(Math.max(1, effectiveMinutes - elapsed));
          } else {
            servingDurations.push(effectiveMinutes * 0.5);
          }
        }
      }

      const avgRemainingServing =
        idleActiveCounters > 0
          ? 0
          : servingDurations.length > 0
            ? Math.min(...servingDurations)
            : 0;

      // Penalty multiplier if all service counters are currently paused
      const effectiveDivisor = activeCount > 0 ? activeCount : 0.6;
      const confidence: WaitTimePredictionBreakdown['confidence'] =
        activeCount === 0 ? 'low' : sampleCount >= 5 ? 'high' : 'medium';

      ordered.forEach((booking, index) => {
        const customersAhead = index;
        booking.queuePosition = index + 1;
        booking.customersAhead = customersAhead;

        const baseWait =
          customersAhead === 0
            ? Math.max(1, Math.round(avgRemainingServing || (activeCount > 0 ? Math.min(3, effectiveMinutes * 0.35) : effectiveMinutes)))
            : Math.max(
                1,
                Math.round(avgRemainingServing + (customersAhead * effectiveMinutes) / effectiveDivisor)
              );

        booking.estimatedWaitMinutes = baseWait;
        booking.waitPrediction = {
          estimatedMinutes: baseWait,
          customersAhead,
          activeCounters: activeCount,
          totalCounters,
          counterAvailabilityRatio,
          avgServiceMinutes: Math.round(effectiveMinutes * 10) / 10,
          historicalAvgMinutes,
          historicalSamples: sampleCount,
          confidence,
          factorsSummary:
            activeCount === 0
              ? `Counters temporarily paused (${totalCounters} configured); estimate includes resume buffer (~${Math.round(effectiveMinutes)} min/visit).`
              : `${customersAhead} ahead · ${activeCount}/${totalCounters} counter(s) active · ~${Math.round(effectiveMinutes)} min avg (${sampleCount > 0 ? `${sampleCount} completed visits` : 'service baseline'}).`,
          updatedAt: new Date().toISOString(),
        };

        if (!booking.notifiedMilestones) booking.notifiedMilestones = [];

        if (booking.userId !== 'walkin') {
          // Exact "Only 3 customers remaining ahead" automatic notification
          if (customersAhead === 3 && !booking.notifiedMilestones.includes('three_ahead')) {
            booking.notifiedMilestones.push('three_ahead');
            this.createNotification(
              booking.userId,
              'three_ahead',
              'Only 3 customers ahead of you',
              `Token ${booking.tokenNumber} at ${booking.branchName} has only 3 customers ahead (est. ${booking.estimatedWaitMinutes} min). Please head toward the service area.`,
              booking.id
            );
          }

          // "Your turn is approaching" notification when #1 or #2
          if (booking.queuePosition <= 2 && !booking.notifiedMilestones.includes('turn_approaching')) {
            booking.notifiedMilestones.push('turn_approaching');
            this.createNotification(
              booking.userId,
              'turn_approaching',
              'Your turn is approaching',
              `Token ${booking.tokenNumber} at ${booking.branchName} is now #${booking.queuePosition} in line (est. ${booking.estimatedWaitMinutes} min).`,
              booking.id
            );
          }
        }
      });
    }
  }

  public computeBranchCrowdPrediction(branchId: string): CrowdPredictionResult {
    const branch = this.state.branches.find((b) => b.id === branchId);
    const branchCounters = this.state.counters.filter((c) => c.branchId === branchId && c.status !== 'closed');
    const activeCounters = branchCounters.filter((c) => c.status === 'active').length;
    const totalCounters = branchCounters.length;
    const waiting = this.state.bookings.filter(
      (b) => b.branchId === branchId && (b.status === 'waiting' || b.status === 'checked_in')
    );
    const completed = this.state.bookings.filter((b) => b.branchId === branchId && b.status === 'completed');
    const services = this.state.services.filter((s) => s.branchId === branchId && s.active);

    const avgServiceMins =
      completed.length >= 2
        ? Math.round(
            completed.reduce((acc, b) => acc + (b.actualServiceMinutes ?? 10), 0) / completed.length
          )
        : services.length > 0
          ? Math.round(services.reduce((acc, s) => acc + s.avgDurationMinutes, 0) / services.length)
          : 10;

    if (!branch || (waiting.length === 0 && completed.length < 2)) {
      return {
        level: 'insufficient_data',
        label: waiting.length === 0 ? 'No Active Wait' : 'Low Crowd',
        basis: 'insufficient_data',
        estimatedWaitMinutes: waiting.length > 0 ? waiting[0].estimatedWaitMinutes : 0,
        waitingCount: waiting.length,
        activeCounters,
        totalCounters,
        avgServiceMinutes: avgServiceMins,
        historicalSamples: completed.length,
        confidence: 'low',
        explanation:
          waiting.length === 0
            ? `0 tokens currently waiting across ${activeCounters}/${totalCounters} active counter(s). Ready for immediate check-in.`
            : 'Building historical model from initial queue visits.',
      };
    }

    const effectiveCounters = Math.max(1, activeCounters);
    const estWait =
      waiting.length === 0
        ? 0
        : Math.round((waiting.length * avgServiceMins) / effectiveCounters);
    const loadPerCounter = waiting.length / effectiveCounters;

    let level: CrowdPredictionResult['level'] = 'low';
    let label = 'Low Crowd';
    if (loadPerCounter >= 6 || estWait >= 40) {
      level = 'high';
      label = 'High Crowd';
    } else if (loadPerCounter >= 3 || estWait >= 18) {
      level = 'moderate';
      label = 'Moderate Crowd';
    }

    const basis: CrowdPredictionResult['basis'] =
      completed.length >= 2 && waiting.length > 0
        ? 'live_and_historical'
        : waiting.length > 0
          ? 'live_only'
          : 'historical_only';

    const confidence: CrowdPredictionResult['confidence'] =
      completed.length >= 5 && activeCounters > 0 ? 'high' : activeCounters > 0 ? 'medium' : 'low';

    return {
      level,
      label,
      basis,
      estimatedWaitMinutes: estWait,
      waitingCount: waiting.length,
      activeCounters,
      totalCounters,
      avgServiceMinutes: avgServiceMins,
      historicalSamples: completed.length,
      confidence,
      explanation: `Calculated from ${waiting.length} waiting token(s) across ${activeCounters}/${totalCounters} active counter(s) using ${
        basis === 'live_and_historical' ? 'live queue + historical service durations' : 'live queue throughput'
      } (~${avgServiceMins} min/visit).`,
    };
  }

  /**
   * Computes real branch queue activity heatmap across operating hours (08:00–19:00),
   * live counter activity, average wait time, predicted peak hours, and quieter slot suggestions.
   */
  public computeBranchHeatmap(branchId: string): BranchHeatmapData | null {
    const branch = this.state.branches.find((b) => b.id === branchId);
    if (!branch) return null;

    const todayStr = new Date().toISOString().slice(0, 10);
    const branchBookings = this.state.bookings.filter((b) => b.branchId === branchId && b.status !== 'cancelled');
    const branchCounters = this.state.counters.filter((c) => c.branchId === branchId);
    const activeCounters = branchCounters.filter((c) => c.status === 'active').length;
    const totalCounters = branchCounters.length;
    const effectiveCapacity = Math.max(1, activeCounters || totalCounters);

    const waitingNow = branchBookings.filter((b) => b.status === 'waiting' || b.status === 'checked_in');
    const servingNow = branchBookings.filter((b) => b.status === 'serving');

    const extractBookingHour = (b: QueueBooking): number => {
      const slotMatch = b.timeSlot.match(/^(\d{1,2}):\d{2}/);
      if (slotMatch) {
        const parsed = parseInt(slotMatch[1], 10);
        if (parsed >= 8 && parsed <= 19) return parsed;
      }
      const hr = new Date(b.createdAt).getHours();
      return Math.min(19, Math.max(8, hr));
    };

    const hourMap = new Map<number, QueueBooking[]>();
    for (let h = 8; h <= 19; h++) hourMap.set(h, []);
    for (const b of branchBookings) {
      const h = extractBookingHour(b);
      hourMap.get(h)?.push(b);
    }

    const maxCount = Math.max(1, ...Array.from(hourMap.values()).map((list) => list.length));

    const hourlyCells: HeatmapHourCell[] = [];
    for (let h = 8; h <= 19; h++) {
      const list = hourMap.get(h) ?? [];
      const count = list.length;
      const waitSamples = list
        .map((b) => b.actualWaitMinutes ?? b.estimatedWaitMinutes)
        .filter((v): v is number => typeof v === 'number' && v >= 0);
      const avgWaitMinutes = waitSamples.length
        ? Math.round(waitSamples.reduce((acc, v) => acc + v, 0) / waitSamples.length)
        : 0;

      const loadRatio = count / effectiveCapacity;
      let trafficLevel: HeatmapHourCell['trafficLevel'] = 'low';
      if (count >= 4 && (loadRatio >= 3.5 || count >= maxCount * 0.72 || avgWaitMinutes >= 30)) {
        trafficLevel = 'high';
      } else if (count >= 2 && (loadRatio >= 1.5 || count >= maxCount * 0.35 || avgWaitMinutes >= 15)) {
        trafficLevel = 'medium';
      }

      hourlyCells.push({
        hour: h,
        label: `${String(h).padStart(2, '0')}:00`,
        tokenCount: count,
        avgWaitMinutes,
        trafficLevel,
      });
    }

    const activeHours = hourlyCells.filter((c) => c.tokenCount > 0);
    const predictedPeakHours = [...activeHours]
      .sort((a, b) => b.tokenCount - a.tokenCount || b.avgWaitMinutes - a.avgWaitMinutes)
      .slice(0, 3)
      .map((c) => `${c.label} – ${String(c.hour + 1).padStart(2, '0')}:00`);

    const recommendedQuietHours = [...hourlyCells]
      .filter((c) => c.hour >= 9 && c.hour <= 17 && c.trafficLevel === 'low')
      .sort((a, b) => a.tokenCount - b.tokenCount || a.avgWaitMinutes - b.avgWaitMinutes)
      .slice(0, 3)
      .map((c) => `${c.label} – ${String(c.hour + 1).padStart(2, '0')}:00`);

    const crowd = this.computeBranchCrowdPrediction(branchId);

    const counterActivity: CounterActivitySummary[] = branchCounters.map((ctr) => {
      const ctrBookings = branchBookings.filter((b) => b.counterId === ctr.id);
      const servedToday = ctrBookings.filter(
        (b) => b.status === 'completed' && (b.completedAt ?? b.updatedAt).slice(0, 10) === todayStr
      ).length;
      const servedTotal = ctrBookings.filter((b) => b.status === 'completed');
      const waitingAssigned = ctrBookings.filter((b) => b.status === 'waiting' || b.status === 'checked_in').length;
      const avgServiceMinutes = servedTotal.length
        ? Math.round(
            servedTotal.reduce((acc, b) => acc + (b.actualServiceMinutes ?? 10), 0) / servedTotal.length
          )
        : null;
      const utilizationPercent =
        ctr.status === 'closed'
          ? 0
          : Math.min(100, (ctr.currentTokenId ? 45 : 0) + waitingAssigned * 14 + Math.min(25, servedToday * 5));

      return {
        counterId: ctr.id,
        counterName: ctr.name,
        status: ctr.status,
        nowServingToken: ctr.currentTokenNumber,
        waitingAssigned,
        servedToday,
        avgServiceMinutes,
        utilizationPercent,
      };
    });

    return {
      branchId: branch.id,
      branchName: branch.name,
      city: branch.city,
      currentLoad: waitingNow.length,
      currentlyServingCount: servingNow.length,
      activeCounters,
      totalCounters,
      avgWaitMinutes: crowd.estimatedWaitMinutes ?? 0,
      crowdLevel: crowd.level,
      predictedPeakHours,
      recommendedQuietHours,
      hourlyCells,
      counterActivity,
      totalSamples: branchBookings.length,
      updatedAt: new Date().toISOString(),
    };
  }

  public isBranchOpenNow(branch: BranchItem): { open: boolean; label: string } {
    if (!branch.active) return { open: false, label: 'Inactive' };
    if (branch.queuePaused) return { open: false, label: 'Queue Paused' };
    const todayStr = new Date().toISOString().slice(0, 10);
    const holiday = branch.holidays.find((h) => h.date === todayStr);
    if (holiday) return { open: false, label: `Closed (${holiday.reason})` };

    const dayNames: OperatingHours['day'][] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const todayHours = branch.operatingHours.find((h) => h.day === dayNames[now.getDay()]);
    if (!todayHours || todayHours.closed) {
      return { open: false, label: 'Closed today' };
    }
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (hhmm >= todayHours.open && hhmm <= todayHours.close) {
      return { open: true, label: `Open (${todayHours.open} – ${todayHours.close})` };
    }
    return { open: false, label: `Hours: ${todayHours.open} – ${todayHours.close}` };
  }

  public getLiveBoardData(branchId: string): LiveBoardData | null {
    const branch = this.state.branches.find((b) => b.id === branchId);
    if (!branch) return null;
    const org = this.state.organisations.find((o) => o.id === branch.organisationId);
    if (!org) return null;

    const counters = this.state.counters
      .filter((c) => c.branchId === branchId)
      .map((c) => {
        const serving = c.currentTokenId
          ? this.state.bookings.find((b) => b.id === c.currentTokenId && b.status === 'serving')
          : undefined;
        return {
          id: c.id,
          name: c.name,
          status: c.status,
          nowServingToken: serving ? serving.tokenNumber : null,
          nowServingService: serving ? serving.serviceName : null,
        };
      });

    const orderedWaiting = this.getOrderedWaitingQueue(branchId);
    const crowd = this.computeBranchCrowdPrediction(branchId);

    // Strictly anonymized recently completed tokens (zero customer PII)
    const recentlyCompleted = this.state.bookings
      .filter((b) => b.branchId === branchId && b.status === 'completed')
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
      .slice(0, 6)
      .map((b) => ({
        tokenNumber: b.tokenNumber,
        serviceName: b.serviceName,
        counterName: b.counterName,
        completedAt: b.completedAt ?? b.updatedAt,
      }));

    return {
      organisation: { id: org.id, name: org.name, category: org.category },
      branch: {
        id: branch.id,
        name: branch.name,
        city: branch.city,
        locality: branch.locality,
        announcement: branch.announcement,
        queuePaused: branch.queuePaused,
      },
      counters,
      nextTokens: orderedWaiting.slice(0, 10).map((b) => ({
        tokenNumber: b.tokenNumber,
        serviceName: b.serviceName,
        counterName: b.counterName,
        isSeniorPriority: b.isSeniorPriority,
        status: b.status,
        estimatedWaitMinutes: b.estimatedWaitMinutes,
      })),
      recentlyCompleted,
      waitingTotal: orderedWaiting.length,
      estimatedWaitMinutes: crowd.estimatedWaitMinutes,
      crowdLevel: crowd.level,
      updatedAt: new Date().toISOString(),
    };
  }

  public async createAtomicBooking(params: {
    userId: string;
    customerName: string;
    beneficiaryName: string;
    beneficiaryRelation: string;
    organisationId: string;
    branchId: string;
    serviceId: string;
    counterId?: string;
    bookingDate: string;
    timeSlot: string;
    source: QueueBooking['source'];
    isSeniorPriority: boolean;
    preparedDocuments?: string[];
  }): Promise<QueueBooking> {
    return this.withAtomicLock(() => {
      const org = this.state.organisations.find((o) => o.id === params.organisationId && o.status === 'approved');
      if (!org) throw new Error('Selected organisation is not approved or does not exist.');

      const branch = this.state.branches.find(
        (b) => b.id === params.branchId && b.organisationId === org.id && b.active
      );
      if (!branch) throw new Error('Selected branch is unavailable.');
      if (branch.queuePaused && params.source !== 'walk_in') {
        throw new Error('This branch queue is currently paused.');
      }

      const service = this.state.services.find(
        (s) => s.id === params.serviceId && s.branchId === branch.id && s.active
      );
      if (!service) throw new Error('Selected service is unavailable.');

      if (branch.holidays.some((h) => h.date === params.bookingDate)) {
        throw new Error('Selected date is a configured branch holiday.');
      }

      if (params.userId !== 'walkin') {
        const beneficiaryKey = (params.beneficiaryName || params.customerName).trim().toLowerCase();
        const duplicateActive = this.state.bookings.find(
          (b) =>
            b.userId === params.userId &&
            b.serviceId === service.id &&
            b.bookingDate === params.bookingDate &&
            b.beneficiaryName.trim().toLowerCase() === beneficiaryKey &&
            ['waiting', 'checked_in', 'serving'].includes(b.status)
        );
        if (duplicateActive) {
          throw new Error(
            `An active token (${duplicateActive.tokenNumber}) already exists for ${duplicateActive.beneficiaryName} on ${params.bookingDate}.`
          );
        }
      }

      const dayCount = this.state.bookings.filter(
        (b) =>
          b.serviceId === service.id &&
          b.bookingDate === params.bookingDate &&
          b.status !== 'cancelled'
      ).length;
      if (dayCount >= service.dailyLimit) {
        throw new Error('Daily booking limit reached for this service.');
      }

      let counter: CounterItem | undefined;
      if (params.counterId) {
        counter = this.state.counters.find(
          (c) => c.id === params.counterId && c.branchId === branch.id && c.status !== 'closed'
        );
      }
      if (!counter) {
        const suggestion = this.suggestOptimalCounter(branch.id, service.id);
        if (suggestion.recommendedCounterId) {
          counter = this.state.counters.find((c) => c.id === suggestion.recommendedCounterId);
        }
      }

      const priorityAllowed = Boolean(params.isSeniorPriority && org.queueRules.seniorPriorityEnabled && service.priorityEligible);

      // Atomic counter increment keyed by branch + service + date
      const seqKey = `${branch.id}:${service.id}:${params.bookingDate}`;
      const nextSeq = (this.state.tokenCounters[seqKey] ?? 0) + 1;
      this.state.tokenCounters[seqKey] = nextSeq;

      const tokenNumber = `${service.prefix}-${String(nextSeq).padStart(3, '0')}`;
      const bookingId = `bk-${crypto.randomBytes(6).toString('hex')}`;
      const bookingCode = generateShortCode('QL');
      const qrVerificationId = crypto.randomBytes(12).toString('hex');
      const qrSignature = signQrVerification(bookingId, qrVerificationId, branch.id);
      const now = new Date().toISOString();

      const booking: QueueBooking = {
        id: bookingId,
        bookingCode,
        tokenNumber,
        tokenSeq: nextSeq,
        qrVerificationId,
        qrSignature,
        userId: params.userId,
        customerName: params.customerName,
        beneficiaryName: params.beneficiaryName || params.customerName,
        beneficiaryRelation: params.beneficiaryRelation || 'Self',
        organisationId: org.id,
        organisationName: org.name,
        branchId: branch.id,
        branchName: branch.name,
        serviceId: service.id,
        serviceName: service.name,
        counterId: counter?.id,
        counterName: counter?.name ?? 'Auto-assigned Counter',
        bookingDate: params.bookingDate,
        timeSlot: params.timeSlot,
        source: params.source,
        isSeniorPriority: priorityAllowed,
        seniorVerifiedByStaff: false,
        status: 'waiting',
        recallCount: 0,
        preparedDocuments: params.preparedDocuments ?? [],
        estimatedWaitMinutes: service.avgDurationMinutes,
        queuePosition: 1,
        customersAhead: 0,
        notifiedMilestones: ['token_generated'],
        createdAt: now,
        updatedAt: now,
        auditTrail: [
          {
            at: now,
            actor: params.customerName,
            action: 'booking.created',
            detail: `Token ${tokenNumber} generated via ${params.source}${counter ? ` · Smart-allocated to ${counter.name}` : ''}${priorityAllowed ? ' (Senior Citizen Priority requested)' : ''}.`,
          },
        ],
      };

      this.state.bookings.push(booking);
      this.recalculateBranchQueue(branch.id);
      this.createNotification(
        params.userId,
        'token_generated',
        `Token ${tokenNumber} Confirmed`,
        `Your digital queue token for ${service.name} at ${org.name} (${branch.name}) is ready. Assigned: ${booking.counterName} · Position #${booking.queuePosition} (est. ${booking.estimatedWaitMinutes} min).`,
        booking.id
      );
      this.addAuditLog({
        actorId: params.userId,
        actorName: params.customerName,
        actorRole: params.source === 'walk_in' ? 'staff_operator' : 'customer',
        action: 'token.generated',
        targetType: 'booking',
        targetId: booking.id,
        summary: `Allocated atomic token ${tokenNumber} at ${org.name} — ${branch.name}`,
      });

      return booking;
    });
  }

  public getSmartBranchRecommendations(params: {
    organisationId?: string;
    state?: string;
    district?: string;
    city?: string;
    locality?: string;
    lat?: number;
    lng?: number;
  }) {
    const approvedOrgIds = new Set(
      this.state.organisations.filter((o) => o.status === 'approved').map((o) => o.id)
    );

    const matchingBranches = this.state.branches.filter((b) => {
      if (!b.active || !approvedOrgIds.has(b.organisationId)) return false;
      if (params.organisationId && b.organisationId !== params.organisationId) return false;
      if (params.state && b.state.toLowerCase() !== params.state.toLowerCase()) return false;
      if (params.district && b.district.toLowerCase() !== params.district.toLowerCase()) return false;
      if (params.city && b.city.toLowerCase() !== params.city.toLowerCase()) return false;
      if (params.locality && b.locality.toLowerCase() !== params.locality.toLowerCase()) return false;
      return true;
    });

    return matchingBranches
      .map((branch) => {
        const org = this.state.organisations.find((o) => o.id === branch.organisationId)!;
        const crowd = this.computeBranchCrowdPrediction(branch.id);
        const openStatus = this.isBranchOpenNow(branch);
        const services = this.state.services.filter((s) => s.branchId === branch.id && s.active);
        const distanceKm =
          typeof params.lat === 'number' &&
          typeof params.lng === 'number' &&
          typeof branch.lat === 'number' &&
          typeof branch.lng === 'number'
            ? haversineKm(params.lat, params.lng, branch.lat, branch.lng)
            : null;

        const reasons: string[] = [];
        if (distanceKm !== null) reasons.push(`${distanceKm} km from your location`);
        if (params.city && branch.city.toLowerCase() === params.city.toLowerCase()) {
          reasons.push(`Located in ${branch.locality}, ${branch.city}`);
        }
        if (crowd.waitingCount === 0) {
          reasons.push('No current queue wait');
        } else {
          reasons.push(`${crowd.waitingCount} waiting (~${crowd.estimatedWaitMinutes ?? 0} min est.)`);
        }
        reasons.push(`${services.length} active service(s)`);

        const score =
          (openStatus.open ? 50 : 0) -
          crowd.waitingCount * 4 -
          (distanceKm !== null ? distanceKm * 1.5 : 0) +
          services.length * 2;

        return {
          branch,
          organisationId: org.id,
          organisationName: org.name,
          organisationCategory: org.category,
          distanceKm,
          crowd,
          openStatus,
          servicesCount: services.length,
          score,
          recommendationReason: reasons.join(' · '),
        };
      })
      .sort((a, b) => b.score - a.score);
  }
}

export const store = new QueueLessStore();

export function sanitizeUser(user: StoredUser): UserAccount {
  const { passwordHash: _p, verificationCode: _v, resetCode: _r, resetCodeExpiresAt: _e, ...safe } = user;
  return safe;
}
