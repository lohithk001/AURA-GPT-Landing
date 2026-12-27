import { SITE_CONFIG } from '../config/site';

export type SubscribeResult =
  | { status: 'subscribed'; message: string }
  | { status: 'unconfigured'; message: string }
  | { status: 'error'; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(raw: string): string | null {
  const email = raw.trim();
  if (!email) {
    return 'Enter an email address to be notified.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address.';
  }
  return null;
}

/**
 * Integration-ready subscription adapter.
 *
 * Connects to any POST JSON endpoint configured via `VITE_SUBSCRIBE_ENDPOINT`.
 * Request contract:
 *   POST <endpoint>
 *   Content-Type: application/json
 *   Body: { "email": "user@domain.com", "source": "aura-gpt-landing" }
 *
 * Expected response:
 *   2xx JSON (optional `{ "message": "..." }`)
 *   4xx/5xx JSON (optional `{ "error": "..." }` or `{ "message": "..." }`)
 */
export async function submitNotificationSignup(
  rawEmail: string,
  signal?: AbortSignal
): Promise<SubscribeResult> {
  const email = rawEmail.trim().toLowerCase();
  const validationError = validateEmail(email);
  if (validationError) {
    return { status: 'error', message: validationError };
  }

  const endpoint = SITE_CONFIG.subscribeEndpoint;

  if (!endpoint) {
    // Deliberately honest: never pretend to store an email with no backend.
    await new Promise((resolve) => window.setTimeout(resolve, 420));
    return {
      status: 'unconfigured',
      message:
        'Signup service is not yet connected. Configure VITE_SUBSCRIBE_ENDPOINT to enable live notifications.',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email,
        source: 'aura-gpt-landing',
        timestamp: new Date().toISOString(),
      }),
      signal,
    });

    let payload: { message?: string; error?: string } | null = null;
    try {
      payload = (await response.json()) as { message?: string; error?: string };
    } catch {
      // Response may be empty (e.g. 204 No Content).
    }

    if (!response.ok) {
      return {
        status: 'error',
        message:
          payload?.error ||
          payload?.message ||
          'Unable to complete your request right now. Please try again.',
      };
    }

    return {
      status: 'subscribed',
      message: payload?.message || "You're on the list. We will reach out on launch.",
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { status: 'error', message: 'Request cancelled.' };
    }
    return {
      status: 'error',
      message:
        'Network error while connecting to the notification service. Please try again.',
    };
  }
}
