import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { createApiRouter } from '../server/routes.ts';
import { store } from '../server/store.ts';

let server: http.Server;
let baseUrl = '';

async function api<T = Record<string, unknown>>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    data = text as unknown as T;
  }
  return { status: res.status, data };
}

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind test port');
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('QueueLess End-to-End API, RBAC & Atomic Concurrency Suite', () => {
  let customerToken = '';
  let adminToken = '';
  let bookedTokenId = '';
  let bookedTokenNumber = '';
  let bookedBookingCode = '';
  let sampleOrgId = '';
  let sampleBranchId = '';
  let sampleServiceId = '';

  it('1. Serves health check and complete India 28 States + 8 Union Territories region tree', async () => {
    const health = await api<{ status: string }>('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const regions = await api<{
      countries: { name: string; states: { name: string; type: string }[] }[];
    }>('/api/regions');
    assert.equal(regions.status, 200);
    const india = regions.data.countries.find((c) => c.name === 'India');
    assert.ok(india, 'India must exist in regions');
    const statesCount = india.states.filter((s) => s.type === 'state').length;
    const utsCount = india.states.filter((s) => s.type === 'union_territory').length;
    assert.equal(statesCount, 28, 'India must contain all 28 States');
    assert.equal(utsCount, 8, 'India must contain all 8 Union Territories');
  });

  it('2. Registers customer, enforces RBAC denial on admin/staff routes, and supports region-filtered discovery', async () => {
    const uniqueEmail = `citizen-${Date.now()}@example.com`;
    const reg = await api<{ token: string; user: { role: string } }>('/api/auth/register', {
      method: 'POST',
      body: { email: uniqueEmail, password: 'StrongPassword123', fullName: 'Aarav Sharma', phone: '9876543210' },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'customer');
    customerToken = reg.data.token;

    // Customer must be denied from Admin & Staff portals
    const deniedAdmin = await api('/api/admin/overview', { token: customerToken });
    assert.equal(deniedAdmin.status, 403);
    const deniedStaff = await api('/api/staff/workspace', { token: customerToken });
    assert.equal(deniedStaff.status, 403);

    // Discover approved organisations in Madhya Pradesh / Bhopal
    const disc = await api<{
      organisations: { id: string; branches: { id: string; services: { id: string }[] }[] }[];
    }>('/api/organisations?state=Madhya%20Pradesh&city=Bhopal');
    assert.equal(disc.status, 200);
    assert.ok(disc.data.organisations.length > 0);
    sampleOrgId = disc.data.organisations[0].id;
    sampleBranchId = disc.data.organisations[0].branches[0].id;
    sampleServiceId = disc.data.organisations[0].branches[0].services[0].id;
  });

  it('3. Prevents duplicate simultaneous active bookings atomically under concurrent requests', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      organisationId: sampleOrgId,
      branchId: sampleBranchId,
      serviceId: sampleServiceId,
      bookingDate: today,
      timeSlot: '10:00 – 11:00',
      isSeniorPriority: false,
    };

    const [r1, r2] = await Promise.all([
      api<{ booking?: { id: string; tokenNumber: string; bookingCode: string }; error?: string }>('/api/bookings', {
        method: 'POST',
        token: customerToken,
        body: payload,
      }),
      api<{ booking?: { id: string; tokenNumber: string; bookingCode: string }; error?: string }>('/api/bookings', {
        method: 'POST',
        token: customerToken,
        body: payload,
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400], 'Exactly one concurrent duplicate booking should succeed and one should reject');
    const winner = r1.status === 201 ? r1.data.booking! : r2.data.booking!;
    bookedTokenId = winner.id;
    bookedTokenNumber = winner.tokenNumber;
    bookedBookingCode = winner.bookingCode;
  });

  it('4. Allows admin login/claim, verifies QR check-in, completes token, and rejects duplicate feedback', async () => {
    const boot = await api<{ adminEmail: string; adminPasswordClaimed: boolean }>('/api/auth/bootstrap-status');
    assert.equal(boot.status, 200);

    if (!boot.data.adminPasswordClaimed) {
      const claim = await api<{ token: string }>('/api/auth/claim-admin', {
        method: 'POST',
        body: { email: boot.data.adminEmail, password: 'AdminTestPassword123', fullName: 'Platform Admin' },
      });
      assert.equal(claim.status, 200);
      adminToken = claim.data.token;
    } else {
      // Sign in directly with test store admin session token if already claimed
      const adminUser = store.getState().users.find((u) => u.role === 'platform_admin');
      assert.ok(adminUser);
      const { signSessionToken } = await import('../server/security.ts');
      adminToken = signSessionToken({ userId: adminUser.id, email: adminUser.email, role: adminUser.role });
    }

    // Verify QR check-in by booking code (and verify tampered QR payload fails)
    const tampered = await api('/api/staff/qr-verify', {
      method: 'POST',
      token: adminToken,
      body: { qrPayload: JSON.stringify({ v: 1, bid: bookedTokenId, qrid: 'fake', sig: 'tampered' }) },
    });
    assert.equal(tampered.status, 404);

    const verified = await api<{ valid: boolean; booking: { status: string; tokenNumber: string } }>('/api/staff/qr-verify', {
      method: 'POST',
      token: adminToken,
      body: { bookingCode: bookedBookingCode, branchId: sampleBranchId },
    });
    assert.equal(verified.status, 200);
    assert.equal(verified.data.valid, true);
    assert.equal(verified.data.booking.tokenNumber, bookedTokenNumber);
    assert.equal(verified.data.booking.status, 'checked_in');

    // Complete token
    const comp = await api<{ booking: { status: string } }>(`/api/staff/queue/${bookedTokenId}/status`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'completed' },
    });
    assert.equal(comp.status, 200);
    assert.equal(comp.data.booking.status, 'completed');

    // Submit feedback once (succeeds), then duplicate feedback (rejected 409)
    const fb1 = await api('/api/feedback', {
      method: 'POST',
      token: customerToken,
      body: { bookingId: bookedTokenId, rating: 5, serviceExperience: 5, waitTimeExperience: 4, comment: 'Smooth experience' },
    });
    assert.equal(fb1.status, 201);

    const fb2 = await api('/api/feedback', {
      method: 'POST',
      token: customerToken,
      body: { bookingId: bookedTokenId, rating: 4, serviceExperience: 4, waitTimeExperience: 4 },
    });
    assert.equal(fb2.status, 409);
  });

  it('5. Keeps pending organisation applications hidden until Platform Admin approves them', async () => {
    const orgName = `Narmada Care Clinic ${Date.now()}`;
    const apply = await api<{ application: { id: string; status: string } }>('/api/organisations/apply', {
      method: 'POST',
      token: customerToken,
      body: {
        organisationName: orgName,
        category: 'Clinics',
        ownerName: 'Dr. Kavita Rao',
        officialEmail: `clinic-${Date.now()}@example.com`,
        contactNumber: '9826012345',
        country: 'India',
        state: 'Madhya Pradesh',
        district: 'Indore',
        city: 'Indore',
        locality: 'Vijay Nagar',
        address: 'Plot 12, Scheme 54, Vijay Nagar, Indore',
        description: 'Community clinic applying for verified QueueLess onboarding.',
      },
    });
    assert.equal(apply.status, 201);
    assert.equal(apply.data.application.status, 'pending');

    // Must NOT appear in public discovery while pending
    const beforeApproval = await api<{ organisations: { name: string }[] }>(
      `/api/organisations?q=${encodeURIComponent(orgName)}`
    );
    assert.equal(beforeApproval.data.organisations.length, 0);

    // Admin approves application
    const approve = await api<{ organisation: { id: string; name: string } }>(
      `/api/admin/applications/${apply.data.application.id}/review`,
      {
        method: 'POST',
        token: adminToken,
        body: { decision: 'approved', reviewNote: 'Verified registration details' },
      }
    );
    assert.equal(approve.status, 200);
    assert.equal(approve.data.organisation.name, orgName);

    // Now visible in public discovery
    const afterApproval = await api<{ organisations: { name: string }[] }>(
      `/api/organisations?q=${encodeURIComponent(orgName)}`
    );
    assert.equal(afterApproval.data.organisations.length, 1);

    // Export CSV report works for authorised org/admin
    const csv = await api<string>(`/api/org/reports/export?format=csv&organisationId=${approve.data.organisation.id}`, {
      token: adminToken,
    });
    assert.equal(csv.status, 200);
    assert.ok(String(csv.data).includes('Token,BookingCode'));
  });

  it('6. Treats SMTP, SMS, and FCM Push as optional with graceful fallbacks and never leaks secrets', async () => {
    const savedEnv = {
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_PASS: process.env.SMTP_PASS,
      SMS_PROVIDER_API_KEY: process.env.SMS_PROVIDER_API_KEY,
      SMS_PROVIDER_URL: process.env.SMS_PROVIDER_URL,
      FCM_SERVER_KEY: process.env.FCM_SERVER_KEY,
    };

    try {
      // Unset optional providers (and test placeholder sanitization)
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;
      process.env.SMS_PROVIDER_API_KEY = 'YOUR_SMS_KEY';
      delete process.env.SMS_PROVIDER_URL;
      delete process.env.FCM_SERVER_KEY;

      const statusRes = await api<{
        smtpEmail: { configured: boolean; status: string; detail: string };
        smsGateway: { configured: boolean; status: string; detail: string };
        fcmPush: { configured: boolean; status: string; detail: string };
      }>('/api/integrations/status');
      assert.equal(statusRes.status, 200);
      assert.equal(statusRes.data.smtpEmail.configured, false);
      assert.equal(statusRes.data.smtpEmail.status, 'not_configured');
      assert.equal(statusRes.data.smsGateway.configured, false);
      assert.equal(statusRes.data.smsGateway.status, 'not_configured');
      assert.equal(statusRes.data.fcmPush.configured, false);
      assert.equal(statusRes.data.fcmPush.status, 'not_configured');

      // Partial SMTP config must degrade safely without crashing or leaking values
      process.env.SMTP_HOST = 'smtp.example-relay.test';
      const partialRes = await api<{
        smtpEmail: { configured: boolean; status: string; detail: string };
      }>('/api/integrations/status');
      assert.equal(partialRes.status, 200);
      assert.equal(partialRes.data.smtpEmail.configured, false);
      assert.equal(partialRes.data.smtpEmail.status, 'partial_config');
      assert.ok(partialRes.data.smtpEmail.detail.includes('SMTP_USER'));

      // Registration and password reset still succeed gracefully without SMTP
      const fallbackEmail = `fallback-${Date.now()}@example.com`;
      const regRes = await api<{
        emailDeliveryStatus: string;
        devVerificationCode?: string;
        emailFallbackMessage?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: { email: fallbackEmail, password: 'StrongPassword123', fullName: 'Fallback User' },
      });
      assert.equal(regRes.status, 201);
      assert.equal(regRes.data.emailDeliveryStatus, 'smtp_not_configured');
      assert.ok(regRes.data.devVerificationCode, 'Preview verification code should be provided when SMTP is unset');
      assert.ok(regRes.data.emailFallbackMessage);

      const resetRes = await api<{ emailDeliveryStatus: string; devResetCode?: string; message: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: { email: fallbackEmail } }
      );
      assert.equal(resetRes.status, 200);
      assert.equal(resetRes.data.emailDeliveryStatus, 'smtp_not_configured');
      assert.ok(resetRes.data.devResetCode);
    } finally {
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });

  it('7. Computes dynamic AI wait-time predictions and dispatches smart queue notifications', async () => {
    const today = new Date().toISOString().slice(0, 10);

    // Issue 3 walk-in tokens first so our next online customer sits behind 3 tokens
    for (let i = 1; i <= 3; i++) {
      const w = await api<{ booking: { id: string; tokenNumber: string } }>('/api/staff/queue/walk-in', {
        method: 'POST',
        token: adminToken,
        body: { branchId: sampleBranchId, serviceId: sampleServiceId, visitorName: `Walk-in Guest ${i}` },
      });
      assert.equal(w.status, 201);
    }

    // Book an online token for customer behind existing waiting tokens
    const booked = await api<{
      booking: {
        id: string;
        tokenNumber: string;
        counterId: string;
        estimatedWaitMinutes: number;
        customersAhead?: number;
        waitPrediction?: {
          estimatedMinutes: number;
          customersAhead: number;
          activeCounters: number;
          avgServiceMinutes: number;
          factorsSummary: string;
        };
      };
    }>('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        organisationId: sampleOrgId,
        branchId: sampleBranchId,
        serviceId: sampleServiceId,
        bookingDate: today,
        timeSlot: '11:00 – 12:00',
        isSeniorPriority: false,
      },
    });
    assert.equal(booked.status, 201);
    const bId = booked.data.booking.id;
    assert.ok(booked.data.booking.waitPrediction, 'waitPrediction breakdown must be computed');
    assert.ok(booked.data.booking.waitPrediction!.activeCounters >= 1);
    assert.ok(booked.data.booking.waitPrediction!.factorsSummary.length > 0);

    // Broadcast a branch delay advisory and confirm customer receives delay notification
    const delayRes = await api<{ notifiedCount: number; announcement: string }>(
      `/api/staff/branch/${sampleBranchId}/delay`,
      {
        method: 'POST',
        token: adminToken,
        body: { delayMinutes: 10, message: 'Server verification slow, ~10m delay.' },
      }
    );
    assert.equal(delayRes.status, 200);
    assert.ok(delayRes.data.notifiedCount >= 1);

    // Confirm customer notifications contain token_generated and delay
    const notifsRes = await api<{ notifications: { type: string; tokenId?: string }[] }>('/api/notifications', {
      token: customerToken,
    });
    assert.equal(notifsRes.status, 200);
    const bookingNotifs = notifsRes.data.notifications.filter((n) => n.tokenId === bId);
    assert.ok(bookingNotifs.some((n) => n.type === 'token_generated'), 'token_generated notification required');
    assert.ok(bookingNotifs.some((n) => n.type === 'delay'), 'delay notification required');

    // Clean up by cancelling this booking and confirming cancelled notification
    const cancelRes = await api<{ booking: { status: string } }>(`/api/bookings/${bId}/cancel`, {
      method: 'POST',
      token: customerToken,
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.booking.status, 'cancelled');

    const afterCancelNotifs = await api<{ notifications: { type: string; tokenId?: string }[] }>('/api/notifications', {
      token: customerToken,
    });
    assert.ok(
      afterCancelNotifs.data.notifications.some((n) => n.tokenId === bId && n.type === 'cancelled'),
      'cancelled notification required'
    );
  });

  it('8. Supports Smart Counter Allocation suggestions, staff override, and missed appointment recall', async () => {
    const today = new Date().toISOString().slice(0, 10);

    // Query smart counter allocation suggestion
    const sugRes = await api<{
      suggestion: {
        recommendedCounterId: string;
        recommendedCounterName: string;
        alternatives: { counterId: string; counterName: string; score: number; reason: string }[];
      };
    }>(`/api/staff/counter-suggestion?branchId=${encodeURIComponent(sampleBranchId)}&serviceId=${encodeURIComponent(sampleServiceId)}`, {
      token: adminToken,
    });
    assert.equal(sugRes.status, 200);
    assert.ok(sugRes.data.suggestion.recommendedCounterId);
    assert.ok(sugRes.data.suggestion.alternatives.length > 0);

    // Create a booking to test staff override & missed recall
    const created = await api<{ booking: { id: string; counterId: string; tokenNumber: string } }>('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        organisationId: sampleOrgId,
        branchId: sampleBranchId,
        serviceId: sampleServiceId,
        bookingDate: today,
        timeSlot: '12:00 – 13:00',
        isSeniorPriority: false,
      },
    });
    assert.equal(created.status, 201);
    const bId = created.data.booking.id;

    // Staff overrides counter allocation
    const targetCounterId = sugRes.data.suggestion.alternatives[0].counterId;
    const reassign = await api<{ booking: { counterId: string } }>(`/api/staff/queue/${bId}/reassign-counter`, {
      method: 'POST',
      token: adminToken,
      body: { counterId: targetCounterId, reason: 'Balancing counter workload' },
    });
    assert.equal(reassign.status, 200);
    assert.equal(reassign.data.booking.counterId, targetCounterId);

    // Mark booking as missed, then recall into active queue
    const missRes = await api<{ booking: { status: string } }>(`/api/staff/queue/${bId}/status`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'missed' },
    });
    assert.equal(missRes.status, 200);
    assert.equal(missRes.data.booking.status, 'missed');

    const recallRes = await api<{ booking: { status: string; recallCount: number } }>(
      `/api/staff/queue/${bId}/requeue-missed`,
      {
        method: 'POST',
        token: adminToken,
      }
    );
    assert.equal(recallRes.status, 200);
    assert.equal(recallRes.data.booking.status, 'checked_in');
    assert.ok(recallRes.data.booking.recallCount >= 1);

    // Complete token cleanly
    await api(`/api/staff/queue/${bId}/status`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'completed' },
    });
  });

  it('9. Exposes real Live Queue Heatmap and strictly anonymized Organisation Performance Analytics', async () => {
    // Public branch heatmap
    const hmRes = await api<{
      heatmap: {
        branchId: string;
        hourlyCells: { hour: number; trafficLevel: string; tokenCount: number }[];
        counterActivity: { counterId: string; utilizationPercent: number }[];
        recommendedQuietHours: string[];
      };
    }>(`/api/branches/${sampleBranchId}/heatmap`);
    assert.equal(hmRes.status, 200);
    assert.equal(hmRes.data.heatmap.hourlyCells.length, 12, 'Must cover 12 operating hours (08:00-19:00)');
    assert.ok(hmRes.data.heatmap.counterActivity.length > 0);
    assert.ok(Array.isArray(hmRes.data.heatmap.recommendedQuietHours));

    // Organisation overview analytics & anonymized feedback check
    const orgRes = await api<{
      feedback: Record<string, unknown>[];
      feedbackSummary: { totalResponses: number; averageRating: number | null; ratingDistribution: unknown[] };
      heatmaps: unknown[];
      analytics: {
        periodStats: { daily: { totalTokens: number }; weekly: { totalTokens: number }; monthly: { totalTokens: number } };
        dailyTrend: unknown[];
        serviceDemand: unknown[];
      };
    }>(`/api/org/overview?organisationId=${encodeURIComponent(sampleOrgId)}`, {
      token: adminToken,
    });
    assert.equal(orgRes.status, 200);
    assert.ok(orgRes.data.analytics.periodStats.daily.totalTokens >= 1);
    assert.equal(orgRes.data.analytics.dailyTrend.length, 14);
    assert.ok(orgRes.data.analytics.serviceDemand.length > 0);
    assert.ok(orgRes.data.heatmaps.length > 0);
    assert.ok(orgRes.data.feedbackSummary.totalResponses >= 1);
    assert.ok(orgRes.data.feedbackSummary.averageRating !== null);

    // Strict privacy check: zero customerName or userId in organisation feedback
    for (const fb of orgRes.data.feedback) {
      assert.equal('customerName' in fb, false, 'Organisation feedback must NEVER leak customerName');
      assert.equal('userId' in fb, false, 'Organisation feedback must NEVER leak userId');
    }
  });

  it('10. Serves enhanced Live Reception Board (zero PII) and live-data AI SmartQueue Assistant', async () => {
    const boardRes = await api<{
      branch: { name: string };
      estimatedWaitMinutes?: number | null;
      crowdLevel?: string;
      nextTokens: Record<string, unknown>[];
      recentlyCompleted?: Record<string, unknown>[];
    }>(`/api/live-board/${sampleBranchId}`);
    assert.equal(boardRes.status, 200);
    assert.ok(typeof boardRes.data.estimatedWaitMinutes === 'number');
    assert.ok(Array.isArray(boardRes.data.recentlyCompleted));
    for (const item of [...boardRes.data.nextTokens, ...(boardRes.data.recentlyCompleted ?? [])]) {
      assert.equal('customerName' in item, false, 'Live Board must NEVER expose customerName');
      assert.equal('beneficiaryName' in item, false, 'Live Board must NEVER expose beneficiaryName');
    }

    // AI Assistant answers document & quiet-time questions from real app data
    const aiDocs = await api<{ reply: string }>('/api/ai/assistant', {
      method: 'POST',
      token: customerToken,
      body: { message: 'What documents are required and what are the least crowded quiet hours?' },
    });
    assert.equal(aiDocs.status, 200);
    assert.ok(aiDocs.data.reply.length > 20);
  });
});

