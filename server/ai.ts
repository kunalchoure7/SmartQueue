import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getEnvConfig } from './env.ts';

function getAiClient(): GoogleGenAI | null {
  const key = getEnvConfig().geminiApiKey;
  if (!key) return null;
  try {
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch (err) {
    console.warn('[SmartQueue][AI] Failed to initialize Gemini client, falling back cleanly:', err instanceof Error ? err.message : err);
    return null;
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(getEnvConfig().geminiApiKey);
}

export interface AssistantOrganisationDetail {
  organisationName: string;
  category: string;
  branchName: string;
  city: string;
  waitingCount: number;
  estimatedWaitMinutes: number | null;
  quietSlots: string[];
  services: {
    name: string;
    avgDurationMinutes: number;
    requiredDocuments: string[];
  }[];
}

export interface AssistantRequestContext {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  currentPath: string;
  language: string;
  userRole: string;
  userName?: string;
  activeTokensSummary: string[];
  availableOrganisationsSummary: string[];
  organisationsDetail?: AssistantOrganisationDetail[];
}

export interface AssistantReply {
  reply: string;
  suggestedActions: { label: string; path: string }[];
  poweredBy: 'gemini' | 'fallback';
}

function buildFallbackAssistantReply(ctx: AssistantRequestContext): AssistantReply {
  const q = ctx.message.toLowerCase();
  const actions: { label: string; path: string }[] = [];
  let reply = '';
  const details = ctx.organisationsDetail ?? [];

  if (q.includes('status') || q.includes('my token') || q.includes('queue position') || q.includes('my queue') || q.includes('ahead')) {
    if (ctx.activeTokensSummary.length > 0) {
      reply = `Here is your live queue status: ${ctx.activeTokensSummary.join(' | ')}. Your estimated wait time updates automatically as counters complete visits.`;
      actions.push({ label: 'Open Customer Dashboard', path: '/customer/dashboard' }, { label: 'My Active Tokens', path: '/customer/active-tokens' });
    } else {
      reply = 'You do not currently have any active tokens in the queue. You can book a new digital QR token in seconds from the Book a Token page.';
      actions.push({ label: 'Book a Token', path: '/customer/book' }, { label: 'View Booking History', path: '/customer/history' });
    }
  } else if (q.includes('document') || q.includes('bring') || q.includes('id proof') || q.includes('checklist') || q.includes('required')) {
    const matched = details.find((d) =>
      q.includes(d.organisationName.toLowerCase()) ||
      q.includes(d.category.toLowerCase().replace(/s$/, '')) ||
      d.services.some((s) => q.includes(s.name.toLowerCase().split(' ')[0]))
    );
    if (matched) {
      const docSummary = matched.services
        .map((s) => `${s.name}: ${s.requiredDocuments.length ? s.requiredDocuments.join(', ') : 'Photo ID'}`)
        .join(' | ');
      reply = `Required documents for ${matched.organisationName} (${matched.branchName}): ${docSummary}. You can check them off during booking.`;
    } else if (details.length > 0) {
      const sample = details
        .slice(0, 3)
        .map((d) => `${d.organisationName} (${d.services[0]?.name ?? 'Service'}): ${d.services[0]?.requiredDocuments.join(', ') || 'Photo ID'}`)
        .join(' · ');
      reply = `Each service lists its verified document checklist before you confirm. Examples right now — ${sample}.`;
    } else {
      reply = 'Every service displays its verified required documents checklist on the Book a Token page before you confirm your slot.';
    }
    actions.push({ label: 'Book a Token', path: '/customer/book' }, { label: 'Explore Organisations', path: '/organisations' });
  } else if (q.includes('less crowded') || q.includes('quiet') || q.includes('best time') || q.includes('crowd') || q.includes('slot') || q.includes('peak')) {
    if (details.length > 0) {
      const sorted = [...details].sort((a, b) => a.waitingCount - b.waitingCount);
      const top = sorted.slice(0, 3).map((d) => {
        const quiet = d.quietSlots.length ? `Quiet slots: ${d.quietSlots.slice(0, 2).join(', ')}` : 'Low load currently';
        return `${d.organisationName} (${d.branchName}, ${d.waitingCount} waiting, ~${d.estimatedWaitMinutes ?? 0} min) — ${quiet}`;
      });
      reply = `Based on live queue heatmaps, the least crowded options right now are: ${top.join(' | ')}.`;
    } else {
      reply = 'You can inspect live crowd levels and recommended quieter hours directly on the Explore Organisations and Book a Token pages.';
    }
    actions.push({ label: 'Book a Quiet Slot', path: '/customer/book' }, { label: 'Explore Organisations', path: '/organisations' });
  } else if (q.includes('find') || q.includes('service') || q.includes('hospital') || q.includes('bank') || q.includes('clinic') || q.includes('government')) {
    const matched = details.filter(
      (d) =>
        q.includes(d.category.toLowerCase().replace(/s$/, '')) ||
        q.includes(d.city.toLowerCase()) ||
        q.includes(d.organisationName.toLowerCase()) ||
        d.services.some((s) => q.includes(s.name.toLowerCase().split(' ')[0]))
    );
    const list = (matched.length ? matched : details).slice(0, 3);
    if (list.length > 0) {
      const desc = list
        .map((d) => `${d.organisationName} (${d.branchName}, ${d.city}) offering ${d.services.map((s) => s.name).join(', ')} — ${d.waitingCount} waiting`)
        .join(' | ');
      reply = `Here are matching approved services available on SmartQueue: ${desc}.`;
    } else {
      reply = 'Use Explore Organisations to filter approved hospitals, clinics, banks, and civic centres by State, District, City, and Locality.';
    }
    actions.push({ label: 'Explore Organisations', path: '/organisations' }, { label: 'Book a Token', path: '/customer/book' });
  } else if (q.includes('book') || q.includes('token') || ctx.currentPath.includes('/book')) {
    reply =
      'To book a digital queue token: select your Country, State/UT, District, City, and Locality, pick an approved organisation and branch, choose your service and a quiet time slot, review the required document checklist, and confirm to receive a verified QR token with smart counter allocation.';
    actions.push({ label: 'Book a Token', path: '/customer/book' }, { label: 'Explore Organisations', path: '/organisations' });
  } else if (q.includes('history') || q.includes('receipt') || ctx.currentPath.includes('/history')) {
    reply =
      'Your Booking History page lists all Active, Upcoming, Completed, Cancelled, and Missed bookings. You can filter by status or date, download digital receipts, reschedule or rebook slots, or submit post-visit star ratings.';
    actions.push({ label: 'View Booking History', path: '/customer/history' });
  } else if (q.includes('register') || q.includes('organisation') || ctx.currentPath.includes('/register-organisation')) {
    reply =
      'Organisations can apply on the Register Your Organisation page by entering their official details, category, region (State, District, City, Locality), address, and verification document notes. Applications remain pending until reviewed and approved by a Platform Administrator.';
    actions.push({ label: 'Register Organisation', path: '/register-organisation' });
  } else if (q.includes('voice') || q.includes('speak') || q.includes('mic') || q.includes('accessibility') || q.includes('contrast')) {
    reply =
      'SmartQueue Accessibility includes voice-guided navigation, text-to-speech read-aloud, adjustable font sizes, high-contrast mode, keyboard shortcuts, and 12 Indian languages. You can configure everything on the Accessibility page.';
    actions.push({ label: 'Accessibility & Voice', path: '/accessibility' }, { label: 'Open Token Booking', path: '/customer/book' });
  } else if (q.includes('senior') || q.includes('priority') || q.includes('family') || q.includes('parent')) {
    reply =
      'You can manage family and dependant profiles under Family Bookings, and book on behalf of parents or senior citizens. When an organisation enables Senior Citizen Priority, eligible bookings are scheduled using that organisation’s configured fairness ratio and verified by staff at check-in.';
    actions.push({ label: 'Manage Family Profiles', path: '/customer/family' }, { label: 'Accessibility Settings', path: '/accessibility' });
  } else if (q.includes('qr') || q.includes('track') || q.includes('live')) {
    reply =
      'Every confirmed booking creates a signed QR token without storing private personal details inside the code. Open Live Tracking from your Active Tokens page or check the reception Live Board to follow real-time counter updates.';
    actions.push({ label: 'My Active Tokens', path: '/customer/active-tokens' }, { label: 'Explore Organisations', path: '/organisations' });
  } else {
    const tokenNote =
      ctx.activeTokensSummary.length > 0
        ? ` Your active token(s): ${ctx.activeTokensSummary.join('; ')}.`
        : '';
    reply = `Welcome to Ask SmartQueue! I can check your live queue status, suggest less crowded time slots, list required documents for any service, help you find the right organisation, or explain booking and accessibility tools.${tokenNote}`;
    actions.push(
      { label: 'Explore Organisations', path: '/organisations' },
      { label: 'Book a Token', path: '/customer/book' },
      { label: 'Accessibility Mode', path: '/accessibility' }
    );
  }

  return { reply, suggestedActions: actions, poweredBy: 'fallback' };
}

export async function askQueueLessAssistant(ctx: AssistantRequestContext): Promise<AssistantReply> {
  const ai = getAiClient();
  if (!ai) {
    return buildFallbackAssistantReply(ctx);
  }

  try {
    const liveDataBrief = (ctx.organisationsDetail ?? [])
      .slice(0, 8)
      .map(
        (d) =>
          `${d.organisationName} (${d.category}, ${d.branchName} in ${d.city}): ${d.waitingCount} waiting, est wait ${d.estimatedWaitMinutes ?? 0}m, quiet slots [${d.quietSlots.join(', ') || 'flexible'}], services: ${d.services
            .map((s) => `${s.name} (~${s.avgDurationMinutes}m, docs: ${s.requiredDocuments.join('/') || 'Photo ID'})`)
            .join('; ')}`
      )
      .join('\n');

    const systemInstruction = `You are "Ask SmartQueue", the helpful, concise, security-conscious assistant for SmartQueue — an AI-powered, region-based digital queue management platform.
Capabilities you MUST answer accurately using ONLY the verified live data below:
- Help users find the right approved organisation & service.
- Explain step-by-step booking procedures and walk-in/online fair queueing.
- Report the user's real live queue status, position, customers ahead, assigned counter, and estimated waiting time.
- Explain required documents for specific services.
- Suggest less crowded branches or quieter time slots using the live heatmap quiet-slot data below.
Rules:
1. Respond in the user's preferred language code "${ctx.language}" (if non-English like hi, bn, mr, ta, te, gu, kn, ml, pa, or, ur, write clearly in that language; otherwise English).
2. Be context-aware of the user's current route: "${ctx.currentPath}".
3. NEVER invent booking details, fake wait times, or claim actions have been executed without user confirmation. Never reveal other users' private data.
4. Keep answers concise (2-5 clear sentences) and include 1-3 helpful quick action routes from the valid routes list.
Valid routes: /, /how-it-works, /organisations, /features, /accessibility, /register-organisation, /customer/dashboard, /customer/book, /customer/active-tokens, /customer/history, /customer/family, /customer/notifications, /customer/feedback, /customer/profile, /staff/dashboard, /organisation/dashboard, /organisation/heatmap, /admin/dashboard.
User role: ${ctx.userRole}.
User live active tokens: ${ctx.activeTokensSummary.length ? ctx.activeTokensSummary.join(' | ') : 'None'}.
Live approved organisations, services, required documents & crowd/quiet slots:
${liveDataBrief || ctx.availableOrganisationsSummary.slice(0, 10).join(' | ')}`;

    const transcript = [
      ...ctx.history.slice(-6).map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`),
      `User: ${ctx.message}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: transcript,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: 'Clear, helpful response grounded in live SmartQueue data.' },
            suggestedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  path: { type: Type.STRING },
                },
                required: ['label', 'path'],
              },
            },
          },
          required: ['reply', 'suggestedActions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      reply?: string;
      suggestedActions?: { label: string; path: string }[];
    };

    const allowedPrefixes = [
      '/',
      '/how-it-works',
      '/organisations',
      '/features',
      '/accessibility',
      '/register-organisation',
      '/customer/',
      '/staff/',
      '/organisation/',
      '/admin/',
      '/live-board/',
    ];

    const safeActions = (parsed.suggestedActions ?? [])
      .filter((a) => typeof a.path === 'string' && allowedPrefixes.some((p) => a.path.startsWith(p)))
      .slice(0, 3);

    return {
      reply: parsed.reply || buildFallbackAssistantReply(ctx).reply,
      suggestedActions: safeActions.length ? safeActions : [{ label: 'Explore Organisations', path: '/organisations' }],
      poweredBy: 'gemini',
    };
  } catch (err) {
    console.error('Gemini assistant call failed, using deterministic fallback:', err);
    return buildFallbackAssistantReply(ctx);
  }
}

export interface ParsedVoiceIntent {
  category?: string;
  city?: string;
  state?: string;
  organisationQuery?: string;
  serviceQuery?: string;
  datePreference?: 'today' | 'tomorrow';
  timeSlotPreference?: string;
  isSeniorPriority?: boolean;
  isSeniorCitizen?: boolean;
  missingFields: string[];
  assistantPrompt: string;
  summary: string;
  poweredBy: 'gemini' | 'fallback';
}

export async function parseVoiceBookingIntent(
  transcript: string,
  language: string,
  knownCities: string[]
): Promise<ParsedVoiceIntent> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Extract queue booking intent from this spoken user request (language: ${language}): "${transcript}". Known cities include: ${knownCities.slice(0, 40).join(', ')}.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description:
                  'One of Hospitals, Clinics, Banks, Government Offices, Salons, Restaurants, Educational Institutions, Service Centres, Other Services, or empty string if unclear.',
              },
              city: { type: Type.STRING, description: 'City or town name mentioned, or empty string.' },
              organisationQuery: { type: Type.STRING, description: 'Specific organisation name mentioned, or empty string.' },
              serviceQuery: { type: Type.STRING, description: 'Specific service mentioned (e.g. OPD, Account Opening, Passport), or empty string.' },
              datePreference: { type: Type.STRING, description: 'Either "today", "tomorrow", or empty string.' },
              timeSlotPreference: { type: Type.STRING, description: 'Preferred 24h starting hour like "09", "10", "14", "16", or empty string.' },
              isSeniorPriority: { type: Type.BOOLEAN, description: 'True if user mentions senior citizen, elderly, parent priority.' },
              missingFields: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              assistantPrompt: {
                type: Type.STRING,
                description: 'Concise next-step guidance or question asking for missing details.',
              },
            },
            required: ['missingFields', 'assistantPrompt'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ParsedVoiceIntent>;
      const prompt = parsed.assistantPrompt || 'Select a matching organisation and branch below to confirm your token.';
      const isSenior = Boolean(parsed.isSeniorPriority);
      return {
        category: parsed.category || undefined,
        city: parsed.city || undefined,
        organisationQuery: parsed.organisationQuery || undefined,
        serviceQuery: parsed.serviceQuery || undefined,
        datePreference: parsed.datePreference === 'tomorrow' ? 'tomorrow' : parsed.datePreference === 'today' ? 'today' : undefined,
        timeSlotPreference: parsed.timeSlotPreference || undefined,
        isSeniorPriority: isSenior,
        isSeniorCitizen: isSenior,
        missingFields: parsed.missingFields ?? [],
        assistantPrompt: prompt,
        summary: prompt,
        poweredBy: 'gemini',
      };
    } catch (err) {
      console.error('Gemini voice parse error, using fallback parser:', err);
    }
  }

  // Deterministic multilingual fallback parser (English + Hindi keywords)
  const lower = transcript.toLowerCase();
  let category: string | undefined;
  if (/hospital|अस्पताल|हॉस्पिटल|opd|doctor|डॉक्टर/.test(lower)) category = 'Hospitals';
  else if (/clinic|क्लिनिक|dental|eye/.test(lower)) category = 'Clinics';
  else if (/bank|बैंक|account|loan|cash/.test(lower)) category = 'Banks';
  else if (/government|seva|civic|सरकारी|आधार|passport|rto/.test(lower)) category = 'Government Offices';
  else if (/salon|सैलून|hair/.test(lower)) category = 'Salons';
  else if (/restaurant|रेस्टोरेंट/.test(lower)) category = 'Restaurants';
  else if (/school|college|university|शिक्षा/.test(lower)) category = 'Educational Institutions';
  else if (/service centre|center|सेवा केंद्र/.test(lower)) category = 'Service Centres';

  let city: string | undefined;
  for (const c of knownCities) {
    if (lower.includes(c.toLowerCase())) {
      city = c;
      break;
    }
  }
  if (!city) {
    if (/भोपाल/.test(transcript)) city = 'Bhopal';
    else if (/मुंबई|बंबई/.test(transcript)) city = 'Mumbai';
    else if (/दिल्ली/.test(transcript)) city = 'New Delhi';
    else if (/बेंगलुरु|बैंगलोर/.test(transcript)) city = 'Bengaluru';
    else if (/पुणे/.test(transcript)) city = 'Pune';
    else if (/इंदौर/.test(transcript)) city = 'Indore';
  }

  const datePreference: 'today' | 'tomorrow' | undefined = /tomorrow|कल/.test(lower)
    ? 'tomorrow'
    : /today|आज/.test(lower)
      ? 'today'
      : undefined;

  let timeSlotPreference: string | undefined;
  if (/morning|सुबह/.test(lower)) timeSlotPreference = '10';
  else if (/afternoon|दोपहर/.test(lower)) timeSlotPreference = '14';
  else if (/evening|शाम/.test(lower)) timeSlotPreference = '16';

  const isSeniorPriority = /senior|elderly|वरिष्ठ|बुजुर्ग|father|mother|माता|पिता/.test(lower);
  const missingFields: string[] = [];
  if (!city) missingFields.push('city');
  if (!category) missingFields.push('category');

  const assistantPrompt =
    missingFields.length > 0
      ? `I understood ${[category, city].filter(Boolean).join(' in ') || 'your request'}. Please also specify your ${missingFields.join(' and ')} or pick from the matching options below.`
      : `Found matching ${category} options in ${city}. Please select your preferred organisation, branch, and service, then review and confirm your booking.`;

  return {
    category,
    city,
    datePreference,
    timeSlotPreference,
    isSeniorPriority,
    isSeniorCitizen: isSeniorPriority,
    missingFields,
    assistantPrompt,
    summary: assistantPrompt,
    poweredBy: 'fallback',
  };
}
