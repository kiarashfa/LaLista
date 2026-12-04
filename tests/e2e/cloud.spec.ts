// Cloud save in a real browser. Dropbox, Google sign-in and Drive are faked at the network
// (cloud-stub.ts, shared with the other projects), so no test reaches a real cloud.
//
// A cloud button only shows when the build has its ids, so build with test ones first:
//   PUBLIC_DROPBOX_APP_KEY=test PUBLIC_GOOGLE_CLIENT_ID=test npm run build
//   npm run test:e2e
import type { Page } from '@playwright/test';
import { dropboxReturnScript, stubCloud } from './cloud-stub.ts';
import { expect, test } from './standards/fixtures.ts';

const FILE = 'lalista-progress-Ann.json';
const PKCE = 'lalista:dropbox-pending';

const save = (notepad = '') =>
  JSON.stringify({
    format: 'lalista-progress',
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    profile: {
      name: 'Ann',
      avatar: { kind: 'emoji', emoji: '🦊' },
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    grammar: {},
    vocabulary: {},
    testScores: { allTime: null, today: null },
    streak: { current: 0, longest: 0, lastActiveDate: null },
    notepad,
    grammarNotepad: '',
  });

const stored = async (page: Page, key: string) =>
  JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? 'null');

const LONG = { timeout: 25_000 };

test.describe('cloud save', () => {
  test('coming back from Dropbox loads the one save found there', async ({ page }) => {
    const cloud = await stubCloud(page);
    cloud.put(FILE, save('from the laptop'));
    await page.addInitScript(
      ...dropboxReturnScript({ pkceKey: PKCE, context: { intent: 'start' }, link: false }),
    );
    await page.goto('progress/?code=code-1&state=state-1');
    await expect(page.getByText('Welcome back, Ann')).toBeVisible(LONG);
    expect(cloud.tokenBodies[0]).toMatch(/code_verifier=verifier-1/);
    const link = await stored(page, 'lalista:cloud');
    expect(link.provider).toBe('dropbox');
    expect(link.name).toBe(FILE);
    expect(link.linked).toBe(true);
    expect((await stored(page, 'lalista:session')).notepad).toBe('from the laptop');
    expect(cloud.uploads.length, 'loading a save must not upload').toBe(0);
  });

  test('changes are saved to the cloud by themselves, and another device is merged in', async ({
    page,
  }) => {
    const cloud = await stubCloud(page);
    cloud.put(FILE, save());
    await page.addInitScript(
      ...dropboxReturnScript({ pkceKey: PKCE, context: { intent: 'start' }, link: false }),
    );
    await page.goto('progress/?code=code-1&state=state-1');
    await expect(page.getByText('Welcome back, Ann')).toBeVisible(LONG);
    // An edit here is uploaded after the debounce.
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('lalista:session') ?? '{}');
      s.notepad = 'written here';
      localStorage.setItem('lalista:session', JSON.stringify(s));
      localStorage.setItem('lalista:modifiedAt', String(Date.now()));
      dispatchEvent(new Event('lalista:changed'));
    });
    await expect.poll(() => cloud.uploads.length, LONG).toBeGreaterThanOrEqual(1);
    expect(JSON.parse(cloud.uploads.at(-1) ?? '{}').notepad).toBe('written here');
    // Another device saves: it is pulled in when a page opens (the arrival check, forced here).
    cloud.put(FILE, save('from the laptop'));
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect
      .poll(async () => (await stored(page, 'lalista:session')).notepad, LONG)
      .toBe('from the laptop');
  });

  test('a connection made by the older version keeps working', async ({ page }) => {
    const cloud = await stubCloud(page);
    cloud.put(FILE, save('from the laptop'));
    await page.addInitScript(
      ({ session }) => {
        localStorage.setItem('lalista:session', session);
        localStorage.setItem('lalista:modifiedAt', '1000');
        localStorage.setItem(
          'lalista:cloud',
          JSON.stringify({
            provider: 'dropbox',
            fileId: 'id:old',
            account: 'sam@example.com',
            version: 'hash',
            syncedAt: 1000,
            lastSyncAt: 1000,
          }),
        );
        localStorage.setItem(
          'lalista:dropbox-token',
          JSON.stringify({
            access: 'access-0',
            expiresAt: Date.now() + 3_600_000,
            refresh: 'refresh-0',
            account: 'sam@example.com',
          }),
        );
      },
      {
        session: JSON.stringify({
          schemaVersion: 1,
          ...JSON.parse(save()),
          format: undefined,
          savedAt: undefined,
        }),
      },
    );
    await page.goto('progress/');
    await expect
      .poll(async () => (await stored(page, 'lalista:session')).notepad, LONG)
      .toBe('from the laptop');
    const link = await stored(page, 'lalista:cloud');
    expect(link.provider).toBe('dropbox');
    expect(link.name).toBe(FILE);
    expect(await page.evaluate(() => localStorage.getItem('lalista:dropbox-token'))).toBeNull();
  });
});
