import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import type { IntegrationStatusReport } from '../src/shared/types.ts';

const PLACEHOLDER_PATTERNS = [
  /^my_/i,
  /^your_/i,
  /^replace_/i,
  /^changeme$/i,
  /^example/i,
  /^placeholder/i,
  /^<.*>$/,
  /^remixed-project-id$/i,
];

export function readEnvString(name: string): string | undefined {
  const raw = process.env[name];
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return undefined;
  }
  return trimmed;
}

export function parsePort(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return fallback;
  }
  return parsed;
}

export function isSafeExternalHttpsUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Ephemeral fallback secret generated once per process when SESSION_SECRET is unset
const EPHEMERAL_RUNTIME_SECRET = crypto.randomBytes(32).toString('hex');

/**
 * Resolves a writable data directory for the atomic operational store.
 * Respects optional QUEUELESS_DATA_DIR, defaults to ./.data, and falls back
 * cleanly to os.tmpdir()/queueless-data on read-only containers.
 */
export function resolveWritableDataDir(): string {
  const configuredDir = readEnvString('QUEUELESS_DATA_DIR');
  const candidates = [
    ...(configuredDir ? [path.resolve(configuredDir)] : []),
    path.resolve(process.cwd(), '.data'),
    path.join(os.tmpdir(), 'queueless-data'),
  ];

  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next candidate directory
    }
  }

  return path.join(os.tmpdir(), 'queueless-data');
}

export interface SmtpConfig {
  configured: boolean;
  partial: boolean;
  missingVars: string[];
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

export interface SmsConfig {
  configured: boolean;
  hasApiKey: boolean;
  hasValidEndpoint: boolean;
  apiKey?: string;
  providerUrl?: string;
  senderId: string;
}

export interface FcmConfig {
  configured: boolean;
  serverKey?: string;
}

export interface EnvConfig {
  port: number;
  nodeEnv: 'production' | 'development' | 'test';
  isProduction: boolean;
  appUrl: string;
  adminEmail: string;
  sessionSecret: string;
  sessionSecretIsEphemeral: boolean;
  qrSecret: string;
  geminiApiKey?: string;
  firebase: {
    configured: boolean;
    projectId?: string;
    firestoreDatabaseId?: string;
  };
  smtp: SmtpConfig;
  sms: SmsConfig;
  fcm: FcmConfig;
}

export function getEnvConfig(): EnvConfig {
  const port = parsePort(process.env.PORT, 3000);
  const rawEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
  const nodeEnv: EnvConfig['nodeEnv'] =
    rawEnv === 'production' ? 'production' : rawEnv === 'test' ? 'test' : 'development';
  const isProduction = nodeEnv === 'production';

  const appUrl = readEnvString('APP_URL') || `http://localhost:${port}`;
  const adminEmail = (readEnvString('ADMIN_EMAIL') || 'kunalchoure19@gmail.com').toLowerCase();

  const rawSessionSecret = readEnvString('SESSION_SECRET') || readEnvString('QUEUELESS_SESSION_SECRET');
  const validSessionSecret = rawSessionSecret && rawSessionSecret.length >= 16 ? rawSessionSecret : undefined;
  const sessionSecret = validSessionSecret || EPHEMERAL_RUNTIME_SECRET;
  const sessionSecretIsEphemeral = !validSessionSecret;

  const rawQrSecret = readEnvString('QR_SECRET') || readEnvString('QUEUELESS_QR_SECRET');
  const qrSecret = rawQrSecret && rawQrSecret.length >= 16 ? rawQrSecret : sessionSecret;

  const geminiApiKey = readEnvString('GEMINI_API_KEY');

  // Firebase Auth & Firestore web config (public client config from firebase-applet-config.json)
  const fbProjectId =
    typeof firebaseConfig.projectId === 'string' &&
    firebaseConfig.projectId.trim() &&
    firebaseConfig.projectId !== 'remixed-project-id'
      ? firebaseConfig.projectId.trim()
      : undefined;
  const fbDatabaseId =
    typeof firebaseConfig.firestoreDatabaseId === 'string' && firebaseConfig.firestoreDatabaseId.trim()
      ? firebaseConfig.firestoreDatabaseId.trim()
      : undefined;

  // Optional SMTP Email configuration
  const smtpHost = readEnvString('SMTP_HOST');
  const smtpPort = parsePort(readEnvString('SMTP_PORT'), 587);
  const smtpUser = readEnvString('SMTP_USER');
  const smtpPass = readEnvString('SMTP_PASS');
  const smtpSecureRaw = readEnvString('SMTP_SECURE')?.toLowerCase();
  const smtpSecure = smtpSecureRaw ? smtpSecureRaw === 'true' : smtpPort === 465;
  const smtpFrom = readEnvString('SMTP_FROM') || smtpUser || 'no-reply@smartqueue.local';

  const smtpMissing: string[] = [];
  if (!smtpHost) smtpMissing.push('SMTP_HOST');
  if (!smtpUser) smtpMissing.push('SMTP_USER');
  if (!smtpPass) smtpMissing.push('SMTP_PASS');
  const smtpAnySet = Boolean(smtpHost || smtpUser || smtpPass);
  const smtpConfigured = smtpMissing.length === 0;
  const smtpPartial = smtpAnySet && !smtpConfigured;

  // Optional SMS Provider configuration
  const smsApiKey = readEnvString('SMS_PROVIDER_API_KEY');
  const smsProviderUrl = readEnvString('SMS_PROVIDER_URL');
  const smsHasValidEndpoint = isSafeExternalHttpsUrl(smsProviderUrl);
  const smsSenderId = readEnvString('SMS_SENDER_ID') || 'QUELESS';

  // Optional Firebase Cloud Messaging (Push) configuration
  const fcmServerKey = readEnvString('FCM_SERVER_KEY') || readEnvString('FIREBASE_SERVER_KEY');

  return {
    port,
    nodeEnv,
    isProduction,
    appUrl,
    adminEmail,
    sessionSecret,
    sessionSecretIsEphemeral,
    qrSecret,
    geminiApiKey,
    firebase: {
      configured: Boolean(fbProjectId && fbDatabaseId),
      projectId: fbProjectId,
      firestoreDatabaseId: fbDatabaseId,
    },
    smtp: {
      configured: smtpConfigured,
      partial: smtpPartial,
      missingVars: smtpMissing,
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      user: smtpUser,
      pass: smtpPass,
      from: smtpFrom,
    },
    sms: {
      configured: Boolean(smsApiKey && smsHasValidEndpoint),
      hasApiKey: Boolean(smsApiKey),
      hasValidEndpoint: smsHasValidEndpoint,
      apiKey: smsApiKey,
      providerUrl: smsHasValidEndpoint ? smsProviderUrl : undefined,
      senderId: smsSenderId,
    },
    fcm: {
      configured: Boolean(fcmServerKey),
      serverKey: fcmServerKey,
    },
  };
}

export function getIntegrationStatusReport(): IntegrationStatusReport {
  const cfg = getEnvConfig();

  const smtpDetail = cfg.smtp.configured
    ? `SMTP email delivery configured (${cfg.smtp.host}:${cfg.smtp.port}).`
    : cfg.smtp.partial
      ? `SMTP is partially configured (missing ${cfg.smtp.missingVars.join(', ')}). Falling back gracefully to in-app codes until all SMTP settings are provided.`
      : 'Optional integration not configured. In-app alerts and preview verification codes are active; no emails are falsely marked as delivered.';

  const smsDetail = cfg.sms.configured
    ? 'SMS gateway configured with HTTPS provider endpoint.'
    : cfg.sms.hasApiKey
      ? 'SMS_PROVIDER_API_KEY is set, but a valid HTTPS SMS_PROVIDER_URL endpoint is missing. Running safely in fallback mode (in-app alerts remain active).'
      : 'Optional integration not configured. In-app and live WebSocket alerts remain active; no SMS messages are falsely marked as delivered.';

  const fcmDetail = cfg.fcm.configured
    ? 'Firebase Cloud Messaging server credentials configured.'
    : 'Optional integration not configured. Real-time in-app and browser queue notifications remain active.';

  return {
    geminiAi: {
      configured: Boolean(cfg.geminiApiKey),
      optional: true,
      status: cfg.geminiApiKey ? 'active' : 'fallback',
      label: 'Gemini AI (Ask SmartQueue & Voice Parsing)',
      detail: cfg.geminiApiKey
        ? 'Active via server-side Gemini API integration.'
        : 'Optional GEMINI_API_KEY not configured — using built-in multilingual fallback guidance and voice parser.',
    },
    firebaseAuthAndFirestore: {
      configured: cfg.firebase.configured,
      optional: true,
      status: cfg.firebase.configured ? 'active' : 'fallback',
      label: 'Firebase Authentication & Firestore',
      detail: cfg.firebase.configured
        ? `Connected to project ${cfg.firebase.projectId} (Enterprise Firestore).`
        : 'Firebase config not active — email/password authentication and server store remain available.',
    },
    webSockets: {
      configured: true,
      optional: false,
      status: 'active',
      label: 'Real-Time WebSocket Engine',
      detail: 'Active on /ws for live queue tracking and reception boards.',
    },
    fcmPush: {
      configured: cfg.fcm.configured,
      optional: true,
      status: cfg.fcm.configured ? 'active' : 'not_configured',
      label: 'Firebase Cloud Messaging (Push)',
      detail: fcmDetail,
    },
    smtpEmail: {
      configured: cfg.smtp.configured,
      optional: true,
      status: cfg.smtp.configured ? 'active' : cfg.smtp.partial ? 'partial_config' : 'not_configured',
      label: 'SMTP Email Delivery',
      detail: smtpDetail,
    },
    smsGateway: {
      configured: cfg.sms.configured,
      optional: true,
      status: cfg.sms.configured ? 'active' : cfg.sms.hasApiKey ? 'partial_config' : 'not_configured',
      label: 'SMS Gateway',
      detail: smsDetail,
    },
  };
}

export function logStartupEnvironmentSummary(): void {
  const cfg = getEnvConfig();
  console.log(`[SmartQueue] Environment: ${cfg.nodeEnv} | Port: ${cfg.port} | URL: ${cfg.appUrl}`);
  if (cfg.isProduction && cfg.sessionSecretIsEphemeral) {
    console.warn(
      '[SmartQueue] Warning: SESSION_SECRET is not set (or shorter than 16 chars). Using an ephemeral runtime secret — set SESSION_SECRET in production to keep sessions valid across restarts.'
    );
  }
  console.log(
    `[SmartQueue] Optional integrations — Gemini AI: ${cfg.geminiApiKey ? 'enabled' : 'fallback'} | SMTP Email: ${
      cfg.smtp.configured ? 'enabled' : cfg.smtp.partial ? `partial (missing ${cfg.smtp.missingVars.join(', ')})` : 'optional/not configured'
    } | SMS: ${
      cfg.sms.configured ? 'enabled' : cfg.sms.hasApiKey ? 'partial (missing HTTPS SMS_PROVIDER_URL)' : 'optional/not configured'
    } | FCM Push: ${cfg.fcm.configured ? 'enabled' : 'optional/not configured'}`
  );
}
