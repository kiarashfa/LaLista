// Cloud save in a real browser. Dropbox, Google sign-in and Drive are faked at the network
// (cloud-stub.ts, shared with the other projects), so no test reaches a real cloud.
//
//   PUBLIC_DROPBOX_APP_KEY=test PUBLIC_GOOGLE_CLIENT_ID=test npm run build
//   npm run test:e2e   (node --test e2e/*.e2e.mjs)
//
// Needs Google Chrome (the library drives the installed browser) and a build made with the two
// ids above (a cloud button only shows when its id is set).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright-core';
import { dropboxReturnScript, stubCloud } from './cloud-stub.ts';

const PORT = 4331;
const BASE = `http://localhost:${PORT}`;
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

let server;
let browser;

before(async () => {
  server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], {
    shell: true,
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  browser = await chromium.launch({ channel: 'chrome' });
});
after(async () => {
  await browser?.close();
  if (server) spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
});

const until = async (check, ms = 25000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.fail('timed out waiting');
};
const stored = async (page, key) =>
  JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? 'null');

describe('cloud save', () => {
  test('coming back from Dropbox loads the one save found there', async () => {
    const page = await (await browser.newContext()).newPage();
    const cloud = await stubCloud(page);
    cloud.put(FILE, save('from the laptop'));
    await page.addInitScript(
      ...dropboxReturnScript({ pkceKey: PKCE, context: { intent: 'start' }, link: false }),
    );
    await page.goto(`${BASE}/progress/?code=code-1&state=state-1`);
    await page.getByText('Welcome back, Ann').waitFor();
    assert.match(cloud.tokenBodies[0], /code_verifier=verifier-1/);
    const link = await stored(page, 'lalista:cloud');
    assert.equal(link.provider, 'dropbox');
    assert.equal(link.name, FILE);
    assert.equal(link.linked, true);
    assert.equal((await stored(page, 'lalista:session')).notepad, 'from the laptop');
    assert.equal(cloud.uploads.length, 0, 'loading a save must not upload');
    await page.close();
  });

  test('changes are saved to the cloud by themselves, and another device is merged in', async () => {
    const page = await (await browser.newContext()).newPage();
    const cloud = await stubCloud(page);
    cloud.put(FILE, save());
    await page.addInitScript(
      ...dropboxReturnScript({ pkceKey: PKCE, context: { intent: 'start' }, link: false }),
    );
    await page.goto(`${BASE}/progress/?code=code-1&state=state-1`);
    await page.getByText('Welcome back, Ann').waitFor();
    // An edit here is uploaded after the debounce.
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('lalista:session'));
      s.notepad = 'written here';
      localStorage.setItem('lalista:session', JSON.stringify(s));
      localStorage.setItem('lalista:modifiedAt', String(Date.now()));
      dispatchEvent(new Event('lalista:changed'));
    });
    await until(() => cloud.uploads.length >= 1);
    assert.equal(JSON.parse(cloud.uploads.at(-1)).notepad, 'written here');
    // Another device saves: it is pulled in when a page opens (the arrival check, forced here).
    cloud.put(FILE, save('from the laptop'));
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await until(async () => (await stored(page, 'lalista:session')).notepad === 'from the laptop');
    await page.close();
  });

  test('a connection made by the older version keeps working', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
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
    await page.goto(`${BASE}/progress/`);
    await until(async () => (await stored(page, 'lalista:session')).notepad === 'from the laptop');
    const link = await stored(page, 'lalista:cloud');
    assert.equal(link.provider, 'dropbox');
    assert.equal(link.name, FILE);
    assert.equal(await page.evaluate(() => localStorage.getItem('lalista:dropbox-token')), null);
    await context.close();
  });
});
