// The password in front of the site. The Worker asks `gate` about every request
// before it serves anything. The password itself is a secret kept in Cloudflare
// (docs/ONLINE.md); without one the site is open. Only standard web types here,
// so Vitest can run it.

export interface GateSettings {
  SITE_PASSWORD?: string;
  /** Set for previews: stay closed, not open, while there is no password. */
  PASSWORD_REQUIRED?: string;
  /** Slows down guessing. */
  SIGN_INS?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const COOKIE = 'friend';
/** The longest that browsers keep a cookie: 400 days. */
const REMEMBER = 400 * 24 * 60 * 60;

/** Browsers fetch these without cookies, so a home-screen app needs them open. */
const OPEN_FILES = /^(\/\w+)?\/(manifest\.webmanifest|icon-\d+\.png)$/;

/** The answer for someone who may not come in yet; null lets the request through. */
export async function gate(request: Request, settings: GateSettings): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (OPEN_FILES.test(pathname)) return null;

  const password = settings.SITE_PASSWORD?.trim();
  if (!password) return settings.PASSWORD_REQUIRED ? closed() : null;

  const pass = await passFor(password);
  const isApi = pathname.startsWith('/api/');
  if (request.method === 'POST' && !isApi) return signIn(request, settings, pass);
  if (same(readCookie(request), pass)) return null;
  return isApi ? new Response('Sign in first', { status: 401, headers: PRIVATE }) : ask(401);
}

async function signIn(request: Request, settings: GateSettings, pass: string): Promise<Response> {
  const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (settings.SIGN_INS && !(await settings.SIGN_INS.limit({ key })).success) {
    return ask(429, 'Too many tries. Wait a minute, then try again.');
  }
  const given = await readPassword(request);
  if (!given || !same(await passFor(given), pass)) {
    return ask(401, 'That is not the password. Check it and try again.');
  }
  // Back to the same address, so an invite link still leads to its game.
  return new Response(null, {
    status: 303,
    headers: {
      ...PRIVATE,
      Location: request.url,
      // Lax, not Strict: invite links are opened from other apps and sites.
      'Set-Cookie': `${COOKIE}=${pass}; Path=/; Max-Age=${REMEMBER}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}

async function readPassword(request: Request): Promise<string> {
  try {
    const given = (await request.formData()).get('password');
    return typeof given === 'string' ? given.trim() : '';
  } catch {
    return '';
  }
}

/** What a device keeps instead of the password. A new password makes it worthless. */
async function passFor(password: string): Promise<string> {
  const text = new TextEncoder();
  const hash = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', text.encode(password), hash, false, ['sign']);
  const signed = await crypto.subtle.sign('HMAC', key, text.encode('gato-manoso-games sign-in'));
  return [...new Uint8Array(signed)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function readCookie(request: Request): string {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === COOKIE) return value ?? '';
  }
  return '';
}

/** Compares without revealing, by the time it takes, how much was right. */
function same(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

const PRIVATE = { 'Cache-Control': 'no-store' };

function ask(status: number, problem?: string): Response {
  return page(
    status,
    `<form method="post">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required autofocus${
        problem ? ' aria-describedby="problem"' : ''
      } />
      ${problem ? `<p id="problem" role="alert">${problem}</p>` : ''}
      <button>Come in</button>
    </form>
    <p>For friends only. This device will remember you.</p>`,
  );
}

function closed(): Response {
  return page(
    503,
    `<p>This preview is closed because it has no password yet. The steps are in
    docs/ONLINE.md, under “The password”.</p>`,
  );
}

function page(status: number, content: string): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#14171c" />
    <link rel="icon" href="/icon-192.png" />
    <title>Gato Mañoso Games</title>
    <style>
      * { box-sizing: border-box; }
      body {
        min-height: 100vh; min-height: 100dvh; margin: 0; padding: 20px;
        display: grid; place-items: center;
        background: #14171c; color: #f6f1e6;
        font: 18px/1.4 'Alegreya Sans', 'Segoe UI', system-ui, sans-serif;
      }
      main { width: 100%; max-width: 340px; }
      img { display: block; width: 88px; height: 88px; border-radius: 20px; }
      h1 { margin: 18px 0 20px; font-size: 30px; line-height: 1.1; }
      form { display: grid; gap: 8px; }
      input, button { min-height: 50px; border-radius: 10px; font: inherit; }
      input { width: 100%; padding: 0 14px; border: 1px solid #7b8796; background: #20252d; color: inherit; }
      button { margin-top: 6px; border: 0; background: #ffca45; color: #2c1b14; font-weight: 700; cursor: pointer; }
      :focus-visible { outline: 3px solid #ffca45; outline-offset: 2px; }
      p { margin: 16px 0 0; color: #c3c4c0; }
      form p { margin: 0; color: #ffb3a7; }
    </style>
  </head>
  <body>
    <main>
      <img src="/icon-192.png" alt="" />
      <h1>Gato Mañoso Games</h1>
      ${content}
    </main>
  </body>
</html>
`,
    {
      status,
      headers: {
        ...PRIVATE,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'X-Robots-Tag': 'noindex',
      },
    },
  );
}
