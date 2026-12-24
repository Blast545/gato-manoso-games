import { describe, expect, it } from 'vitest';
import { gate } from '../online/gate';
import type { GateSettings } from '../online/gate';

const SITE = 'https://games.example';
const locked: GateSettings = { SITE_PASSWORD: 'tres gatos' };

const visit = (path: string, settings: GateSettings, cookie = ''): Promise<Response | null> =>
  gate(new Request(SITE + path, { headers: { Cookie: cookie } }), settings);

const signIn = (path: string, password: string, settings = locked): Promise<Response | null> =>
  gate(
    new Request(SITE + path, { method: 'POST', body: new URLSearchParams({ password }) }),
    settings,
  );

const cookieFrom = (response: Response | null): string =>
  response?.headers.get('Set-Cookie')?.split(';')[0] ?? '';

describe('the password in front of the site', () => {
  it('asks nobody while no password is set', async () => {
    expect(await visit('/', {})).toBeNull();
    expect(await visit('/api/rooms/ABCDEF', { SITE_PASSWORD: ' ' })).toBeNull();
  });

  it('covers every page, script and online game', async () => {
    const paths = ['/', '/brass/?room=ABCDEF', '/assets/app.js', '/sw.js', '/api/rooms/ABCDEF'];
    for (const path of paths) expect((await visit(path, locked))?.status, path).toBe(401);
    expect((await signIn('/api/rooms', 'tres gatos'))?.status).toBe(401);
  });

  it('leaves only home-screen icons and manifests open', async () => {
    expect(await visit('/manifest.webmanifest', locked)).toBeNull();
    expect(await visit('/brass/icon-192.png', locked)).toBeNull();
    expect(await visit('/a/b/icon-192.png', locked)).not.toBeNull();
    expect(await visit('/icon-192.png/x', locked)).not.toBeNull();
  });

  it('remembers a device and returns it to the link it opened', async () => {
    const answer = await signIn('/brass/?room=ABCDEF', ' tres gatos ');
    expect(answer?.status).toBe(303);
    expect(answer?.headers.get('Location')).toBe(`${SITE}/brass/?room=ABCDEF`);
    expect(answer?.headers.get('Set-Cookie')).toMatch(/HttpOnly; Secure; SameSite=Lax$/);
    const cookie = cookieFrom(answer);
    expect(cookie).not.toContain('gatos');
    expect(await visit('/', locked, `other=1; ${cookie}`)).toBeNull();
    // A new password asks everyone again.
    expect((await visit('/', { SITE_PASSWORD: 'cuatro gatos' }, cookie))?.status).toBe(401);
  });

  it('refuses wrong passwords and made-up cookies', async () => {
    for (const wrong of ['', 'Tres gatos', 'tres']) {
      const answer = await signIn('/', wrong);
      expect(answer?.status).toBe(401);
      expect(cookieFrom(answer)).toBe('');
    }
    expect((await visit('/', locked, 'friend='))?.status).toBe(401);
    expect((await visit('/', locked, `friend=${'0'.repeat(64)}`))?.status).toBe(401);
  });

  it('stops guessing after too many tries', async () => {
    const SIGN_INS = { limit: () => Promise.resolve({ success: false }) };
    const answer = await signIn('/', 'tres gatos', { ...locked, SIGN_INS });
    expect(answer?.status).toBe(429);
    expect(cookieFrom(answer)).toBe('');
  });

  it('keeps a preview closed until it has a password', async () => {
    const preview: GateSettings = { PASSWORD_REQUIRED: 'yes' };
    expect((await visit('/', preview))?.status).toBe(503);
    expect((await signIn('/', '', preview))?.status).toBe(503);
    expect((await visit('/', { ...preview, ...locked }))?.status).toBe(401);
  });
});
