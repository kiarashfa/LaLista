// What this app saves to the cloud and how a cloud copy is merged in: the progress of one
// profile (src/lib/storage), merged three ways against the last version both sides agreed on.
// Loaded on demand with the cloud code.

import type { SessionState } from '../../types/progress';
import {
  buildSaveFile,
  parseSaveFile,
  SAVE_ERROR_MESSAGES,
  sessionFromSaveFile,
} from '../storage/saveFile';
import { applyLoadedSaveFile, loadSession, replaceSession } from '../storage/session';
import { CloudError } from './errors.ts';
import { deepEqual, mergeSessions } from './merge';
import { cloudState, unsaved } from './state.ts';
import type { CloudAdapter } from './types.ts';

/** The last version this device and the cloud agreed on (what makes merging safe). */
const BASE_KEY = 'lalista:cloudBase';
/** Fired on window when a sync brought in progress from another device (detail: how). */
export const BROUGHT_IN_EVENT = 'lalista:brought-in';
export type BroughtIn = 'pulled' | 'merged';

function getBase(): SessionState | null {
  try {
    return JSON.parse(localStorage.getItem(BASE_KEY) ?? 'null') as SessionState | null;
  } catch {
    return null;
  }
}

function setBase(state: SessionState): void {
  try {
    localStorage.setItem(BASE_KEY, JSON.stringify(state));
  } catch {
    // Storage full: without a base the next merge treats differences as changed on both sides,
    // still lossless, just less precise.
    localStorage.removeItem(BASE_KEY);
  }
}

function parse(text: string) {
  const parsed = parseSaveFile(text);
  if (!parsed.ok) {
    throw new CloudError('unreadable', { params: { reason: SAVE_ERROR_MESSAGES[parsed.error] } });
  }
  return parsed.file;
}

export const adapter: CloudAdapter<BroughtIn> = {
  exportText() {
    const local = loadSession();
    return local.profile ? JSON.stringify(buildSaveFile(local)) : null;
  },
  importText(text, mode) {
    const file = parse(text);
    if (mode === 'replace') {
      // Loading a save onto this device: it becomes this device's progress.
      applyLoadedSaveFile(file);
      return { imported: null, localAhead: false };
    }
    const remote = sessionFromSaveFile(file);
    const local = loadSession();
    const s = cloudState();
    // Never synced yet (just linked): merge without a base so nothing is dropped.
    const localDirty = unsaved(s) || !s?.savedAt;
    const base = s?.savedAt ? getBase() : null;
    const result = localDirty ? mergeSessions(base, local, remote) : remote;
    const changed = !deepEqual(result, local);
    if (changed) replaceSession(result);
    const how: BroughtIn = localDirty ? 'merged' : 'pulled';
    if (changed) dispatchEvent(new CustomEvent(BROUGHT_IN_EVENT, { detail: how }));
    return { imported: changed ? how : null, localAhead: !deepEqual(result, remote) };
  },
  synced(agreed) {
    try {
      setBase(sessionFromSaveFile(parse(agreed)));
    } catch {
      localStorage.removeItem(BASE_KEY);
    }
  },
  unlinked() {
    localStorage.removeItem(BASE_KEY);
  },
  fileProps() {
    const name = loadSession().profile?.name;
    return name ? { profile: name } : undefined;
  },
};
