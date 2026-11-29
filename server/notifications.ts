import nodemailer from 'nodemailer';
import { getEnvConfig, isSafeExternalHttpsUrl } from './env.ts';

export interface EmailDispatchResult {
  attempted: boolean;
  delivered: boolean;
  deliveryStatus: 'sent' | 'smtp_not_configured' | 'delivery_failed';
  channelStatus: 'delivered' | 'not_configured' | 'fallback';
  fallbackMessage: string;
}

export interface ChannelDispatchResult {
  attempted: boolean;
  delivered: boolean;
  channelStatus: 'delivered' | 'not_configured' | 'fallback';
  fallbackMessage: string;
}

/**
 * Sends an optional SMTP email if SMTP_HOST, SMTP_USER, and SMTP_PASS are configured.
 * Never throws or crashes the application when SMTP is unconfigured or unreachable.
 */
export async function sendOptionalEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailDispatchResult> {
  const { smtp } = getEnvConfig();

  if (!smtp.configured || !smtp.host || !smtp.user || !smtp.pass) {
    const fallbackMessage = smtp.partial
      ? `SMTP email is partially configured (missing ${smtp.missingVars.join(', ')}). Continuing with in-app delivery.`
      : 'SMTP email delivery is not configured in this environment. Continuing with in-app delivery.';
    return {
      attempted: false,
      delivered: false,
      deliveryStatus: 'smtp_not_configured',
      channelStatus: 'not_configured',
      fallbackMessage,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });

    await transporter.sendMail({
      from: smtp.from,
      to: params.to,
      subject: params.subject,
      text: params.text,
    });

    return {
      attempted: true,
      delivered: true,
      deliveryStatus: 'sent',
      channelStatus: 'delivered',
      fallbackMessage: 'Email delivered via SMTP.',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Unknown SMTP error';
    console.warn(`[SmartQueue][SMTP] Optional email delivery failed (${reason}); falling back gracefully.`);
    return {
      attempted: true,
      delivered: false,
      deliveryStatus: 'delivery_failed',
      channelStatus: 'fallback',
      fallbackMessage: 'SMTP email delivery is temporarily unavailable; in-app notification remains active.',
    };
  }
}

/**
 * Sends an optional SMS via configured HTTPS provider webhook if SMS_PROVIDER_API_KEY
 * and a valid HTTPS SMS_PROVIDER_URL are set. Never throws or blocks core flows.
 */
export async function sendOptionalSms(params: {
  to: string;
  message: string;
}): Promise<ChannelDispatchResult> {
  const { sms } = getEnvConfig();

  if (!sms.hasApiKey) {
    return {
      attempted: false,
      delivered: false,
      channelStatus: 'not_configured',
      fallbackMessage: 'SMS provider is not configured. In-app and live queue alerts remain active.',
    };
  }

  if (!sms.providerUrl || !isSafeExternalHttpsUrl(sms.providerUrl)) {
    return {
      attempted: false,
      delivered: false,
      channelStatus: 'fallback',
      fallbackMessage: 'SMS_PROVIDER_URL is missing or not a valid external HTTPS URL. Falling back to in-app alerts.',
    };
  }

  if (!params.to || params.to.trim().length < 6) {
    return {
      attempted: false,
      delivered: false,
      channelStatus: 'fallback',
      fallbackMessage: 'No valid recipient phone number available for SMS dispatch.',
    };
  }

  try {
    const response = await fetch(sms.providerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sms.apiKey}`,
      },
      body: JSON.stringify({
        to: params.to.trim(),
        senderId: sms.senderId,
        message: params.message.slice(0, 320),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.warn(`[SmartQueue][SMS] Optional SMS provider returned HTTP ${response.status}; falling back gracefully.`);
      return {
        attempted: true,
        delivered: false,
        channelStatus: 'fallback',
        fallbackMessage: 'SMS provider returned an error; in-app alert remains active.',
      };
    }

    return {
      attempted: true,
      delivered: true,
      channelStatus: 'delivered',
      fallbackMessage: 'SMS dispatched via configured provider.',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network error';
    console.warn(`[SmartQueue][SMS] Optional SMS dispatch failed (${reason}); falling back gracefully.`);
    return {
      attempted: true,
      delivered: false,
      channelStatus: 'fallback',
      fallbackMessage: 'SMS provider unreachable; in-app alert remains active.',
    };
  }
}

/**
 * Sends an optional Firebase Cloud Messaging push alert when FCM_SERVER_KEY and a
 * device registration token are configured. Never crashes when unconfigured.
 */
export async function sendOptionalFcmPush(params: {
  deviceToken?: string;
  title: string;
  body: string;
}): Promise<ChannelDispatchResult> {
  const { fcm } = getEnvConfig();

  if (!fcm.configured || !fcm.serverKey) {
    return {
      attempted: false,
      delivered: false,
      channelStatus: 'not_configured',
      fallbackMessage: 'Firebase Push (FCM) is not configured. In-app and browser alerts remain active.',
    };
  }

  if (!params.deviceToken?.trim()) {
    return {
      attempted: false,
      delivered: false,
      channelStatus: 'fallback',
      fallbackMessage: 'No registered push device token for user; in-app and browser alerts remain active.',
    };
  }

  try {
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${fcm.serverKey}`,
      },
      body: JSON.stringify({
        to: params.deviceToken.trim(),
        notification: {
          title: params.title.slice(0, 120),
          body: params.body.slice(0, 240),
        },
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.warn(`[SmartQueue][FCM] Optional FCM push returned HTTP ${response.status}; falling back gracefully.`);
      return {
        attempted: true,
        delivered: false,
        channelStatus: 'fallback',
        fallbackMessage: 'Push provider returned an error; in-app alert remains active.',
      };
    }

    return {
      attempted: true,
      delivered: true,
      channelStatus: 'delivered',
      fallbackMessage: 'Push notification dispatched via FCM.',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network error';
    console.warn(`[SmartQueue][FCM] Optional push dispatch failed (${reason}); falling back gracefully.`);
    return {
      attempted: true,
      delivered: false,
      channelStatus: 'fallback',
      fallbackMessage: 'Push provider unreachable; in-app alert remains active.',
    };
  }
}
