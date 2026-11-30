// -----------------------------------------------------------------------
// cloudfiles.js — attachment bytes shared through Firebase Cloud Storage.
//
// idb.js keeps every file's bytes in this browser (IndexedDB). When the app
// is signed in to a cloud workspace and FIREBASE.storage is on, idb.js also
// hands the bytes to this module, so everyone in the workspace can open them:
//
//   gs://<bucket>/<collection>/<workspaceId>/files/<blobId>
//
// <collection> is `workspaces` (production) or `workspaces_dev` (previews),
// the same split as Firestore, and storage.rules lets only that workspace's
// members read or write its files. Calls go over the Storage REST API with the
// person's Firebase ID token, like sources/firebase.js does for Firestore, so
// no extra SDK is loaded.
//
// Uploads that fail (offline, quota) are not lost: the bytes stay local, the
// id is not marked as shared, and backfill() retries on the next start or
// when the connection returns.
// -----------------------------------------------------------------------

import { FIREBASE } from './firebase-config.js';
import { currentConfig, syncState } from './sync.js';

const API = 'https://firebasestorage.googleapis.com/v0/b/';
const SHARED_KEY = 'jt.files.shared.v1';   // { "<coll>/<wid>": [blobId, …] }

function bucket(){ return String(FIREBASE.storage?.bucket || '').trim(); }

/** The open cloud workspace's file folder, or null when files stay local. */
export function cloudTarget(){
  if(!FIREBASE.storage?.enabled || !bucket()) return null;
  if(syncState().sourceId !== 'firebase') return null;
  const cfg = currentConfig();
  if(!cfg?.workspaceId || typeof cfg.getIdToken !== 'function') return null;
  const coll = cfg.collection === 'workspaces_dev' ? 'workspaces_dev' : 'workspaces';
  return { folder:`${coll}/${cfg.workspaceId}`, getIdToken:cfg.getIdToken };
}
/** Are files shared with the workspace right now? */
export const cloudFilesOn = () => !!cloudTarget();

const objUrl = (t, id) => `${API}${encodeURIComponent(bucket())}/o/${encodeURIComponent(`${t.folder}/files/${id}`)}`;
async function authed(t){ return { Authorization:`Firebase ${await t.getIdToken()}` }; }

// ---- which blob ids this browser knows are already in the cloud ---------
function readShared(){ try{ return JSON.parse(localStorage.getItem(SHARED_KEY) || '{}') || {}; }catch{ return {}; } }
function sharedSet(t){ return new Set(readShared()[t.folder] || []); }
function markShared(t, id, on = true){
  const all = readShared(); const s = new Set(all[t.folder] || []);
  if(on) s.add(id); else s.delete(id);
  all[t.folder] = [...s];
  try{ localStorage.setItem(SHARED_KEY, JSON.stringify(all)); }catch{}
}

/** Upload (or overwrite) one file. Resolves true when it is in the cloud. */
export async function uploadBlob(id, blob){
  const t = cloudTarget(); if(!t || !blob) return false;
  try{
    const url = `${API}${encodeURIComponent(bucket())}/o?name=${encodeURIComponent(`${t.folder}/files/${id}`)}`;
    const res = await fetch(url, { method:'POST', body:blob,
      headers:{ ...(await authed(t)), 'Content-Type': blob.type || 'application/octet-stream' } });
    if(!res.ok) throw new Error(`upload ${res.status}`);
    markShared(t, id);
    return true;
  }catch(err){ console.warn('[Tracker] file upload', id, err); return false; }
}

/** Download one file's bytes, or null if the workspace has none for it. */
export async function downloadBlob(id){
  const t = cloudTarget(); if(!t) return null;
  try{
    const res = await fetch(`${objUrl(t, id)}?alt=media`, { headers: await authed(t) });
    if(!res.ok) return null;
    markShared(t, id);
    return await res.blob();
  }catch(err){ console.warn('[Tracker] file download', id, err); return null; }
}

/** Remove one file from the workspace (a missing file is fine). */
export async function removeBlob(id){
  const t = cloudTarget(); if(!t) return;
  try{
    const res = await fetch(objUrl(t, id), { method:'DELETE', headers: await authed(t) });
    if(res.ok || res.status === 404) markShared(t, id, false);
  }catch(err){ console.warn('[Tracker] file delete', id, err); }
}

/**
 * Share every file this browser holds that the workspace does not have yet:
 * files added before sharing was on, and uploads that failed earlier.
 * `ids` lists the workspace's blob ids; `getLocal(id)` reads local bytes.
 */
let _backfilling = null;
export function backfill(ids, getLocal){
  const t = cloudTarget(); if(!t) return Promise.resolve(0);
  _backfilling ??= (async () => {
    let n = 0;
    try{
      const done = sharedSet(t);
      for(const id of ids){
        if(done.has(id)) continue;
        const blob = await getLocal(id);
        if(blob && await uploadBlob(id, blob)) n++;
      }
    }finally{ _backfilling = null; }
    return n;
  })();
  return _backfilling;
}
