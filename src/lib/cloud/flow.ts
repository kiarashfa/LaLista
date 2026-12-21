// What the visitor sees of cloud saving in LaLista: continue with a cloud, pick one of its
// profiles, link the current profile, and a status in phases. Built on the shared cloud code in
// this folder (engine.ts); the progress itself is merged by adapter.ts.

import { saveFileName } from '../../types/profile';
import { loadSession } from '../storage/session';
import { BROUGHT_IN_EVENT, type BroughtIn } from './adapter.ts';
import { cloudConfig } from './config.ts';
import {
  AVAILABLE,
  CloudError,
  connectDropbox,
  connectGoogle,
  disconnect,
  finishDropbox,
  isDropboxReturn,
  link,
  list,
  loadGoogle,
  PROVIDERS,
  startAutoSave,
  sync,
  syncStatus,
  type Provider,
  type RemoteFile,
} from './index.ts';
import { cloudState, unsaved, writeCloudState, type CloudState } from './state.ts';

export type ProviderId = Provider;

/** Why a sign-in was started. Dropbox leaves the page to sign in, so the intent travels along. */
export type ConnectIntent = 'start' | 'link' | 'reconnect';

/** A save file found in the visitor's cloud. */
export interface RemoteSave {
  id: string;
  /** The file's name in the cloud. */
  name: string;
  profileName: string;
  /** ISO timestamp of the last write. */
  modifiedAt: string;
}

export interface CloudProvider {
  id: ProviderId;
  /** Human name, e.g. "Google Drive". */
  label: string;
  /** Short phrase for where files live, used in UI copy. */
  location: string;
  /** Warms up the sign-in script so its window can open inside the visitor's tap. */
  preload(): void;
  list(): Promise<RemoteSave[]>;
}

/** A sign-in that just completed on this page load (Dropbox comes back by redirect). */
export interface RedirectResult {
  account: string | null;
  intent: ConnectIntent;
  /** Page to go back to after a reconnect (null = stay). */
  returnTo: string | null;
  /** The account the profile syncs with, when a reconnect must use that one. */
  expect: string | null;
  /** The provider's id of the account that signed in, and of the one expected (emails can repeat). */
  accountId: string | null;
  expectId: string | null;
}

export type SyncPhase =
  'off' | 'synced' | 'pending' | 'syncing' | 'needs-auth' | 'offline' | 'error';

export interface CloudLink {
  provider: ProviderId;
  account: string | null;
  /** Wall-clock time of the last successful sync (ms), 0 before the first. */
  lastSyncAt: number;
}

export interface SyncStatus {
  phase: SyncPhase;
  link: CloudLink | null;
  providerLabel: string | null;
  error: string | null;
  /** Set when the latest sync brought progress in from another device. */
  broughtIn: BroughtIn | null;
}

/** User-facing message for a failed cloud action; null for a plain cancel. */
export function cloudErrorMessage(e: unknown): string | null {
  if (e instanceof CloudError) {
    if (['popupClosed', 'googleUnfinished', 'denied'].includes(e.code)) return null;
    const reason = e.code === 'unreadable' ? e.params['reason'] : undefined;
    return typeof reason === 'string' ? reason : e.message;
  }
  if (e instanceof TypeError)
    return "Couldn't reach the cloud. Check your connection and try again.";
  return e instanceof Error ? e.message : 'Something went wrong. Please try again.';
}

/* Providers ------------------------------------------------------------------------------ */

const WHERE: Record<ProviderId, string> = {
  google: 'a private LaLista folder in your Google Drive',
  dropbox: 'the LaLista folder in your Dropbox (under Apps)',
};

const toSave = (f: RemoteFile): RemoteSave => ({
  id: f.id ?? f.name,
  name: f.name,
  profileName: f.props?.['profile'] ?? f.name.replace(/^lalista-progress-|\.json$/g, ''),
  modifiedAt: f.modifiedAt ?? '',
});

function provider(id: ProviderId): CloudProvider {
  return {
    id,
    label: PROVIDERS[id],
    location: WHERE[id],
    preload() {
      if (id === 'google') loadGoogle().catch(() => {});
    },
    async list() {
      return (await list()).map(toSave);
    },
  };
}

/** The clouds this build can use (a provider appears once its public id is set at build time). */
export function availableProviders(): CloudProvider[] {
  return (['google', 'dropbox'] as const).filter((id) => AVAILABLE[id]).map(provider);
}

export function getProvider(id: ProviderId): CloudProvider | null {
  return availableProviders().find((p) => p.id === id) ?? null;
}

/* Link and status ------------------------------------------------------------------------ */

const linked = (): CloudState | null => {
  const s = cloudState();
  return s && s.linked !== false ? s : null;
};

export function getLink(): CloudLink | null {
  const s = linked();
  return s
    ? {
        provider: s.provider,
        account: s.account?.email ?? null,
        lastSyncAt: Date.parse(s.syncedAt ?? s.savedAt ?? '') || 0,
      }
    : null;
}

/** True when this device has progress the cloud has not received yet. */
export const isCloudDirty = (): boolean => unsaved(linked());

let broughtIn: BroughtIn | null = null;

function compute(): SyncStatus {
  const s = linked();
  if (!s) return { phase: 'off', link: null, providerLabel: null, error: null, broughtIn: null };
  const live = syncStatus();
  let phase: SyncPhase;
  let error: string | null = null;
  if (live.state === 'saving') phase = 'syncing';
  else if (live.state === 'auth' || s.problem === 'auth') phase = 'needs-auth';
  // Google's hour is over: renewing needs a tap.
  else if (s.provider === 'google' && !(s.token && s.token.expires > Date.now()))
    phase = 'needs-auth';
  else if (live.state === 'error') {
    const offline = live.error.code === 'offline' || !navigator.onLine;
    phase = offline ? 'offline' : 'error';
    error = offline ? null : live.error.message;
  } else phase = unsaved(s) || s.problem === 'error' ? 'pending' : 'synced';
  return { phase, link: getLink(), providerLabel: PROVIDERS[s.provider], error, broughtIn };
}

let status: SyncStatus | null = null;
const listeners = new Set<(s: SyncStatus) => void>();
let watching = false;

export function getSyncStatus(): SyncStatus {
  return (status ??= compute());
}

/** Recomputes the status and tells subscribers. */
export function refreshSyncStatus(): void {
  status = compute();
  listeners.forEach((fn) => fn(status!));
}

export function subscribeSync(fn: (s: SyncStatus) => void): () => void {
  watch();
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function watch(): void {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  addEventListener(cloudConfig.events.cloud, refreshSyncStatus);
  addEventListener(cloudConfig.events.changed, refreshSyncStatus);
  addEventListener('online', refreshSyncStatus);
  addEventListener('storage', (e) => {
    if (e.key === cloudConfig.keys.cloud) refreshSyncStatus();
  });
  addEventListener(BROUGHT_IN_EVENT, (e) => {
    broughtIn = (e as CustomEvent<BroughtIn>).detail;
    refreshSyncStatus();
  });
}

/** Clears the one-shot "brought in progress" note once the page has shown it. */
export function acknowledgeBroughtIn(): void {
  broughtIn = null;
  refreshSyncStatus();
}

/** Wires up background syncing for this page. Safe to call more than once. */
export function startAutoSync(): void {
  if (typeof window === 'undefined') return;
  watch();
  if (linked()) startAutoSave();
}

/**
 * Sync now. With `interactive` (call ONLY from a tap) an expired sign-in is renewed first.
 * Resolves true when this device and the cloud are in step.
 */
export async function syncNow({ interactive = false } = {}): Promise<boolean> {
  const s = linked();
  if (!s) return false;
  if (!interactive && s.provider === 'google' && !(s.token && s.token.expires > Date.now())) {
    refreshSyncStatus();
    return false;
  }
  try {
    await sync({ interactive });
    return true;
  } catch (e) {
    // Dropbox's lasting access was revoked: sign in again (the page leaves and comes back).
    if (interactive && e instanceof CloudError && e.code === 'dropboxAgain') {
      const context = {
        intent: 'reconnect',
        returnTo: location.href,
        expect: s.account?.email,
        expectId: s.account?.id,
      };
      await connectDropbox({ link: false, context });
    }
    return false; // the status already says what went wrong
  }
}

/** Stops syncing on this device. The cloud copy stays where it is. */
export function unlink(): void {
  void disconnect();
}

/* Linking (all called from taps on the Progress page) ------------------------------------ */

/**
 * Signs in and lists the LaLista saves found in that cloud. `intent` says what happens next, so
 * Dropbox (which leaves the page) can resume it after sign-in.
 */
export async function connectAndList(
  id: ProviderId,
  intent: 'start' | 'link' = 'start',
): Promise<{ account: string | null; saves: RemoteSave[] }> {
  const p = provider(id);
  const known = cloudState();
  if (id === 'google') {
    await connectGoogle({
      link: false,
      ...(known?.account?.email ? { hint: known.account.email } : {}),
    });
  } else if (!(known?.provider === 'dropbox' && known.refresh)) {
    await connectDropbox({ link: false, context: { intent } });
    return new Promise<never>(() => {}); // the page is navigating away
  }
  return { account: cloudState()?.account?.email ?? null, saves: await p.list() };
}

/** Back from Dropbox: finishes the sign-in and says what the visitor had set out to do. */
export async function resumeRedirectConnect(): Promise<
  (RedirectResult & { providerId: ProviderId }) | null
> {
  if (!isDropboxReturn()) return null;
  const back = await finishDropbox();
  const context = (back.context ?? {}) as Partial<RedirectResult>;
  return {
    providerId: 'dropbox',
    account: back.account?.email ?? null,
    intent: context.intent ?? 'start',
    returnTo: context.returnTo ?? null,
    expect: context.expect ?? null,
    accountId: back.account?.id ?? null,
    expectId: context.expectId ?? null,
  };
}

/** After a reconnect sign-in: refuses a different account than the linked one, then syncs. */
export async function completeReconnect(
  result: Pick<RedirectResult, 'account' | 'expect' | 'accountId' | 'expectId'>,
): Promise<boolean> {
  const { account, expect, accountId, expectId } = result;
  // Ids decide when both are known (two accounts can share an email); older links compare emails.
  const other =
    accountId && expectId
      ? accountId !== expectId
      : !!expect && !!account && account.toLowerCase() !== expect.toLowerCase();
  if (other) {
    // Syncing with a different account would silently start a second copy there.
    await disconnect();
    throw new Error(
      `This profile syncs with ${expect ?? 'another account'}. Please sign in with that account.`,
    );
  }
  const name = cloudState()?.name;
  if (!name) return false;
  try {
    await link(name, 'merge');
    return true;
  } catch {
    return false;
  }
}

/** Loads a cloud save onto this device and keeps it in sync from now on. Returns the profile name. */
export async function loadFromCloud(
  _id: ProviderId,
  save: RemoteSave,
  _account: string | null,
): Promise<string> {
  const before = cloudState();
  try {
    await link(save.name, 'replace');
  } catch (e) {
    writeCloudState(before);
    throw e;
  }
  return loadSession().profile?.name ?? save.profileName;
}

/**
 * Starts syncing the current profile. If the cloud already holds a save with the same file name
 * the two are merged; otherwise a new save is created there.
 */
export async function linkCurrentProfile(
  _id: ProviderId,
  _account: string | null,
  saves: RemoteSave[],
): Promise<'created' | 'merged'> {
  const profile = loadSession().profile;
  if (!profile) throw new Error('Create or load a profile first.');
  const name = saveFileName(profile.name);
  const existing = saves.find((s) => s.name.toLowerCase() === name.toLowerCase());
  const before = cloudState();
  try {
    await link(existing?.name ?? name, 'merge');
  } catch (e) {
    writeCloudState(before);
    throw e;
  }
  return existing ? 'merged' : 'created';
}
