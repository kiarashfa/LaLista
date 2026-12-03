// Cloud save settings of this app. The cloud code itself is shared (types.ts, engine.ts, ...).
// Keep this file small: pages that only show the status import it. Never rename the file or the
// keys: visitors who connected a cloud already have saves and settings under these names.

import { saveFileName } from '../../types/profile';
import { withBase } from '../paths';
import type { CloudConfig, CloudState } from './types.ts';

const CHANGED_KEY = 'lalista:modifiedAt';

/** The connection an older version kept (one link plus a token per provider), once. */
function olderConnection(): CloudState | null {
  try {
    const read = <T>(key: string) => JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
    const link = read<{
      provider?: string;
      fileId?: string;
      account?: string | null;
      syncedAt?: number;
      lastSyncAt?: number;
    }>('lalista:cloud');
    const provider =
      link?.provider === 'gdrive' ? 'google' : link?.provider === 'dropbox' ? 'dropbox' : null;
    const profile = read<{ profile?: { name?: string } }>('lalista:session')?.profile?.name;
    if (!link || !provider || !profile) return null;
    const tokenKey = provider === 'google' ? 'lalista:gdrive-token' : 'lalista:dropbox-token';
    const t = read<{ token?: string; access?: string; expiresAt?: number; refresh?: string }>(
      tokenKey,
    );
    localStorage.removeItem(tokenKey);
    const access = t?.token ?? t?.access;
    return {
      provider,
      account: link.account ? { name: '', email: link.account } : null,
      savedAt: link.syncedAt ? new Date(link.syncedAt).toISOString() : null,
      syncedAt: link.lastSyncAt ? new Date(link.lastSyncAt).toISOString() : null,
      // The version tags changed: the first sync compares again and merges what differs.
      rev: null,
      file: provider === 'google' ? (link.fileId ?? null) : null,
      // The old link did not keep the file's name: it is the profile's own file name.
      name: saveFileName(profile),
      token: access ? { access, expires: t?.expiresAt ?? 0 } : null,
      refresh: provider === 'dropbox' ? (t?.refresh ?? null) : null,
      problem: null,
    };
  } catch {
    return null;
  }
}

export const cloudConfig: CloudConfig = {
  // One file per profile (lalista-progress-<name>.json); fileName is only the fallback.
  fileName: 'lalista-progress.json',
  filePrefix: 'lalista-progress-',
  keys: { cloud: 'lalista:cloud', changed: CHANGED_KEY, pkce: 'lalista:dropbox-pending' },
  events: { cloud: 'lalista:cloud', changed: 'lalista:changed' },
  googleClientId: import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || '',
  dropboxAppKey: import.meta.env.PUBLIC_DROPBOX_APP_KEY || '',
  // Must match a Redirect URI registered in the Dropbox App Console exactly.
  redirectUri: () => `${location.origin}${withBase('/progress/')}`,
  // Progress is saved often while studying: wait a little longer, check on return after 30 s.
  autosave: { debounceMs: 8000, maxWaitMs: 45_000, recheckMs: 30_000 },
  // session.ts stamps this number (ms) when the progress changes.
  changedAt: () => Number(localStorage.getItem(CHANGED_KEY) ?? 0) || 0,
  legacy: olderConnection,
};
