// -----------------------------------------------------------------------
// sources/index.js — the DataSource registry.
//
// Two backends: Local (this browser) and Firebase (the team's shared
// workspace in Cloud Firestore, opened by signing in — see auth.js).
// sync.js is generic over the sources/base.js contract.
// -----------------------------------------------------------------------

import { localSource } from './local.js';
import { firebaseSource } from './firebase.js';

// Order = order shown in the picker. Local first (the default), then remotes.
export const SOURCES = [ localSource, firebaseSource ];

// Just the connectable remotes (Local is the always-present fallback).
export const REMOTE_SOURCES = SOURCES.filter(s=>!s.local);

export function sourceById(id){ return SOURCES.find(s=>s.id===id) || null; }

export { localSource };
