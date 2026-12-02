// Cloudflare Worker for wearekazimi.com (see wrangler.jsonc).
// Only /api/* requests reach this code; every other path is served straight
// from the built site in dist/ (unknown paths get index.html).
// POST /api/contact is the Cloudflare version of api/contact.ts (which stays
// for Vercel): same checks and same email, but sent with worker-mailer because
// nodemailer does not run on Cloudflare. Needs GMAIL_USER and
// GMAIL_APP_PASSWORD set as secrets on the Worker.
import { WorkerMailer } from 'worker-mailer';

interface Env {
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') {
      return handleContact(request, env);
    }
    return json(404, { error: 'Not found' });
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  let body: Record<string, unknown> = {};
  try {
    body = ((await request.json()) ?? {}) as Record<string, unknown>;
  } catch {
    return json(400, { error: 'Email and message are required' });
  }

  const { email, message, _honey } = body;

  // Honeypot: real visitors never see or fill this field, bots often do.
  // Pretend success so bots don't learn to skip it.
  if (typeof _honey === 'string' && _honey.length > 0) {
    return json(200, { ok: true });
  }

  if (typeof email !== 'string' || typeof message !== 'string' || !email.trim() || !message.trim()) {
    return json(400, { error: 'Email and message are required' });
  }

  if (!EMAIL_PATTERN.test(email)) {
    return json(400, { error: 'Invalid email address' });
  }

  const gmailUser = env.GMAIL_USER;
  const gmailAppPassword = env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    console.error('Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables');
    return json(500, { error: 'Server misconfigured' });
  }

  try {
    const mailer = await WorkerMailer.connect({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      credentials: { username: gmailUser, password: gmailAppPassword },
      authType: 'plain',
    });
    try {
      await mailer.send({
        from: gmailUser,
        to: gmailUser,
        reply: email,
        subject: `New contact form message from ${email}`,
        text: message,
      });
    } finally {
      await mailer.close().catch(() => {});
    }
    return json(200, { ok: true });
  } catch (err) {
    console.error('Failed to send contact form email', err);
    return json(502, { error: 'Failed to send message' });
  }
}
