import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import QRCode from 'qrcode';
import { SUPPORTED_LANGUAGES } from '../src/shared/i18n.ts';
import type {
  AnonymizedFeedbackRecord,
  BranchItem,
  CounterItem,
  FeedbackAnalyticsSummary,
  OrganisationApplication,
  OrganisationCategory,
  OrganisationItem,
  QueueBooking,
  ServiceItem,
  UserRole,
} from '../src/shared/types.ts';
import { askQueueLessAssistant, parseVoiceBookingIntent, type AssistantOrganisationDetail } from './ai.ts';
import { getEnvConfig, getIntegrationStatusReport } from './env.ts';
import { sendOptionalEmail } from './notifications.ts';
import {
  createRateLimiter,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifyQrSignature,
  verifySessionToken,
} from './security.ts';
import { sanitizeUser, store, type StoredUser } from './store.ts';
import { broadcastToRoom } from './ws.ts';

interface AuthRequest extends Request {
  user?: StoredUser;
}

function getBootstrapAdminEmail(): string {
  return getEnvConfig().adminEmail;
}

// Cache Google public x509 certs for Firebase ID token verification (no IAM required)
let cachedCerts: Record<string, string> = {};
let certsFetchedAt = 0;

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string; name?: string; email_verified?: boolean } | null> {
  try {
    const projectId = getEnvConfig().firebase.projectId;
    if (!projectId) return null;

    const parts = idToken.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { kid?: string; alg?: string };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || !payload.email || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;

    if (!cachedCerts[header.kid] || Date.now() - certsFetchedAt > 1000 * 60 * 30) {
      const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
      if (resp.ok) {
        cachedCerts = (await resp.json()) as Record<string, string>;
        certsFetchedAt = Date.now();
      }
    }

    const cert = cachedCerts[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const valid = verifier.verify(cert, parts[2], 'base64url');
    if (!valid) return null;

    return {
      uid: payload.sub,
      email: payload.email,
      name: payload.name,
      email_verified: payload.email_verified,
    };
  } catch (err) {
    console.error('Firebase token verification error:', err);
    return null;
  }
}

function attachUserOptional(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const session = verifySessionToken(token);
    if (session) {
      const user = store.getState().users.find((u) => u.id === session.userId);
      if (user) req.user = user;
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  attachUserOptional(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    next();
  });
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    requireAuth(req, res, () => {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'You do not have permission to access this resource.' });
      }
      next();
    });
  };
}

function broadcastBranchSnapshot(branchId: string) {
  const liveBoard = store.getLiveBoardData(branchId);
  if (liveBoard) {
    broadcastToRoom(`branch:${branchId}`, 'queue:updated', liveBoard);
  }
  // Notify connected individual token trackers for this branch
  const activeTokens = store
    .getState()
    .bookings.filter((b) => b.branchId === branchId && ['waiting', 'checked_in', 'serving'].includes(b.status));
  for (const booking of activeTokens) {
    broadcastToRoom(`token:${booking.id}`, 'token:updated', {
      tokenId: booking.id,
      status: booking.status,
      queuePosition: booking.queuePosition,
      estimatedWaitMinutes: booking.estimatedWaitMinutes,
      counterName: booking.counterName,
      liveBoard,
    });
  }
}

async function generateQrDataUrl(booking: QueueBooking): Promise<string> {
  // Strictly ZERO PII inside QR payload — signed opaque verification references only
  const payload = JSON.stringify({
    v: 1,
    bid: booking.id,
    qrid: booking.qrVerificationId,
    sig: booking.qrSignature,
  });
  return QRCode.toDataURL(payload, { width: 240, margin: 1, color: { dark: '#0F172A', light: '#FFFFFF' } });
}

export function createApiRouter(): Router {
  const router = Router();
  const authLimiter = createRateLimiter(60_000, 40);
  const bookingLimiter = createRateLimiter(60_000, 30);
  const applyLimiter = createRateLimiter(60_000, 15);
  const aiLimiter = createRateLimiter(60_000, 30);

  // =========================================================================
  // 1. HEALTH & INTEGRATION STATUS
  // =========================================================================
  router.get('/health', (_req, res) => {
    const cfg = getEnvConfig();
    res.json({
      status: 'ok',
      service: 'SmartQueue API',
      environment: cfg.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      integrations: {
        geminiAi: Boolean(cfg.geminiApiKey),
        firebaseAuthAndFirestore: cfg.firebase.configured,
        smtpEmail: cfg.smtp.configured,
        smsGateway: cfg.sms.configured,
        fcmPush: cfg.fcm.configured,
      },
    });
  });

  router.get('/integrations/status', (_req, res) => {
    res.json(getIntegrationStatusReport());
  });

  // =========================================================================
  // 2. AUTHENTICATION & USER PROFILE
  // =========================================================================
  router.get('/auth/bootstrap-status', (_req, res) => {
    const bootstrapAdminEmail = getBootstrapAdminEmail();
    const admin = store.getState().users.find((u) => u.email.toLowerCase() === bootstrapAdminEmail);
    res.json({
      adminEmail: bootstrapAdminEmail,
      adminPasswordClaimed: Boolean(admin?.passwordHash),
    });
  });

  router.post('/auth/claim-admin', authLimiter, async (req, res) => {
    const bootstrapAdminEmail = getBootstrapAdminEmail();
    const { email, password, fullName } = req.body as { email?: string; password?: string; fullName?: string };
    if (!email || email.toLowerCase().trim() !== bootstrapAdminEmail) {
      return res.status(403).json({ error: 'Only the configured initial administrator email can claim first-run setup.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    try {
      const result = await store.withAtomicLock(() => {
        const admin = store.getState().users.find((u) => u.email.toLowerCase() === bootstrapAdminEmail);
        if (!admin) throw new Error('Bootstrap admin record not found.');
        if (admin.passwordHash) throw new Error('Admin password has already been claimed. Please sign in.');
        admin.passwordHash = hashPassword(password);
        if (fullName?.trim()) admin.fullName = fullName.trim();
        admin.updatedAt = new Date().toISOString();
        store.addAuditLog({
          actorId: admin.id,
          actorName: admin.fullName,
          actorRole: admin.role,
          action: 'admin.claimed',
          targetType: 'user',
          targetId: admin.id,
          summary: 'First-run Platform Administrator password claimed.',
        });
        return admin;
      });

      const token = signSessionToken({ userId: result.id, email: result.email, role: result.role });
      res.json({ token, user: sanitizeUser(result) });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to claim admin account.' });
    }
  });

  router.post('/auth/register', authLimiter, async (req, res) => {
    if (!store.getState().systemSettings.allowPublicRegistration) {
      return res.status(403).json({ error: 'Public registration is currently disabled by the Platform Administrator.' });
    }
    const { email, password, fullName, phone, isSeniorCitizen, language } = req.body as {
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
      isSeniorCitizen?: boolean;
      language?: string;
    };

    const cleanEmail = email?.trim().toLowerCase() ?? '';
    const cleanName = fullName?.trim() ?? '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const existing = store.getState().users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const verificationCode = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      email: cleanEmail,
      fullName: cleanName,
      phone: phone?.trim() ?? '',
      role: 'customer',
      emailVerified: false,
      isSeniorCitizen: Boolean(isSeniorCitizen),
      language: language || 'en',
      easyAccessMode: false,
      passwordHash: hashPassword(password),
      verificationCode,
      notificationPrefs: { inApp: true, browser: true, push: false, email: false, sms: false },
      createdAt: now,
      updatedAt: now,
    };

    await store.withAtomicLock(() => {
      store.getState().users.push(newUser);
      store.addAuditLog({
        actorId: newUser.id,
        actorName: newUser.fullName,
        actorRole: 'customer',
        action: 'user.registered',
        targetType: 'user',
        targetId: newUser.id,
        summary: `New customer account registered (${cleanEmail}).`,
      });
    });

    const emailResult = await sendOptionalEmail({
      to: cleanEmail,
      subject: 'Verify your SmartQueue account email',
      text: `Welcome to SmartQueue, ${cleanName}!\n\nYour 6-digit email verification code is: ${verificationCode}\n\nEnter this code in your SmartQueue Profile settings to verify your email address.`,
    });

    const token = signSessionToken({ userId: newUser.id, email: newUser.email, role: newUser.role });
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      emailDeliveryStatus: emailResult.deliveryStatus,
      emailFallbackMessage: emailResult.delivered ? undefined : emailResult.fallbackMessage,
      devVerificationCode: emailResult.delivered ? undefined : verificationCode,
    });
  });

  router.post('/auth/login', authLimiter, (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = email?.trim().toLowerCase() ?? '';
    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = store.getState().users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ token, user: sanitizeUser(user) });
  });

  router.post('/auth/firebase-sync', authLimiter, async (req, res) => {
    const { idToken } = req.body as { idToken?: string };
    if (!idToken) return res.status(400).json({ error: 'Missing Firebase ID token.' });

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return res.status(401).json({ error: 'Invalid or expired Firebase authentication token.' });
    }

    const cleanEmail = verified.email.toLowerCase();
    const bootstrapAdminEmail = getBootstrapAdminEmail();
    const syncedUser = await store.withAtomicLock(() => {
      let user = store.getState().users.find((u) => u.uid === verified.uid || u.email.toLowerCase() === cleanEmail);
      const now = new Date().toISOString();
      if (!user) {
        user = {
          id: `usr-${crypto.randomBytes(6).toString('hex')}`,
          uid: verified.uid,
          email: cleanEmail,
          fullName: verified.name || cleanEmail.split('@')[0],
          phone: '',
          role: cleanEmail === bootstrapAdminEmail && verified.email_verified ? 'platform_admin' : 'customer',
          emailVerified: Boolean(verified.email_verified),
          isSeniorCitizen: false,
          language: 'en',
          easyAccessMode: false,
          notificationPrefs: { inApp: true, browser: true, push: false, email: false, sms: false },
          createdAt: now,
          updatedAt: now,
        };
        store.getState().users.push(user);
      } else {
        user.uid = verified.uid;
        if (verified.email_verified) user.emailVerified = true;
        if (cleanEmail === bootstrapAdminEmail && verified.email_verified) {
          user.role = 'platform_admin';
        }
        user.updatedAt = now;
      }
      return user;
    });

    const token = signSessionToken({ userId: syncedUser.id, email: syncedUser.email, role: syncedUser.role });
    res.json({ token, user: sanitizeUser(syncedUser) });
  });

  router.post('/auth/verify-email', requireAuth, async (req: AuthRequest, res) => {
    const { code } = req.body as { code?: string };
    if (!code || req.user!.verificationCode !== code.trim()) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }
    await store.withAtomicLock(() => {
      req.user!.emailVerified = true;
      req.user!.verificationCode = undefined;
      req.user!.updatedAt = new Date().toISOString();
    });
    res.json({ verified: true, user: sanitizeUser(req.user!) });
  });

  router.post('/auth/forgot-password', authLimiter, async (req, res) => {
    const { email } = req.body as { email?: string };
    const cleanEmail = email?.trim().toLowerCase() ?? '';
    const smtpConfigured = getEnvConfig().smtp.configured;
    const user = store.getState().users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return res.json({
        message: 'If an account matches this email, password reset instructions have been prepared.',
        emailDeliveryStatus: smtpConfigured ? 'sent' : 'smtp_not_configured',
      });
    }
    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    await store.withAtomicLock(() => {
      user.resetCode = resetCode;
      user.resetCodeExpiresAt = Date.now() + 15 * 60 * 1000;
    });

    const emailResult = await sendOptionalEmail({
      to: user.email,
      subject: 'SmartQueue password reset code',
      text: `Your 6-digit SmartQueue password reset code is: ${resetCode}\n\nThis code expires in 15 minutes.`,
    });

    res.json({
      message: emailResult.delivered
        ? 'A 6-digit password reset code has been sent to your email.'
        : `${emailResult.fallbackMessage} Use the preview reset code below to reset your password.`,
      emailDeliveryStatus: emailResult.deliveryStatus,
      devResetCode: emailResult.delivered ? undefined : resetCode,
    });
  });

  router.post('/auth/reset-password', authLimiter, async (req, res) => {
    const { email, code, newPassword } = req.body as { email?: string; code?: string; newPassword?: string };
    if (!email || !code || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Email, reset code, and new password (min 8 chars) are required.' });
    }
    const user = store.getState().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !user.resetCode || user.resetCode !== code.trim() || (user.resetCodeExpiresAt ?? 0) < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    await store.withAtomicLock(() => {
      user.passwordHash = hashPassword(newPassword);
      user.resetCode = undefined;
      user.resetCodeExpiresAt = undefined;
      user.updatedAt = new Date().toISOString();
    });
    res.json({ message: 'Password updated successfully. You may now sign in.' });
  });

  router.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: sanitizeUser(req.user!) });
  });

  router.patch('/auth/profile', requireAuth, async (req: AuthRequest, res) => {
    const { fullName, phone, isSeniorCitizen, language, easyAccessMode, notificationPrefs } = req.body as Partial<StoredUser>;
    await store.withAtomicLock(() => {
      if (typeof fullName === 'string' && fullName.trim().length >= 2) req.user!.fullName = fullName.trim();
      if (typeof phone === 'string') req.user!.phone = phone.trim().slice(0, 30);
      if (typeof isSeniorCitizen === 'boolean') req.user!.isSeniorCitizen = isSeniorCitizen;
      if (typeof language === 'string' && language.length >= 2) req.user!.language = language;
      if (typeof easyAccessMode === 'boolean') req.user!.easyAccessMode = easyAccessMode;
      if (notificationPrefs && typeof notificationPrefs === 'object') {
        req.user!.notificationPrefs = { ...req.user!.notificationPrefs, ...notificationPrefs };
      }
      req.user!.updatedAt = new Date().toISOString();
    });
    res.json({ user: sanitizeUser(req.user!) });
  });

  // =========================================================================
  // 3. REGIONS, PUBLIC ORGANISATION DISCOVERY & LIVE BOARD
  // =========================================================================
  router.get('/regions', (_req, res) => {
    res.json({
      countries: store.getState().countries,
      categories: store.getState().categories,
      languageOverrides: store.getState().languageOverrides,
    });
  });

  router.get('/organisations', (req, res) => {
    const { country, state, district, city, locality, category, q, lat, lng, sort } = req.query as Record<string, string | undefined>;
    const userLat = lat ? Number(lat) : undefined;
    const userLng = lng ? Number(lng) : undefined;
    const queryLower = q?.trim().toLowerCase() ?? '';

    const approvedOrgs = store.getState().organisations.filter((o) => o.status === 'approved');
    const results = approvedOrgs
      .map((org) => {
        if (category && category !== 'All' && org.category !== category) return null;

        const matchingBranches = store.getState().branches.filter((b) => {
          if (b.organisationId !== org.id || !b.active) return false;
          if (country && b.country.toLowerCase() !== country.toLowerCase()) return false;
          if (state && b.state.toLowerCase() !== state.toLowerCase()) return false;
          if (district && b.district.toLowerCase() !== district.toLowerCase()) return false;
          if (city && b.city.toLowerCase() !== city.toLowerCase()) return false;
          if (locality && b.locality.toLowerCase() !== locality.toLowerCase()) return false;
          return true;
        });

        if (matchingBranches.length === 0) return null;

        const branchIds = new Set(matchingBranches.map((b) => b.id));
        const services = store.getState().services.filter((s) => branchIds.has(s.branchId) && s.active);

        if (queryLower) {
          const matchesOrg =
            org.name.toLowerCase().includes(queryLower) ||
            org.category.toLowerCase().includes(queryLower) ||
            org.description.toLowerCase().includes(queryLower);
          const matchesBranch = matchingBranches.some(
            (b) =>
              b.name.toLowerCase().includes(queryLower) ||
              b.state.toLowerCase().includes(queryLower) ||
              b.district.toLowerCase().includes(queryLower) ||
              b.city.toLowerCase().includes(queryLower) ||
              b.locality.toLowerCase().includes(queryLower)
          );
          const matchesService = services.some((s) => s.name.toLowerCase().includes(queryLower));
          if (!matchesOrg && !matchesBranch && !matchesService) return null;
        }

        const branchSummaries = matchingBranches.map((b) => {
          const crowd = store.computeBranchCrowdPrediction(b.id);
          const openStatus = store.isBranchOpenNow(b);
          const branchServices = services.filter((s) => s.branchId === b.id);
          const counters = store.getState().counters.filter((c) => c.branchId === b.id);
          let distanceKm: number | null = null;
          if (
            typeof userLat === 'number' &&
            !Number.isNaN(userLat) &&
            typeof userLng === 'number' &&
            !Number.isNaN(userLng) &&
            typeof b.lat === 'number' &&
            typeof b.lng === 'number'
          ) {
            const R = 6371;
            const dLat = ((b.lat - userLat) * Math.PI) / 180;
            const dLng = ((b.lng - userLng) * Math.PI) / 180;
            const a =
              Math.sin(dLat / 2) ** 2 +
              Math.cos((userLat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
            distanceKm = Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
          }
          return { ...b, crowd, openStatus, services: branchServices, counters, distanceKm };
        });

        const orgFeedback = store.getState().feedback.filter((f) => f.organisationId === org.id);
        const avgRating =
          orgFeedback.length > 0
            ? Number((orgFeedback.reduce((s, f) => s + f.rating, 0) / orgFeedback.length).toFixed(1))
            : null;

        const minWait = branchSummaries.reduce<number | null>((acc, b) => {
          const w = b.crowd.estimatedWaitMinutes;
          if (w === null) return acc;
          return acc === null ? w : Math.min(acc, w);
        }, null);

        const totalWaiting = branchSummaries.reduce((acc, b) => acc + b.crowd.waitingCount, 0);
        const minDistance = branchSummaries.reduce<number | null>((acc, b) => {
          if (b.distanceKm === null) return acc;
          return acc === null ? b.distanceKm : Math.min(acc, b.distanceKm);
        }, null);

        return {
          ...org,
          branches: branchSummaries,
          serviceCount: services.length,
          totalWaiting,
          minEstimatedWait: minWait,
          minDistanceKm: minDistance,
          avgRating,
          reviewCount: orgFeedback.length,
          hasOpenBranch: branchSummaries.some((b) => b.openStatus.open),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (sort === 'wait_asc') {
      results.sort((a, b) => (a.minEstimatedWait ?? 9999) - (b.minEstimatedWait ?? 9999));
    } else if (sort === 'distance_asc') {
      results.sort((a, b) => (a.minDistanceKm ?? 99999) - (b.minDistanceKm ?? 99999));
    } else if (sort === 'name_asc') {
      results.sort((a, b) => a.name.localeCompare(b.name));
    }

    res.json({ organisations: results });
  });

  router.get('/recommendations', (req, res) => {
    const { organisationId, state, district, city, locality, lat, lng } = req.query as Record<string, string | undefined>;
    const recs = store.getSmartBranchRecommendations({
      organisationId,
      state,
      district,
      city,
      locality,
      lat: lat ? Number(lat) : undefined,
      lng: lng ? Number(lng) : undefined,
    });
    res.json({ recommendations: recs });
  });

  router.get('/live-board/:branchId', (req, res) => {
    const data = store.getLiveBoardData(req.params.branchId);
    if (!data) return res.status(404).json({ error: 'Branch live board not found.' });
    res.json(data);
  });

  router.get('/live-boards', (_req, res) => {
    const approvedIds = new Set(store.getState().organisations.filter((o) => o.status === 'approved').map((o) => o.id));
    const boards = store
      .getState()
      .branches.filter((b) => b.active && approvedIds.has(b.organisationId))
      .map((b) => store.getLiveBoardData(b.id))
      .filter(Boolean);
    res.json({ boards });
  });

  // =========================================================================
  // 4. PUBLIC ORGANISATION REGISTRATION APPLICATION
  // =========================================================================
  router.post('/organisations/apply', applyLimiter, attachUserOptional, async (req: AuthRequest, res) => {
    const body = req.body as Partial<OrganisationApplication>;
    const requiredFields: (keyof OrganisationApplication)[] = [
      'organisationName',
      'category',
      'ownerName',
      'officialEmail',
      'contactNumber',
      'country',
      'state',
      'district',
      'city',
      'locality',
      'address',
      'description',
    ];
    for (const f of requiredFields) {
      if (!body[f] || String(body[f]).trim().length === 0) {
        return res.status(400).json({ error: `Field "${f}" is required.` });
      }
    }

    const now = new Date().toISOString();
    const application: OrganisationApplication = {
      id: `app-${crypto.randomBytes(6).toString('hex')}`,
      applicantUserId: req.user?.id,
      organisationName: body.organisationName!.trim(),
      category: body.category as OrganisationCategory,
      ownerName: body.ownerName!.trim(),
      officialEmail: body.officialEmail!.trim().toLowerCase(),
      contactNumber: body.contactNumber!.trim(),
      country: body.country!.trim(),
      state: body.state!.trim(),
      district: body.district!.trim(),
      city: body.city!.trim(),
      locality: body.locality!.trim(),
      address: body.address!.trim(),
      lat: typeof body.lat === 'number' ? body.lat : undefined,
      lng: typeof body.lng === 'number' ? body.lng : undefined,
      description: body.description!.trim(),
      verificationDocNote: body.verificationDocNote?.trim() || 'Standard registration details submitted',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    await store.withAtomicLock(() => {
      store.getState().applications.unshift(application);
      store.addAuditLog({
        actorId: req.user?.id ?? 'public-applicant',
        actorName: application.ownerName,
        actorRole: req.user?.role ?? 'applicant',
        action: 'organisation.applied',
        targetType: 'organisation_application',
        targetId: application.id,
        summary: `Organisation "${application.organisationName}" applied for verification (${application.city}, ${application.state}).`,
      });
    });

    res.status(201).json({
      application,
      message: 'Application submitted. Your organisation will appear in public discovery once reviewed and approved by the Platform Administrator.',
    });
  });

  // Live Queue Heatmap for any active branch (publicly safe aggregated traffic data, zero PII)
  router.get('/branches/:branchId/heatmap', (req, res) => {
    const branch = store.getState().branches.find((b) => b.id === req.params.branchId && b.active);
    if (!branch) return res.status(404).json({ error: 'Branch not found.' });
    const heatmap = store.computeBranchHeatmap(branch.id);
    if (!heatmap) return res.status(404).json({ error: 'Heatmap unavailable.' });
    res.json({ heatmap });
  });

  // =========================================================================
  // 5. CUSTOMER DIGITAL TOKEN BOOKING, LIVE TRACKING, CANCELLATION, RESCHEDULING
  // =========================================================================
  router.post('/bookings', bookingLimiter, requireAuth, async (req: AuthRequest, res) => {
    const {
      organisationId,
      branchId,
      serviceId,
      counterId,
      bookingDate,
      timeSlot,
      beneficiaryName,
      beneficiaryRelation,
      isSeniorPriority,
      preparedDocuments,
      source,
    } = req.body as {
      organisationId?: string;
      branchId?: string;
      serviceId?: string;
      counterId?: string;
      bookingDate?: string;
      timeSlot?: string;
      beneficiaryName?: string;
      beneficiaryRelation?: string;
      isSeniorPriority?: boolean;
      preparedDocuments?: string[];
      source?: 'online' | 'voice';
    };

    if (!organisationId || !branchId || !serviceId || !bookingDate || !timeSlot) {
      return res.status(400).json({ error: 'Organisation, branch, service, date, and time slot are required.' });
    }

    try {
      const booking = await store.createAtomicBooking({
        userId: req.user!.id,
        customerName: req.user!.fullName,
        beneficiaryName: beneficiaryName?.trim() || req.user!.fullName,
        beneficiaryRelation: beneficiaryRelation?.trim() || 'Self',
        organisationId,
        branchId,
        serviceId,
        counterId,
        bookingDate,
        timeSlot,
        source: source === 'voice' ? 'voice' : 'online',
        isSeniorPriority: Boolean(isSeniorPriority),
        preparedDocuments: Array.isArray(preparedDocuments) ? preparedDocuments : [],
      });

      const qrDataUrl = await generateQrDataUrl(booking);
      broadcastBranchSnapshot(branchId);

      res.status(201).json({ booking, qrDataUrl });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create booking.' });
    }
  });

  router.get('/bookings/my', requireAuth, async (req: AuthRequest, res) => {
    const mine = store
      .getState()
      .bookings.filter((b) => b.userId === req.user!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const feedbackBookingIds = new Set(
      store.getState().feedback.filter((f) => f.userId === req.user!.id).map((f) => f.bookingId)
    );

    const enriched = await Promise.all(
      mine.map(async (b) => ({
        ...b,
        hasFeedback: feedbackBookingIds.has(b.id),
        qrDataUrl: ['waiting', 'checked_in', 'serving'].includes(b.status) ? await generateQrDataUrl(b) : undefined,
      }))
    );

    res.json({ bookings: enriched });
  });

  router.get('/bookings/:tokenId', requireAuth, async (req: AuthRequest, res) => {
    const booking = store.getState().bookings.find((b) => b.id === req.params.tokenId);
    if (!booking) return res.status(404).json({ error: 'Token booking not found.' });

    const isOwner = booking.userId === req.user!.id;
    const isAdmin = req.user!.role === 'platform_admin';
    const isOrgStaff =
      ['organisation_owner', 'organisation_admin', 'staff_operator'].includes(req.user!.role) &&
      req.user!.organisationId === booking.organisationId;

    if (!isOwner && !isAdmin && !isOrgStaff) {
      return res.status(403).json({ error: 'Not authorised to view this booking.' });
    }

    const liveBoard = store.getLiveBoardData(booking.branchId);
    const crowd = store.computeBranchCrowdPrediction(booking.branchId);
    const qrDataUrl = await generateQrDataUrl(booking);
    const counter = store.getState().counters.find((c) => c.id === booking.counterId);
    const nowServingCounter = liveBoard?.counters.find((c) => c.id === booking.counterId) ?? liveBoard?.counters[0];

    res.json({
      booking,
      qrDataUrl,
      nowServing: nowServingCounter?.nowServingToken ?? null,
      counterStatus: counter?.status ?? 'active',
      nextTokens: liveBoard?.nextTokens ?? [],
      crowd,
      branchAnnouncement: liveBoard?.branch.announcement ?? '',
      lastUpdatedAt: new Date().toISOString(),
    });
  });

  router.post('/bookings/:tokenId/cancel', requireAuth, async (req: AuthRequest, res) => {
    const booking = store.getState().bookings.find((b) => b.id === req.params.tokenId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.userId !== req.user!.id && req.user!.role !== 'platform_admin') {
      return res.status(403).json({ error: 'You may only cancel your own booking.' });
    }
    if (['completed', 'cancelled', 'missed', 'serving'].includes(booking.status)) {
      return res.status(400).json({ error: `Cannot cancel a booking with status "${booking.status}".` });
    }

    await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      booking.status = 'cancelled';
      booking.updatedAt = now;
      booking.auditTrail.push({
        at: now,
        actor: req.user!.fullName,
        action: 'booking.cancelled',
        detail: 'Cancelled by customer.',
      });
      store.recalculateBranchQueue(booking.branchId);
      store.createNotification(
        booking.userId,
        'cancelled',
        `Token ${booking.tokenNumber} Cancelled`,
        `Your booking at ${booking.organisationName} (${booking.branchName}) has been cancelled.`,
        booking.id
      );
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'booking.cancelled',
        targetType: 'booking',
        targetId: booking.id,
        summary: `Cancelled token ${booking.tokenNumber}.`,
      });
    });

    broadcastBranchSnapshot(booking.branchId);
    res.json({ booking });
  });

  router.post('/bookings/:tokenId/reschedule', requireAuth, async (req: AuthRequest, res) => {
    const { bookingDate, timeSlot } = req.body as { bookingDate?: string; timeSlot?: string };
    if (!bookingDate || !timeSlot) {
      return res.status(400).json({ error: 'New date and time slot are required.' });
    }
    const booking = store.getState().bookings.find((b) => b.id === req.params.tokenId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.userId !== req.user!.id && req.user!.role !== 'platform_admin') {
      return res.status(403).json({ error: 'You may only reschedule your own booking.' });
    }
    if (!['waiting', 'checked_in'].includes(booking.status)) {
      return res.status(400).json({ error: `Cannot reschedule a booking with status "${booking.status}".` });
    }

    const branch = store.getState().branches.find((b) => b.id === booking.branchId);
    if (branch?.holidays.some((h) => h.date === bookingDate)) {
      return res.status(400).json({ error: 'The selected date is a configured branch holiday.' });
    }

    const service = store.getState().services.find((s) => s.id === booking.serviceId);
    const sameDayCount = store
      .getState()
      .bookings.filter(
        (b) => b.serviceId === booking.serviceId && b.bookingDate === bookingDate && b.status !== 'cancelled' && b.id !== booking.id
      ).length;
    if (service && sameDayCount >= service.dailyLimit) {
      return res.status(400).json({ error: 'Selected date has reached its daily booking limit.' });
    }

    await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      const prev = `${booking.bookingDate} ${booking.timeSlot}`;
      booking.bookingDate = bookingDate;
      booking.timeSlot = timeSlot;
      booking.status = 'waiting';
      booking.updatedAt = now;
      booking.auditTrail.push({
        at: now,
        actor: req.user!.fullName,
        action: 'booking.rescheduled',
        detail: `Rescheduled from ${prev} to ${bookingDate} ${timeSlot}.`,
      });
      store.recalculateBranchQueue(booking.branchId);
      store.createNotification(
        booking.userId,
        'rescheduled',
        `Token ${booking.tokenNumber} Rescheduled`,
        `Updated to ${bookingDate} (${timeSlot}) at ${booking.branchName}.`,
        booking.id
      );
    });

    broadcastBranchSnapshot(booking.branchId);
    res.json({ booking });
  });

  // =========================================================================
  // 6. FAMILY PROFILES, NOTIFICATIONS, FEEDBACK
  // =========================================================================
  router.get('/family', requireAuth, (req: AuthRequest, res) => {
    const members = store.getState().familyMembers.filter((m) => m.userId === req.user!.id);
    res.json({ members });
  });

  router.post('/family', requireAuth, async (req: AuthRequest, res) => {
    const { fullName, relationship, age, isSenior, consentGranted, notes } = req.body as {
      fullName?: string;
      relationship?: 'Parent' | 'Senior Family Member' | 'Spouse' | 'Child' | 'Dependant' | 'Other';
      age?: number;
      isSenior?: boolean;
      consentGranted?: boolean;
      notes?: string;
    };
    if (!fullName?.trim() || !relationship || typeof age !== 'number' || age < 0 || age > 130) {
      return res.status(400).json({ error: 'Valid full name, relationship, and age are required.' });
    }
    if (!consentGranted) {
      return res.status(400).json({ error: 'Caregiver booking consent confirmation is required.' });
    }

    const now = new Date().toISOString();
    const member = {
      id: `fam-${crypto.randomBytes(5).toString('hex')}`,
      userId: req.user!.id,
      fullName: fullName.trim(),
      relationship,
      age,
      isSenior: Boolean(isSenior || age >= 60),
      consentGranted: true,
      notes: notes?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    await store.withAtomicLock(() => {
      store.getState().familyMembers.push(member);
    });
    res.status(201).json({ member });
  });

  router.delete('/family/:id', requireAuth, async (req: AuthRequest, res) => {
    const idx = store.getState().familyMembers.findIndex((m) => m.id === req.params.id && m.userId === req.user!.id);
    if (idx === -1) return res.status(404).json({ error: 'Family profile not found.' });
    await store.withAtomicLock(() => {
      store.getState().familyMembers.splice(idx, 1);
    });
    res.json({ deleted: true });
  });

  router.get('/notifications', requireAuth, (req: AuthRequest, res) => {
    const items = store.getState().notifications.filter((n) => n.userId === req.user!.id);
    res.json({ notifications: items });
  });

  router.patch('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    await store.withAtomicLock(() => {
      store
        .getState()
        .notifications.filter((n) => n.userId === req.user!.id)
        .forEach((n) => {
          n.read = true;
        });
    });
    res.json({ updated: true });
  });

  router.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    const item = store.getState().notifications.find((n) => n.id === req.params.id && n.userId === req.user!.id);
    if (!item) return res.status(404).json({ error: 'Notification not found.' });
    await store.withAtomicLock(() => {
      item.read = true;
    });
    res.json({ notification: item });
  });

  router.get('/feedback/my', requireAuth, (req: AuthRequest, res) => {
    const list = store.getState().feedback.filter((f) => f.userId === req.user!.id);
    res.json({ feedback: list });
  });

  router.post('/feedback', requireAuth, async (req: AuthRequest, res) => {
    const { bookingId, rating, serviceExperience, waitTimeExperience, comment } = req.body as {
      bookingId?: string;
      rating?: number;
      serviceExperience?: number;
      waitTimeExperience?: number;
      comment?: string;
    };

    const booking = store.getState().bookings.find((b) => b.id === bookingId && b.userId === req.user!.id);
    if (!booking) return res.status(404).json({ error: 'Eligible booking not found.' });
    if (booking.status !== 'completed') {
      return res.status(400).json({ error: 'Feedback can only be submitted after service completion.' });
    }
    if (store.getState().feedback.some((f) => f.bookingId === booking.id)) {
      return res.status(409).json({ error: 'Feedback has already been submitted for this booking.' });
    }
    const checkStars = (v?: number) => typeof v === 'number' && v >= 1 && v <= 5;
    if (!checkStars(rating) || !checkStars(serviceExperience) || !checkStars(waitTimeExperience)) {
      return res.status(400).json({ error: 'Ratings must be integers between 1 and 5.' });
    }

    const record = {
      id: `fb-${crypto.randomBytes(5).toString('hex')}`,
      bookingId: booking.id,
      userId: req.user!.id,
      customerName: req.user!.fullName,
      organisationId: booking.organisationId,
      organisationName: booking.organisationName,
      branchId: booking.branchId,
      branchName: booking.branchName,
      serviceName: booking.serviceName,
      rating: Math.round(rating!),
      serviceExperience: Math.round(serviceExperience!),
      waitTimeExperience: Math.round(waitTimeExperience!),
      comment: (comment ?? '').trim().slice(0, 1000),
      createdAt: new Date().toISOString(),
    };

    await store.withAtomicLock(() => {
      store.getState().feedback.unshift(record);
    });
    res.status(201).json({ feedback: record });
  });

  // =========================================================================
  // 7. SELF-SERVICE KIOSK MODE
  // =========================================================================
  router.get('/kiosk/:branchId', (req, res) => {
    const branch = store.getState().branches.find((b) => b.id === req.params.branchId && b.active);
    if (!branch) return res.status(404).json({ error: 'Kiosk branch not found.' });
    const org = store.getState().organisations.find((o) => o.id === branch.organisationId && o.status === 'approved');
    if (!org) return res.status(404).json({ error: 'Organisation is not active.' });
    const services = store.getState().services.filter((s) => s.branchId === branch.id && s.active);
    const counters = store.getState().counters.filter((c) => c.branchId === branch.id && c.status !== 'closed');
    res.json({ organisation: org, branch, services, counters });
  });

  router.post('/kiosk/:branchId/token', bookingLimiter, async (req, res) => {
    const { serviceId, counterId, visitorName, isSeniorPriority } = req.body as {
      serviceId?: string;
      counterId?: string;
      visitorName?: string;
      isSeniorPriority?: boolean;
    };
    const branch = store.getState().branches.find((b) => b.id === req.params.branchId && b.active);
    if (!branch) return res.status(404).json({ error: 'Branch not found.' });
    if (!serviceId) return res.status(400).json({ error: 'Please select a service.' });

    try {
      const today = new Date().toISOString().slice(0, 10);
      const booking = await store.createAtomicBooking({
        userId: 'walkin',
        customerName: visitorName?.trim() || 'Walk-in Visitor',
        beneficiaryName: visitorName?.trim() || 'Walk-in Visitor',
        beneficiaryRelation: 'Self',
        organisationId: branch.organisationId,
        branchId: branch.id,
        serviceId,
        counterId,
        bookingDate: today,
        timeSlot: 'Walk-in Queue',
        source: 'kiosk',
        isSeniorPriority: Boolean(isSeniorPriority),
      });
      const qrDataUrl = await generateQrDataUrl(booking);
      broadcastBranchSnapshot(branch.id);
      res.status(201).json({ booking, qrDataUrl });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to issue walk-in token.' });
    }
  });

  // =========================================================================
  // 8. STAFF DASHBOARD & QUEUE OPERATIONS
  // =========================================================================
  const staffGuard = requireRoles('staff_operator', 'organisation_owner', 'organisation_admin', 'platform_admin');

  function getAuthorizedBranchesForStaff(user: StoredUser): BranchItem[] {
    if (user.role === 'platform_admin') return store.getState().branches;
    if (user.role === 'staff_operator' && user.assignedBranchId) {
      return store.getState().branches.filter((b) => b.id === user.assignedBranchId);
    }
    if (user.organisationId) {
      return store.getState().branches.filter((b) => b.organisationId === user.organisationId);
    }
    return [];
  }

  router.get('/staff/workspace', staffGuard, (req: AuthRequest, res) => {
    const branches = getAuthorizedBranchesForStaff(req.user!);
    const requestedBranchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined;
    const branch = branches.find((b) => b.id === requestedBranchId) ?? branches[0];
    if (!branch) {
      return res.json({ branches: [], branch: null, counters: [], waitingQueue: [], servingTokens: [], history: [], services: [] });
    }
    const org = store.getState().organisations.find((o) => o.id === branch.organisationId);
    const counters = store
      .getState()
      .counters.filter(
        (c) =>
          c.branchId === branch.id &&
          (req.user!.role !== 'staff_operator' ||
            !req.user!.assignedCounterIds?.length ||
            req.user!.assignedCounterIds.includes(c.id))
      );
    const waitingQueue = store.getOrderedWaitingQueue(branch.id);
    const servingTokens = store.getState().bookings.filter((b) => b.branchId === branch.id && b.status === 'serving');
    const history = store
      .getState()
      .bookings.filter((b) => b.branchId === branch.id && ['completed', 'missed', 'cancelled'].includes(b.status))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 30);
    const services = store.getState().services.filter((s) => s.branchId === branch.id && s.active);
    const heatmap = store.computeBranchHeatmap(branch.id);
    const counterSuggestions = services.map((s) => store.suggestOptimalCounter(branch.id, s.id));

    res.json({
      organisation: org,
      branches,
      branch,
      counters,
      waitingQueue,
      servingTokens,
      history,
      services,
      heatmap,
      counterSuggestions,
    });
  });

  router.get('/staff/counter-suggestion', staffGuard, (req: AuthRequest, res) => {
    const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : '';
    const serviceId = typeof req.query.serviceId === 'string' ? req.query.serviceId : '';
    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    if (!authBranches.some((b) => b.id === branchId)) {
      return res.status(403).json({ error: 'Not authorised for this branch.' });
    }
    if (!serviceId) {
      return res.status(400).json({ error: 'serviceId is required.' });
    }
    const suggestion = store.suggestOptimalCounter(branchId, serviceId);
    res.json({ suggestion });
  });

  router.post('/staff/queue/:bookingId/reassign-counter', staffGuard, async (req: AuthRequest, res) => {
    const { counterId, reason } = req.body as { counterId?: string; reason?: string };
    const booking = store.getState().bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    if (!authBranches.some((b) => b.id === booking.branchId)) {
      return res.status(403).json({ error: 'Not authorised for this branch.' });
    }
    if (!['waiting', 'checked_in', 'serving'].includes(booking.status)) {
      return res.status(400).json({ error: `Cannot reassign counter for booking in status "${booking.status}".` });
    }

    const targetCounter = store
      .getState()
      .counters.find((c) => c.id === counterId && c.branchId === booking.branchId && c.status !== 'closed');
    if (!targetCounter) {
      return res.status(404).json({ error: 'Target counter not found or closed.' });
    }

    await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      const prevCounterName = booking.counterName;
      if (booking.status === 'serving') {
        const oldCtr = store.getState().counters.find((c) => c.currentTokenId === booking.id);
        if (oldCtr && oldCtr.id !== targetCounter.id) {
          oldCtr.currentTokenId = null;
          oldCtr.currentTokenNumber = null;
        }
        targetCounter.currentTokenId = booking.id;
        targetCounter.currentTokenNumber = booking.tokenNumber;
      }

      booking.counterId = targetCounter.id;
      booking.counterName = targetCounter.name;
      booking.updatedAt = now;
      booking.auditTrail.push({
        at: now,
        actor: req.user!.fullName,
        action: 'counter.reassigned',
        detail: `Counter changed from ${prevCounterName} to ${targetCounter.name}${reason ? ` (${reason.trim().slice(0, 120)})` : ''}.`,
      });
      store.recalculateBranchQueue(booking.branchId);
      store.createNotification(
        booking.userId,
        'counter_assigned',
        `Counter Assigned: ${targetCounter.name}`,
        `Token ${booking.tokenNumber} at ${booking.branchName} is now assigned to ${targetCounter.name}.`,
        booking.id
      );
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'counter.reassigned',
        targetType: 'booking',
        targetId: booking.id,
        summary: `Reassigned token ${booking.tokenNumber} to ${targetCounter.name}.`,
      });
    });

    broadcastBranchSnapshot(booking.branchId);
    res.json({ booking, message: `Assigned ${booking.tokenNumber} to ${targetCounter.name}.` });
  });

  router.post('/staff/queue/:bookingId/requeue-missed', staffGuard, async (req: AuthRequest, res) => {
    const booking = store.getState().bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    if (!authBranches.some((b) => b.id === booking.branchId)) {
      return res.status(403).json({ error: 'Not authorised for this branch.' });
    }
    if (booking.status !== 'missed') {
      return res.status(400).json({ error: 'Only missed appointments can be recalled into the active queue.' });
    }

    const org = store.getState().organisations.find((o) => o.id === booking.organisationId);
    const maxRecalls = Math.max(1, org?.queueRules.maxRecallAttempts ?? 2);
    if (booking.recallCount > maxRecalls) {
      return res.status(400).json({
        error: `Recall limit (${maxRecalls}) exceeded for token ${booking.tokenNumber}. Please issue a new token.`,
      });
    }

    await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      booking.status = 'checked_in';
      booking.checkedInAt = now;
      booking.updatedAt = now;
      const suggestion = store.suggestOptimalCounter(booking.branchId, booking.serviceId);
      if (suggestion.recommendedCounterId) {
        booking.counterId = suggestion.recommendedCounterId;
        booking.counterName = suggestion.recommendedCounterName;
      }
      booking.auditTrail.push({
        at: now,
        actor: req.user!.fullName,
        action: 'booking.requeued',
        detail: `Missed appointment recalled and re-inserted into active queue at ${booking.counterName} (attempt #${booking.recallCount}).`,
      });
      store.recalculateBranchQueue(booking.branchId);
      store.createNotification(
        booking.userId,
        'rescheduled',
        `Token ${booking.tokenNumber} Recalled to Queue`,
        `Your missed appointment at ${booking.branchName} was re-queued at position #${booking.queuePosition} (${booking.counterName}).`,
        booking.id
      );
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'booking.requeued',
        targetType: 'booking',
        targetId: booking.id,
        summary: `Re-queued missed token ${booking.tokenNumber} at ${booking.branchName}.`,
      });
    });

    broadcastBranchSnapshot(booking.branchId);
    res.json({ booking, message: `Token ${booking.tokenNumber} re-inserted into live queue.` });
  });

  router.post('/staff/branch/:branchId/delay', staffGuard, async (req: AuthRequest, res) => {
    const { delayMinutes, message } = req.body as { delayMinutes?: number; message?: string };
    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    const branch = authBranches.find((b) => b.id === req.params.branchId);
    if (!branch) return res.status(403).json({ error: 'Not authorised for this branch.' });

    const mins = Math.max(5, Math.min(180, Math.round(Number(delayMinutes) || 15)));
    const note = (message || `Queue experiencing an estimated ${mins}-minute delay. Thank you for your patience.`).trim().slice(0, 280);

    let notifiedCount = 0;
    await store.withAtomicLock(() => {
      branch.announcement = note;
      const waiting = store
        .getState()
        .bookings.filter((b) => b.branchId === branch.id && (b.status === 'waiting' || b.status === 'checked_in'));
      for (const b of waiting) {
        b.estimatedWaitMinutes = Math.max(1, b.estimatedWaitMinutes + mins);
        if (b.waitPrediction) {
          b.waitPrediction.estimatedMinutes = b.estimatedWaitMinutes;
          b.waitPrediction.factorsSummary = `${b.waitPrediction.factorsSummary} (+${mins}m delay advisory)`;
        }
        if (b.userId !== 'walkin') {
          store.createNotification(
            b.userId,
            'delay',
            `Queue Delay Notice (~${mins} min)`,
            `${branch.name}: ${note} Updated est. wait for ${b.tokenNumber}: ~${b.estimatedWaitMinutes} min.`,
            b.id
          );
          notifiedCount += 1;
        }
      }
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'branch.delay_notified',
        targetType: 'branch',
        targetId: branch.id,
        summary: `Broadcasted ${mins}-minute delay notice to ${notifiedCount} waiting customer(s) at ${branch.name}.`,
      });
    });

    broadcastBranchSnapshot(branch.id);
    res.json({ notifiedCount, announcement: branch.announcement });
  });

  router.post('/staff/queue/call-next', staffGuard, async (req: AuthRequest, res) => {
    const { branchId, counterId } = req.body as { branchId?: string; counterId?: string };
    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    const branch = authBranches.find((b) => b.id === branchId);
    if (!branch) return res.status(403).json({ error: 'Not authorised for this branch.' });

    const counter = store.getState().counters.find((c) => c.id === counterId && c.branchId === branch.id);
    if (!counter) return res.status(404).json({ error: 'Counter not found.' });
    if (counter.status !== 'active') return res.status(400).json({ error: 'Counter must be active to call the next token.' });

    const result = await store.withAtomicLock(() => {
      // Complete any previous token still marked serving on this counter
      if (counter.currentTokenId) {
        const prev = store.getState().bookings.find((b) => b.id === counter.currentTokenId);
        if (prev && prev.status === 'serving') {
          const now = new Date().toISOString();
          prev.status = 'completed';
          prev.completedAt = now;
          prev.updatedAt = now;
          if (prev.servingStartedAt) {
            prev.actualServiceMinutes = Math.max(
              1,
              Math.round((Date.now() - new Date(prev.servingStartedAt).getTime()) / 60000)
            );
          }
          prev.auditTrail.push({ at: now, actor: req.user!.fullName, action: 'booking.completed', detail: `Completed at ${counter.name}.` });
          store.createNotification(
            prev.userId,
            'completed',
            `Service Completed (${prev.tokenNumber})`,
            `Thank you for visiting ${prev.organisationName}. You may now submit feedback in your dashboard.`,
            prev.id
          );
        }
      }

      const ordered = store.getOrderedWaitingQueue(branch.id);
      const nextToken = ordered.find((b) => counter.serviceIds.length === 0 || counter.serviceIds.includes(b.serviceId));
      if (!nextToken) {
        counter.currentTokenId = null;
        counter.currentTokenNumber = null;
        store.recalculateBranchQueue(branch.id);
        return null;
      }

      const now = new Date().toISOString();
      nextToken.status = 'serving';
      nextToken.counterId = counter.id;
      nextToken.counterName = counter.name;
      nextToken.servingStartedAt = now;
      nextToken.actualWaitMinutes = Math.max(
        0,
        Math.round((Date.now() - new Date(nextToken.createdAt).getTime()) / 60000)
      );
      nextToken.queuePosition = 0;
      nextToken.estimatedWaitMinutes = 0;
      nextToken.updatedAt = now;
      nextToken.auditTrail.push({
        at: now,
        actor: req.user!.fullName,
        action: 'booking.serving',
        detail: `Called to ${counter.name}.`,
      });

      counter.currentTokenId = nextToken.id;
      counter.currentTokenNumber = nextToken.tokenNumber;

      store.recalculateBranchQueue(branch.id);
      store.createNotification(
        nextToken.userId,
        'counter_assigned',
        `Counter Assigned — Now Serving ${nextToken.tokenNumber}`,
        `Please proceed immediately to ${counter.name} at ${branch.name}.`,
        nextToken.id
      );
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'queue.call_next',
        targetType: 'booking',
        targetId: nextToken.id,
        summary: `Called token ${nextToken.tokenNumber} at ${counter.name}.`,
      });

      return nextToken;
    });

    broadcastBranchSnapshot(branch.id);
    res.json({ calledToken: result, message: result ? `Now serving ${result.tokenNumber}` : 'No waiting tokens for this counter.' });
  });

  router.post('/staff/queue/:bookingId/status', staffGuard, async (req: AuthRequest, res) => {
    const { status, verifySenior } = req.body as {
      status?: 'serving' | 'completed' | 'missed' | 'waiting';
      verifySenior?: boolean;
    };
    const booking = store.getState().bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    if (!authBranches.some((b) => b.id === booking.branchId)) {
      return res.status(403).json({ error: 'Not authorised for this branch.' });
    }

    await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      if (typeof verifySenior === 'boolean') {
        booking.seniorVerifiedByStaff = verifySenior;
        if (!verifySenior && booking.isSeniorPriority) {
          booking.isSeniorPriority = false;
        }
        booking.auditTrail.push({
          at: now,
          actor: req.user!.fullName,
          action: 'senior.verification',
          detail: verifySenior ? 'Senior citizen eligibility verified by staff.' : 'Senior priority revoked by staff.',
        });
      }

      if (status) {
        booking.status = status;
        booking.updatedAt = now;
        if (status === 'completed') {
          booking.completedAt = now;
          booking.actualServiceMinutes = booking.servingStartedAt
            ? Math.max(1, Math.round((Date.now() - new Date(booking.servingStartedAt).getTime()) / 60000))
            : 8;
          const ctr = store.getState().counters.find((c) => c.currentTokenId === booking.id);
          if (ctr) {
            ctr.currentTokenId = null;
            ctr.currentTokenNumber = null;
          }
          store.createNotification(
            booking.userId,
            'completed',
            `Visit Completed (${booking.tokenNumber})`,
            `Your service at ${booking.organisationName} is complete. Share your feedback anytime.`,
            booking.id
          );
        } else if (status === 'missed') {
          booking.recallCount += 1;
          const ctr = store.getState().counters.find((c) => c.currentTokenId === booking.id);
          if (ctr) {
            ctr.currentTokenId = null;
            ctr.currentTokenNumber = null;
          }
          store.createNotification(
            booking.userId,
            'delay',
            `Missed Call (${booking.tokenNumber})`,
            `Token ${booking.tokenNumber} was marked no-show at ${booking.branchName}. Please contact reception or rebook.`,
            booking.id
          );
        } else if (status === 'serving') {
          booking.servingStartedAt = now;
          const ctr = store.getState().counters.find((c) => c.id === booking.counterId);
          if (ctr) {
            ctr.currentTokenId = booking.id;
            ctr.currentTokenNumber = booking.tokenNumber;
          }
        }
        booking.auditTrail.push({
          at: now,
          actor: req.user!.fullName,
          action: `booking.${status}`,
          detail: `Status updated to ${status} by staff.`,
        });
      }
      store.recalculateBranchQueue(booking.branchId);
    });

    broadcastBranchSnapshot(booking.branchId);
    res.json({ booking });
  });

  router.post('/staff/queue/walk-in', staffGuard, async (req: AuthRequest, res) => {
    const { branchId, serviceId, counterId, visitorName, isSeniorPriority } = req.body as {
      branchId?: string;
      serviceId?: string;
      counterId?: string;
      visitorName?: string;
      isSeniorPriority?: boolean;
    };
    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    const branch = authBranches.find((b) => b.id === branchId);
    if (!branch) return res.status(403).json({ error: 'Not authorised for this branch.' });
    if (!serviceId) return res.status(400).json({ error: 'Service is required.' });

    try {
      const booking = await store.createAtomicBooking({
        userId: 'walkin',
        customerName: visitorName?.trim() || 'Walk-in Customer',
        beneficiaryName: visitorName?.trim() || 'Walk-in Customer',
        beneficiaryRelation: 'Self',
        organisationId: branch.organisationId,
        branchId: branch.id,
        serviceId,
        counterId,
        bookingDate: new Date().toISOString().slice(0, 10),
        timeSlot: 'Walk-in Desk',
        source: 'walk_in',
        isSeniorPriority: Boolean(isSeniorPriority),
      });
      const qrDataUrl = await generateQrDataUrl(booking);
      broadcastBranchSnapshot(branch.id);
      res.status(201).json({ booking, qrDataUrl });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add walk-in token.' });
    }
  });

  router.post('/staff/counter/:counterId/toggle', staffGuard, async (req: AuthRequest, res) => {
    const { status } = req.body as { status?: 'active' | 'paused' | 'closed' };
    const counter = store.getState().counters.find((c) => c.id === req.params.counterId);
    if (!counter) return res.status(404).json({ error: 'Counter not found.' });
    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    if (!authBranches.some((b) => b.id === counter.branchId)) {
      return res.status(403).json({ error: 'Not authorised for this counter.' });
    }
    await store.withAtomicLock(() => {
      counter.status = status ?? (counter.status === 'active' ? 'paused' : 'active');
      store.recalculateBranchQueue(counter.branchId);
    });
    broadcastBranchSnapshot(counter.branchId);
    res.json({ counter });
  });

  router.post('/staff/qr-verify', staffGuard, async (req: AuthRequest, res) => {
    const { qrPayload, bookingCode, tokenNumber, branchId, checkIn } = req.body as {
      qrPayload?: string;
      bookingCode?: string;
      tokenNumber?: string;
      branchId?: string;
      checkIn?: boolean;
    };

    const authBranches = getAuthorizedBranchesForStaff(req.user!);
    let booking: QueueBooking | undefined;

    if (qrPayload) {
      try {
        const parsed = JSON.parse(qrPayload) as { bid?: string; qrid?: string; sig?: string };
        if (!parsed.bid || !parsed.qrid || !parsed.sig) {
          return res.status(400).json({ valid: false, error: 'Malformed QR token payload.' });
        }
        booking = store.getState().bookings.find((b) => b.id === parsed.bid && b.qrVerificationId === parsed.qrid);
        if (!booking) {
          return res.status(404).json({ valid: false, error: 'Token record not found.' });
        }
        if (!verifyQrSignature(booking.id, booking.qrVerificationId, booking.branchId, parsed.sig)) {
          return res.status(400).json({ valid: false, error: 'QR signature verification failed (tampered token).' });
        }
      } catch {
        return res.status(400).json({ valid: false, error: 'Unable to parse QR payload JSON.' });
      }
    } else if (bookingCode || tokenNumber) {
      const code = (bookingCode || tokenNumber || '').trim().toUpperCase();
      booking = store
        .getState()
        .bookings.find(
          (b) =>
            (b.bookingCode.toUpperCase() === code || b.tokenNumber.toUpperCase() === code) &&
            (!branchId || b.branchId === branchId)
        );
      if (!booking) return res.status(404).json({ valid: false, error: 'No matching token or booking code found.' });
    } else {
      return res.status(400).json({ valid: false, error: 'Provide QR payload, booking code, or token number.' });
    }

    if (!authBranches.some((b) => b.id === booking.branchId)) {
      return res.status(403).json({ valid: false, error: 'This token belongs to another branch or organisation.' });
    }
    if (['completed', 'cancelled', 'missed'].includes(booking.status)) {
      return res.status(400).json({
        valid: false,
        error: `Token ${booking.tokenNumber} cannot be reused (current status: ${booking.status}).`,
        booking,
      });
    }

    if (checkIn !== false && booking.status === 'waiting') {
      await store.withAtomicLock(() => {
        const now = new Date().toISOString();
        booking!.status = 'checked_in';
        booking!.checkedInAt = now;
        booking!.updatedAt = now;
        booking!.auditTrail.push({
          at: now,
          actor: req.user!.fullName,
          action: 'qr.checked_in',
          detail: 'Verified QR code and checked in at reception.',
        });
        store.addAuditLog({
          actorId: req.user!.id,
          actorName: req.user!.fullName,
          actorRole: req.user!.role,
          action: 'qr.verified',
          targetType: 'booking',
          targetId: booking!.id,
          summary: `Verified QR token ${booking!.tokenNumber} at ${booking!.branchName}.`,
        });
      });
      broadcastBranchSnapshot(booking.branchId);
    }

    res.json({ valid: true, booking, message: `Token ${booking.tokenNumber} verified successfully.` });
  });

  // =========================================================================
  // 9. ORGANISATION MANAGEMENT DASHBOARD
  // =========================================================================
  const orgGuard = requireRoles('organisation_owner', 'organisation_admin', 'platform_admin');

  function resolveOrgForUser(user: StoredUser, requestedOrgId?: string): OrganisationItem | undefined {
    if (user.role === 'platform_admin') {
      if (requestedOrgId) return store.getState().organisations.find((o) => o.id === requestedOrgId);
      return store.getState().organisations[0];
    }
    if (!user.organisationId) return undefined;
    return store.getState().organisations.find((o) => o.id === user.organisationId);
  }

  router.get('/org/overview', orgGuard, (req: AuthRequest, res) => {
    const requestedOrgId = typeof req.query.organisationId === 'string' ? req.query.organisationId : undefined;
    const org = resolveOrgForUser(req.user!, requestedOrgId);
    if (!org) return res.status(404).json({ error: 'No organisation linked to this account.' });

    const branches = store.getState().branches.filter((b) => b.organisationId === org.id);
    const services = store.getState().services.filter((s) => s.organisationId === org.id);
    const counters = store.getState().counters.filter((c) => c.organisationId === org.id);
    const staff = store
      .getState()
      .users.filter((u) => u.organisationId === org.id && ['staff_operator', 'organisation_admin', 'organisation_owner'].includes(u.role))
      .map(sanitizeUser);
    const bookings = store.getState().bookings.filter((b) => b.organisationId === org.id);
    const feedbackRaw = store.getState().feedback.filter((f) => f.organisationId === org.id);

    // Strictly anonymize feedback for organisation analytics (zero customer PII: no customerName or userId)
    const anonymizedFeedback: AnonymizedFeedbackRecord[] = feedbackRaw.map((f) => ({
      id: f.id,
      branchId: f.branchId,
      branchName: f.branchName,
      serviceName: f.serviceName,
      rating: f.rating,
      serviceExperience: f.serviceExperience,
      waitTimeExperience: f.waitTimeExperience,
      comment: f.comment,
      createdAt: f.createdAt,
    }));

    const ratingDist = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: anonymizedFeedback.filter((f) => f.rating === stars).length,
    }));

    const feedbackSummary: FeedbackAnalyticsSummary = {
      totalResponses: anonymizedFeedback.length,
      averageRating: anonymizedFeedback.length
        ? Math.round((anonymizedFeedback.reduce((s, f) => s + f.rating, 0) / anonymizedFeedback.length) * 10) / 10
        : null,
      averageServiceExperience: anonymizedFeedback.length
        ? Math.round((anonymizedFeedback.reduce((s, f) => s + f.serviceExperience, 0) / anonymizedFeedback.length) * 10) / 10
        : null,
      averageWaitTimeExperience: anonymizedFeedback.length
        ? Math.round((anonymizedFeedback.reduce((s, f) => s + f.waitTimeExperience, 0) / anonymizedFeedback.length) * 10) / 10
        : null,
      ratingDistribution: ratingDist,
      recentAnonymized: anonymizedFeedback.slice(0, 30),
    };

    const computePeriodMetrics = (subset: QueueBooking[]) => {
      const comp = subset.filter((b) => b.status === 'completed');
      const canc = subset.filter((b) => b.status === 'cancelled');
      const miss = subset.filter((b) => b.status === 'missed');
      return {
        totalTokens: subset.length,
        completed: comp.length,
        cancelled: canc.length,
        missed: miss.length,
        onlineCount: subset.filter((b) => b.source !== 'walk_in' && b.source !== 'kiosk').length,
        walkInCount: subset.filter((b) => b.source === 'walk_in' || b.source === 'kiosk').length,
        avgWaitMinutes: comp.length
          ? Math.round(comp.reduce((s, b) => s + (b.actualWaitMinutes ?? b.estimatedWaitMinutes), 0) / comp.length)
          : null,
        avgServiceMinutes: comp.length
          ? Math.round(comp.reduce((s, b) => s + (b.actualServiceMinutes ?? 10), 0) / comp.length)
          : null,
      };
    };

    const nowMs = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);
    const weekCutoff = nowMs - 7 * 86400000;
    const monthCutoff = nowMs - 30 * 86400000;

    const periodStats = {
      daily: computePeriodMetrics(bookings.filter((b) => b.bookingDate === todayStr || b.createdAt.slice(0, 10) === todayStr)),
      weekly: computePeriodMetrics(bookings.filter((b) => new Date(b.createdAt).getTime() >= weekCutoff)),
      monthly: computePeriodMetrics(bookings.filter((b) => new Date(b.createdAt).getTime() >= monthCutoff)),
    };

    // 14-day daily trend from real bookings
    const dailyTrend: { date: string; label: string; tokens: number; completed: number; avgWaitMinutes: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(nowMs - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const dayList = bookings.filter((b) => b.createdAt.slice(0, 10) === iso);
      const dayCompleted = dayList.filter((b) => b.status === 'completed');
      const avgW = dayList.length
        ? Math.round(dayList.reduce((acc, b) => acc + (b.actualWaitMinutes ?? b.estimatedWaitMinutes), 0) / dayList.length)
        : 0;
      dailyTrend.push({
        date: iso,
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        tokens: dayList.length,
        completed: dayCompleted.length,
        avgWaitMinutes: avgW,
      });
    }

    const completed = bookings.filter((b) => b.status === 'completed');
    const cancelled = bookings.filter((b) => b.status === 'cancelled');
    const missed = bookings.filter((b) => b.status === 'missed');
    const avgWait = completed.length
      ? Math.round(completed.reduce((s, b) => s + (b.actualWaitMinutes ?? b.estimatedWaitMinutes), 0) / completed.length)
      : null;
    const avgService = completed.length
      ? Math.round(completed.reduce((s, b) => s + (b.actualServiceMinutes ?? 10), 0) / completed.length)
      : null;

    // Peak hours breakdown across operating hours from actual bookings
    const hourBuckets: Record<number, number> = {};
    for (let h = 8; h <= 19; h++) hourBuckets[h] = 0;
    for (const b of bookings) {
      const slotMatch = b.timeSlot.match(/^(\d{1,2}):\d{2}/);
      const hr = slotMatch
        ? Math.min(19, Math.max(8, parseInt(slotMatch[1], 10)))
        : Math.min(19, Math.max(8, new Date(b.createdAt).getHours()));
      hourBuckets[hr] = (hourBuckets[hr] ?? 0) + 1;
    }

    const branchPerf = branches.map((br) => {
      const brBookings = bookings.filter((b) => b.branchId === br.id);
      return {
        branchId: br.id,
        branchName: br.name,
        city: br.city,
        totalTokens: brBookings.length,
        completed: brBookings.filter((b) => b.status === 'completed').length,
        waiting: brBookings.filter((b) => b.status === 'waiting' || b.status === 'checked_in').length,
      };
    });

    const serviceDemand = services.map((srv) => {
      const srvBookings = bookings.filter((b) => b.serviceId === srv.id);
      const srvComp = srvBookings.filter((b) => b.status === 'completed');
      return {
        serviceId: srv.id,
        serviceName: srv.name,
        prefix: srv.prefix,
        totalTokens: srvBookings.length,
        completed: srvComp.length,
        avgWaitMinutes: srvBookings.length
          ? Math.round(srvBookings.reduce((acc, b) => acc + (b.actualWaitMinutes ?? b.estimatedWaitMinutes), 0) / srvBookings.length)
          : 0,
        avgServiceMinutes: srvComp.length
          ? Math.round(srvComp.reduce((acc, b) => acc + (b.actualServiceMinutes ?? srv.avgDurationMinutes), 0) / srvComp.length)
          : srv.avgDurationMinutes,
      };
    });

    const counterPerf = counters.map((ctr) => {
      const ctrBookings = bookings.filter((b) => b.counterId === ctr.id);
      const ctrComp = ctrBookings.filter((b) => b.status === 'completed');
      return {
        counterId: ctr.id,
        counterName: ctr.name,
        status: ctr.status,
        served: ctrComp.length,
        waitingAssigned: ctrBookings.filter((b) => b.status === 'waiting' || b.status === 'checked_in').length,
        avgServiceMinutes: ctrComp.length
          ? Math.round(ctrComp.reduce((acc, b) => acc + (b.actualServiceMinutes ?? 10), 0) / ctrComp.length)
          : null,
      };
    });

    const heatmaps = branches
      .map((br) => store.computeBranchHeatmap(br.id))
      .filter((h): h is NonNullable<typeof h> => Boolean(h));

    res.json({
      organisation: org,
      allOrganisations: req.user!.role === 'platform_admin' ? store.getState().organisations : [org],
      branches,
      services,
      counters,
      staff,
      bookings: bookings.slice(-100).reverse(),
      feedback: anonymizedFeedback,
      feedbackSummary,
      heatmaps,
      analytics: {
        totalTokens: bookings.length,
        completedCount: completed.length,
        cancelledCount: cancelled.length,
        missedCount: missed.length,
        activeCount: bookings.filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status)).length,
        avgWaitMinutes: avgWait,
        avgServiceMinutes: avgService,
        periodStats,
        dailyTrend,
        serviceDemand,
        peakHours: Object.entries(hourBuckets).map(([hour, count]) => ({
          hour: `${String(hour).padStart(2, '0')}:00`,
          count,
        })),
        branchPerformance: branchPerf,
        counterPerformance: counterPerf,
      },
    });
  });

  router.get('/org/heatmap', orgGuard, (req: AuthRequest, res) => {
    const requestedOrgId = typeof req.query.organisationId === 'string' ? req.query.organisationId : undefined;
    const org = resolveOrgForUser(req.user!, requestedOrgId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const branches = store.getState().branches.filter((b) => b.organisationId === org.id);
    const heatmaps = branches
      .map((br) => store.computeBranchHeatmap(br.id))
      .filter((h): h is NonNullable<typeof h> => Boolean(h));
    res.json({ organisationId: org.id, heatmaps });
  });

  router.post('/org/branches', orgGuard, async (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, req.body.organisationId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const { name, country, state, district, city, locality, address, announcement, lat, lng } = req.body as Partial<BranchItem>;
    if (!name?.trim() || !state || !district || !city || !locality || !address?.trim()) {
      return res.status(400).json({ error: 'Branch name, state, district, city, locality, and full address are required.' });
    }

    const branch: BranchItem = {
      id: `br-${crypto.randomBytes(5).toString('hex')}`,
      organisationId: org.id,
      name: name.trim(),
      country: country || 'India',
      state,
      district,
      city,
      locality,
      address: address.trim(),
      lat: typeof lat === 'number' ? lat : undefined,
      lng: typeof lng === 'number' ? lng : undefined,
      announcement: announcement?.trim() || 'Welcome. Please track your digital token on screen.',
      operatingHours: [
        { day: 'Mon', open: '09:00', close: '18:00', closed: false },
        { day: 'Tue', open: '09:00', close: '18:00', closed: false },
        { day: 'Wed', open: '09:00', close: '18:00', closed: false },
        { day: 'Thu', open: '09:00', close: '18:00', closed: false },
        { day: 'Fri', open: '09:00', close: '18:00', closed: false },
        { day: 'Sat', open: '09:30', close: '14:30', closed: false },
        { day: 'Sun', open: '00:00', close: '00:00', closed: true },
      ],
      holidays: [],
      queuePaused: false,
      active: true,
    };

    await store.withAtomicLock(() => {
      store.getState().branches.push(branch);
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'branch.created',
        targetType: 'branch',
        targetId: branch.id,
        summary: `Created branch "${branch.name}" (${branch.city}, ${branch.state}) under ${org.name}.`,
      });
    });

    res.status(201).json({ branch });
  });

  router.patch('/org/branches/:id', orgGuard, async (req: AuthRequest, res) => {
    const branch = store.getState().branches.find((b) => b.id === req.params.id);
    if (!branch) return res.status(404).json({ error: 'Branch not found.' });
    if (req.user!.role !== 'platform_admin' && req.user!.organisationId !== branch.organisationId) {
      return res.status(403).json({ error: 'Not authorised to edit this branch.' });
    }
    const { name, address, announcement, queuePaused, active, holidays } = req.body as Partial<BranchItem>;
    await store.withAtomicLock(() => {
      if (typeof name === 'string' && name.trim()) branch.name = name.trim();
      if (typeof address === 'string' && address.trim()) branch.address = address.trim();
      if (typeof announcement === 'string') branch.announcement = announcement.trim();
      if (typeof queuePaused === 'boolean') branch.queuePaused = queuePaused;
      if (typeof active === 'boolean') branch.active = active;
      if (Array.isArray(holidays)) branch.holidays = holidays;
    });
    broadcastBranchSnapshot(branch.id);
    res.json({ branch });
  });

  router.post('/org/services', orgGuard, async (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, req.body.organisationId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const { branchId, name, description, prefix, avgDurationMinutes, dailyLimit, priorityEligible, documents } =
      req.body as Partial<ServiceItem>;
    const branch = store.getState().branches.find((b) => b.id === branchId && b.organisationId === org.id);
    if (!branch) return res.status(400).json({ error: 'Valid branch is required.' });
    if (!name?.trim()) return res.status(400).json({ error: 'Service name is required.' });

    const service: ServiceItem = {
      id: `srv-${crypto.randomBytes(5).toString('hex')}`,
      organisationId: org.id,
      branchId: branch.id,
      name: name.trim(),
      description: description?.trim() || '',
      prefix: (prefix?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'TOK'),
      avgDurationMinutes: Math.max(2, Number(avgDurationMinutes) || 10),
      dailyLimit: Math.max(1, Number(dailyLimit) || 100),
      priorityEligible: priorityEligible !== false,
      active: true,
      operatingHoursLabel: '09:00 – 18:00',
      documents: Array.isArray(documents) ? documents : [],
    };

    await store.withAtomicLock(() => {
      store.getState().services.push(service);
    });
    res.status(201).json({ service });
  });

  router.post('/org/counters', orgGuard, async (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, req.body.organisationId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const { branchId, name, serviceIds, assignedStaffId } = req.body as Partial<CounterItem>;
    const branch = store.getState().branches.find((b) => b.id === branchId && b.organisationId === org.id);
    if (!branch || !name?.trim()) return res.status(400).json({ error: 'Valid branch and counter name are required.' });

    const assignedStaff = assignedStaffId ? store.getState().users.find((u) => u.id === assignedStaffId) : undefined;
    const counter: CounterItem = {
      id: `ctr-${crypto.randomBytes(5).toString('hex')}`,
      organisationId: org.id,
      branchId: branch.id,
      name: name.trim(),
      serviceIds: Array.isArray(serviceIds) ? serviceIds : [],
      status: 'active',
      assignedStaffId: assignedStaff?.id,
      assignedStaffName: assignedStaff?.fullName,
      currentTokenId: null,
      currentTokenNumber: null,
    };

    await store.withAtomicLock(() => {
      store.getState().counters.push(counter);
    });
    broadcastBranchSnapshot(branch.id);
    res.status(201).json({ counter });
  });

  router.post('/org/staff', orgGuard, async (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, req.body.organisationId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const { fullName, email, password, branchId, counterIds, role } = req.body as {
      fullName?: string;
      email?: string;
      password?: string;
      branchId?: string;
      counterIds?: string[];
      role?: 'staff_operator' | 'organisation_admin';
    };

    if (!fullName?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({ error: 'Staff name, valid email, and password (min 8 chars) are required.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    if (store.getState().users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return res.status(409).json({ error: 'A user with this email already exists.' });
    }

    const now = new Date().toISOString();
    const staffUser: StoredUser = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      email: cleanEmail,
      fullName: fullName.trim(),
      phone: '',
      role: role === 'organisation_admin' ? 'organisation_admin' : 'staff_operator',
      emailVerified: true,
      isSeniorCitizen: false,
      language: 'en',
      easyAccessMode: false,
      organisationId: org.id,
      assignedBranchId: branchId,
      assignedCounterIds: Array.isArray(counterIds) ? counterIds : [],
      passwordHash: hashPassword(password),
      notificationPrefs: { inApp: true, browser: true, push: false, email: false, sms: false },
      createdAt: now,
      updatedAt: now,
    };

    await store.withAtomicLock(() => {
      store.getState().users.push(staffUser);
      if (Array.isArray(counterIds)) {
        for (const cid of counterIds) {
          const ctr = store.getState().counters.find((c) => c.id === cid && c.organisationId === org.id);
          if (ctr) {
            ctr.assignedStaffId = staffUser.id;
            ctr.assignedStaffName = staffUser.fullName;
          }
        }
      }
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'staff.assigned',
        targetType: 'user',
        targetId: staffUser.id,
        summary: `Assigned ${staffUser.fullName} (${staffUser.role}) to ${org.name}.`,
      });
    });

    res.status(201).json({ staff: sanitizeUser(staffUser) });
  });

  router.patch('/org/settings', orgGuard, async (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, req.body.organisationId);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const { queueRules, description } = req.body as Partial<OrganisationItem>;
    await store.withAtomicLock(() => {
      if (queueRules) org.queueRules = { ...org.queueRules, ...queueRules };
      if (typeof description === 'string') org.description = description.trim();
      org.updatedAt = new Date().toISOString();
    });
    res.json({ organisation: org });
  });

  router.get('/org/reports/export', orgGuard, (req: AuthRequest, res) => {
    const org = resolveOrgForUser(req.user!, typeof req.query.organisationId === 'string' ? req.query.organisationId : undefined);
    if (!org) return res.status(404).json({ error: 'Organisation not found.' });
    const format = req.query.format === 'json' ? 'json' : 'csv';
    const bookings = store.getState().bookings.filter((b) => b.organisationId === org.id);

    if (format === 'json') {
      res.setHeader('Content-Disposition', `attachment; filename="smartqueue-${org.id}-report.json"`);
      return res.json({ organisation: org.name, generatedAt: new Date().toISOString(), records: bookings });
    }

    const escapeCsv = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = 'Token,BookingCode,Branch,Service,Counter,Date,TimeSlot,Source,SeniorPriority,Status,EstWaitMin,ActualWaitMin,ActualServiceMin';
    const rows = bookings.map((b) =>
      [
        escapeCsv(b.tokenNumber),
        escapeCsv(b.bookingCode),
        escapeCsv(b.branchName),
        escapeCsv(b.serviceName),
        escapeCsv(b.counterName),
        b.bookingDate,
        escapeCsv(b.timeSlot),
        b.source,
        b.isSeniorPriority ? 'Yes' : 'No',
        b.status,
        b.estimatedWaitMinutes,
        b.actualWaitMinutes ?? '',
        b.actualServiceMinutes ?? '',
      ].join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="smartqueue-${org.id}-report.csv"`);
    res.send([header, ...rows].join('\n'));
  });

  // =========================================================================
  // 10. PLATFORM ADMINISTRATOR DASHBOARD
  // =========================================================================
  const adminGuard = requireRoles('platform_admin');

  router.get('/admin/overview', adminGuard, (_req, res) => {
    const state = store.getState();
    const totalBookings = state.bookings.length;
    const activeQueues = state.bookings.filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status)).length;
    const completedBookings = state.bookings.filter((b) => b.status === 'completed').length;

    res.json({
      metrics: {
        totalUsers: state.users.length,
        approvedOrganisations: state.organisations.filter((o) => o.status === 'approved').length,
        pendingApplications: state.applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
        totalBranches: state.branches.length,
        totalBookings,
        activeQueues,
        completedBookings,
      },
      organisations: state.organisations,
      applications: state.applications,
      users: state.users.map(sanitizeUser),
      categories: state.categories,
      countries: state.countries,
      languages: SUPPORTED_LANGUAGES,
      languageOverrides: state.languageOverrides,
      feedback: state.feedback,
      auditLogs: state.auditLogs,
      systemSettings: state.systemSettings,
      activeBookings: state.bookings.filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status)),
    });
  });

  router.post('/admin/applications/:id/review', adminGuard, async (req: AuthRequest, res) => {
    const { decision, reviewNote } = req.body as {
      decision?: 'approved' | 'rejected' | 'under_review';
      reviewNote?: string;
    };
    const app = store.getState().applications.find((a) => a.id === req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found.' });
    if (!decision || !['approved', 'rejected', 'under_review'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid review decision.' });
    }

    const created = await store.withAtomicLock(() => {
      const now = new Date().toISOString();
      app.status = decision;
      app.reviewNote = reviewNote?.trim() || '';
      app.updatedAt = now;

      let org: OrganisationItem | undefined;
      if (decision === 'approved') {
        const orgId = `org-${crypto.randomBytes(5).toString('hex')}`;
        const branchId = `br-${crypto.randomBytes(5).toString('hex')}`;
        const serviceId = `srv-${crypto.randomBytes(5).toString('hex')}`;
        const counterId = `ctr-${crypto.randomBytes(5).toString('hex')}`;

        const imgByCategory =
          app.category === 'Banks'
            ? '/src/assets/images/org_bank_branch_1795900507238.jpg'
            : app.category === 'Government Offices'
              ? '/src/assets/images/org_civic_centre_1795900507812.jpg'
              : '/src/assets/images/org_hospital_facility_1795900506582.jpg';

        org = {
          id: orgId,
          name: app.organisationName,
          category: app.category,
          ownerId: app.applicantUserId || req.user!.id,
          ownerName: app.ownerName,
          officialEmail: app.officialEmail,
          contactNumber: app.contactNumber,
          description: app.description,
          imageUrl: imgByCategory,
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
        };
        store.getState().organisations.unshift(org);

        store.getState().branches.push({
          id: branchId,
          organisationId: orgId,
          name: `${app.locality} Main Branch`,
          country: app.country,
          state: app.state,
          district: app.district,
          city: app.city,
          locality: app.locality,
          address: app.address,
          lat: app.lat,
          lng: app.lng,
          announcement: 'Welcome! Track your live queue status on your phone.',
          operatingHours: [
            { day: 'Mon', open: '09:00', close: '18:00', closed: false },
            { day: 'Tue', open: '09:00', close: '18:00', closed: false },
            { day: 'Wed', open: '09:00', close: '18:00', closed: false },
            { day: 'Thu', open: '09:00', close: '18:00', closed: false },
            { day: 'Fri', open: '09:00', close: '18:00', closed: false },
            { day: 'Sat', open: '09:30', close: '14:30', closed: false },
            { day: 'Sun', open: '00:00', close: '00:00', closed: true },
          ],
          holidays: [],
          queuePaused: false,
          active: true,
        });

        store.getState().services.push({
          id: serviceId,
          organisationId: orgId,
          branchId,
          name: 'General Service Desk',
          description: 'Primary queue service counter.',
          prefix: 'GEN',
          avgDurationMinutes: 10,
          dailyLimit: 120,
          priorityEligible: true,
          active: true,
          operatingHoursLabel: '09:00 – 18:00',
          documents: [
            { id: `doc-${serviceId}-1`, name: 'Valid Photo Identification', required: true, instructions: 'Carry original photo ID.' },
          ],
        });

        store.getState().counters.push({
          id: counterId,
          organisationId: orgId,
          branchId,
          name: 'Counter 1 — Main Desk',
          serviceIds: [serviceId],
          status: 'active',
          currentTokenId: null,
          currentTokenNumber: null,
        });

        // Promote applicant user to organisation_owner if they have an account
        if (app.applicantUserId) {
          const applicant = store.getState().users.find((u) => u.id === app.applicantUserId);
          if (applicant && applicant.role === 'customer') {
            applicant.role = 'organisation_owner';
            applicant.organisationId = orgId;
            applicant.updatedAt = now;
          }
          store.createNotification(
            app.applicantUserId,
            'booking_confirmed',
            `Organisation Approved: ${app.organisationName}`,
            'Your organisation application has been verified and is now live for public discovery and multi-branch management.'
          );
        }
      }

      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: `application.${decision}`,
        targetType: 'organisation_application',
        targetId: app.id,
        summary: `Marked application "${app.organisationName}" as ${decision}.`,
      });
      return { application: app, organisation: org };
    });

    res.json(created);
  });

  router.patch('/admin/organisations/:id/status', adminGuard, async (req: AuthRequest, res) => {
    const { status } = req.body as { status?: OrganisationItem['status'] };
    const org = store.getState().organisations.find((o) => o.id === req.params.id);
    if (!org || !status) return res.status(404).json({ error: 'Organisation or status missing.' });
    await store.withAtomicLock(() => {
      org.status = status;
      org.updatedAt = new Date().toISOString();
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'organisation.status_changed',
        targetType: 'organisation',
        targetId: org.id,
        summary: `Updated organisation "${org.name}" status to ${status}.`,
      });
    });
    res.json({ organisation: org });
  });

  router.patch('/admin/users/:id/role', adminGuard, async (req: AuthRequest, res) => {
    const { role, organisationId, assignedBranchId } = req.body as {
      role?: UserRole;
      organisationId?: string;
      assignedBranchId?: string;
    };
    const user = store.getState().users.find((u) => u.id === req.params.id);
    if (!user || !role) return res.status(404).json({ error: 'User or role missing.' });
    await store.withAtomicLock(() => {
      user.role = role;
      if (organisationId !== undefined) user.organisationId = organisationId || undefined;
      if (assignedBranchId !== undefined) user.assignedBranchId = assignedBranchId || undefined;
      user.updatedAt = new Date().toISOString();
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'user.role_updated',
        targetType: 'user',
        targetId: user.id,
        summary: `Updated ${user.email} role to ${role}.`,
      });
    });
    res.json({ user: sanitizeUser(user) });
  });

  router.post('/admin/regions', adminGuard, async (req: AuthRequest, res) => {
    const { countryName, stateName, stateType, districtName, cityName, localityName, lat, lng } = req.body as {
      countryName?: string;
      stateName?: string;
      stateType?: 'state' | 'union_territory';
      districtName?: string;
      cityName?: string;
      localityName?: string;
      lat?: number;
      lng?: number;
    };
    if (!countryName?.trim()) return res.status(400).json({ error: 'Country name is required.' });

    await store.withAtomicLock(() => {
      const countries = store.getState().countries;
      let country = countries.find((c) => c.name.toLowerCase() === countryName.trim().toLowerCase());
      if (!country) {
        country = {
          id: `country-${crypto.randomBytes(3).toString('hex')}`,
          code: countryName.trim().slice(0, 2).toUpperCase(),
          name: countryName.trim(),
          states: [],
        };
        countries.push(country);
      }

      if (stateName?.trim()) {
        let state = country.states.find((s) => s.name.toLowerCase() === stateName.trim().toLowerCase());
        if (!state) {
          state = {
            id: `st-${crypto.randomBytes(3).toString('hex')}`,
            name: stateName.trim(),
            type: stateType === 'union_territory' ? 'union_territory' : 'state',
            districts: [],
          };
          country.states.push(state);
        }

        if (districtName?.trim()) {
          let district = state.districts.find((d) => d.name.toLowerCase() === districtName.trim().toLowerCase());
          if (!district) {
            district = { id: `dist-${crypto.randomBytes(3).toString('hex')}`, name: districtName.trim(), cities: [] };
            state.districts.push(district);
          }

          if (cityName?.trim()) {
            let city = district.cities.find((c) => c.name.toLowerCase() === cityName.trim().toLowerCase());
            if (!city) {
              city = {
                id: `ct-${crypto.randomBytes(3).toString('hex')}`,
                name: cityName.trim(),
                lat: typeof lat === 'number' ? lat : 22.9734,
                lng: typeof lng === 'number' ? lng : 78.6569,
                localities: [],
              };
              district.cities.push(city);
            }

            if (localityName?.trim() && !city.localities.some((l) => l.name.toLowerCase() === localityName.trim().toLowerCase())) {
              city.localities.push({
                id: `loc-${crypto.randomBytes(3).toString('hex')}`,
                name: localityName.trim(),
                lat: city.lat,
                lng: city.lng,
              });
            }
          }
        }
      }
      store.addAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'region.updated',
        targetType: 'region',
        targetId: countryName.trim(),
        summary: `Added/updated region entry: ${[countryName, stateName, districtName, cityName, localityName].filter(Boolean).join(' > ')}.`,
      });
    });

    res.status(201).json({ countries: store.getState().countries });
  });

  router.post('/admin/languages', adminGuard, async (req: AuthRequest, res) => {
    const { langCode, key, value } = req.body as { langCode?: string; key?: string; value?: string };
    if (!langCode || !key || !value) return res.status(400).json({ error: 'Language code, key, and translated value are required.' });
    await store.withAtomicLock(() => {
      if (!store.getState().languageOverrides[langCode]) {
        store.getState().languageOverrides[langCode] = {};
      }
      store.getState().languageOverrides[langCode][key] = value.trim();
    });
    res.json({ languageOverrides: store.getState().languageOverrides });
  });

  router.patch('/admin/settings', adminGuard, async (req: AuthRequest, res) => {
    const { defaultNoShowGraceMinutes, allowPublicRegistration, maintenanceMode } = req.body as {
      defaultNoShowGraceMinutes?: number;
      allowPublicRegistration?: boolean;
      maintenanceMode?: boolean;
    };
    await store.withAtomicLock(() => {
      const s = store.getState().systemSettings;
      if (typeof defaultNoShowGraceMinutes === 'number') s.defaultNoShowGraceMinutes = defaultNoShowGraceMinutes;
      if (typeof allowPublicRegistration === 'boolean') s.allowPublicRegistration = allowPublicRegistration;
      if (typeof maintenanceMode === 'boolean') s.maintenanceMode = maintenanceMode;
    });
    res.json({ systemSettings: store.getState().systemSettings });
  });

  // =========================================================================
  // 11. AI ASSISTANT & VOICE BOOKING INTENT PARSER
  // =========================================================================
  router.post('/ai/assistant', aiLimiter, attachUserOptional, async (req: AuthRequest, res) => {
    const { message, history, currentPath, language } = req.body as {
      message?: string;
      history?: { role: 'user' | 'assistant'; text: string }[];
      currentPath?: string;
      language?: string;
    };
    if (!message?.trim()) return res.status(400).json({ error: 'Message is required.' });

    const activeTokensSummary = req.user
      ? store
          .getState()
          .bookings.filter((b) => b.userId === req.user!.id && ['waiting', 'checked_in', 'serving'].includes(b.status))
          .map(
            (b) =>
              `${b.tokenNumber} (${b.serviceName} at ${b.organisationName} — ${b.branchName}, counter: ${b.counterName}, status: ${b.status}, position #${b.queuePosition}, ${b.customersAhead ?? Math.max(0, b.queuePosition - 1)} ahead, est. wait ${b.estimatedWaitMinutes} min)`
          )
      : [];

    const approvedOrgs = store.getState().organisations.filter((o) => o.status === 'approved');
    const availableOrganisationsSummary = approvedOrgs.map((o) => {
      const cities = [...new Set(store.getState().branches.filter((b) => b.organisationId === o.id).map((b) => b.city))];
      return `${o.name} (${o.category}) in ${cities.join(', ')}`;
    });

    const organisationsDetail: AssistantOrganisationDetail[] = [];
    for (const org of approvedOrgs) {
      const orgBranches = store.getState().branches.filter((b) => b.organisationId === org.id && b.active);
      for (const br of orgBranches) {
        const brServices = store.getState().services.filter((s) => s.branchId === br.id && s.active);
        const crowd = store.computeBranchCrowdPrediction(br.id);
        const heatmap = store.computeBranchHeatmap(br.id);
        organisationsDetail.push({
          organisationName: org.name,
          category: org.category,
          branchName: br.name,
          city: br.city,
          waitingCount: crowd.waitingCount,
          estimatedWaitMinutes: crowd.estimatedWaitMinutes,
          quietSlots: heatmap?.recommendedQuietHours ?? [],
          services: brServices.map((s) => ({
            name: s.name,
            avgDurationMinutes: s.avgDurationMinutes,
            requiredDocuments: s.documents.filter((d) => d.required).map((d) => d.name),
          })),
        });
      }
    }

    try {
      const result = await askQueueLessAssistant({
        message: message.trim().slice(0, 600),
        history: Array.isArray(history) ? history : [],
        currentPath: currentPath || '/',
        language: language || req.user?.language || 'en',
        userRole: req.user?.role || 'guest',
        userName: req.user?.fullName,
        activeTokensSummary,
        availableOrganisationsSummary,
        organisationsDetail,
      });

      res.json(result);
    } catch (err) {
      console.warn('[SmartQueue][AI] Assistant handler fallback triggered:', err instanceof Error ? err.message : err);
      res.json({
        reply:
          'SmartQueue Help is temporarily running in fallback mode. You can still discover organisations, book a digital QR token, or track live queues directly.',
        suggestedActions: [
          { label: 'Explore Organisations', path: '/organisations' },
          { label: 'Book a Token', path: '/customer/book' },
        ],
        poweredBy: 'fallback',
      });
    }
  });

  router.post('/ai/voice-parse', aiLimiter, attachUserOptional, async (req: AuthRequest, res) => {
    const { transcript, language } = req.body as { transcript?: string; language?: string };
    if (!transcript?.trim()) return res.status(400).json({ error: 'Voice transcript is required.' });

    const knownCities: string[] = [];
    for (const c of store.getState().countries) {
      for (const s of c.states) {
        for (const d of s.districts) {
          for (const ct of d.cities) knownCities.push(ct.name);
        }
      }
    }

    try {
      const intent = await parseVoiceBookingIntent(transcript.trim(), language || 'en', knownCities);

      // Find genuine matching approved organisations and branches
      const approvedOrgs = store.getState().organisations.filter((o) => o.status === 'approved');
      const matches = approvedOrgs
        .map((org) => {
          if (intent.category && org.category.toLowerCase() !== intent.category.toLowerCase()) return null;
          const branches = store.getState().branches.filter((b) => {
            if (b.organisationId !== org.id || !b.active) return false;
            if (intent.city && !b.city.toLowerCase().includes(intent.city.toLowerCase())) return false;
            return true;
          });
          if (branches.length === 0) return null;
          return {
            organisation: org,
            branches: branches.map((b) => ({
              ...b,
              services: store.getState().services.filter((s) => s.branchId === b.id && s.active),
              counters: store.getState().counters.filter((c) => c.branchId === b.id && c.status !== 'closed'),
            })),
          };
        })
        .filter(Boolean);

      res.json({ intent, matches });
    } catch (err) {
      console.warn('[SmartQueue][AI] Voice parser fallback triggered:', err instanceof Error ? err.message : err);
      res.json({
        intent: {
          missingFields: ['city', 'category'],
          assistantPrompt: 'Please select your region, organisation, and service manually below to continue booking.',
          summary: 'Voice parsing temporarily unavailable; manual selection is ready.',
          poweredBy: 'fallback',
        },
        matches: [],
      });
    }
  });

  return router;
}
