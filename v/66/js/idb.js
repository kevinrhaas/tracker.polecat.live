// -----------------------------------------------------------------------
// idb.js — tiny promise-based wrapper around a single-object-store
// IndexedDB database that holds attachment file bytes.
//
// Deliberately kept separate from js/store.js (localStorage): binaries are
// too heavy for a synchronous, few-MB-quota JSON blob, and keeping them out
// of it means the exportable workspace JSON stays text-only and portable.
// Attachment *metadata* (name, size, type, tags, …) still lives on the job
// in js/store.js — this module only ever stores/returns a Blob keyed by
// that attachment's id.
//
// In a shared cloud workspace this is also a cache in front of Cloud Storage
// (js/cloudfiles.js): every put is uploaded for the team, and a get that this
// browser does not have, or holds an older copy of, is fetched from the cloud.
// -----------------------------------------------------------------------
import { cloudTarget, uploadBlob, downloadBlob, removeBlob, backfill } from './cloudfiles.js';

const DB_NAME = 'jt-files';
const DB_VERSION = 1;
const STORE = 'blobs';

let dbPromise = null;
function openDB(){
  if(dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject)=>{
    if(typeof indexedDB === 'undefined'){ reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = ()=>{ req.result.createObjectStore(STORE); };
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error);
  });
  return dbPromise;
}
async function store(mode){
  const db = await openDB();
  return db.transaction(STORE, mode).objectStore(STORE);
}
function wrap(req){
  return new Promise((resolve, reject)=>{
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error);
  });
}

// Entries are { blob, at } (when this browser wrote or fetched them); older
// entries are a bare Blob, which only ever came from this browser itself.
async function readLocal(id){
  try{
    const v = await wrap((await store('readonly')).get(id));
    if(!v) return null;
    return v instanceof Blob ? { blob:v, at:Infinity } : v;
  }catch{ return null; }
}
async function writeLocal(id, blob){
  try{ await wrap((await store('readwrite')).put({ blob, at:Date.now() }, id)); return true; }
  catch{ return false; }
}

// Store a file's bytes under `id` (an attachment id). Never throws — a
// failure (e.g. Safari private mode, quota) just means preview/download
// degrade to "not available", the same as a pre-IndexedDB attachment.
// In a cloud workspace the bytes are uploaded too; the returned promise
// settles once both are done.
export async function putBlob(id, blob){
  const ok = await writeLocal(id, blob);
  if(cloudTarget()) await uploadBlob(id, blob);
  return ok;
}
// `since` (optional) is when the file last changed (the attachment's ts):
// a local copy older than that is refreshed from the cloud.
export async function getBlob(id, since = 0){
  const local = await readLocal(id);
  if(local && (!cloudTarget() || local.at >= since)) return local.blob;
  const remote = await downloadBlob(id);
  if(remote){ await writeLocal(id, remote); return remote; }
  return local ? local.blob : null;
}
export async function deleteBlob(id){
  try{ await wrap((await store('readwrite')).delete(id)); }catch{}
  if(cloudTarget()) await removeBlob(id);
}
/** Delete an attachment's file and every archived version's file. */
export async function deleteAttachmentBlobs(a){
  if(!a) return;
  await Promise.all([a.id, ...(a.versions || []).map(v => v.blobId)].filter(Boolean).map(deleteBlob));
}
// Local only: "Reset all local data" never deletes the team's files.
export async function clearBlobs(){
  try{ await wrap((await store('readwrite')).clear()); }catch{}
}

/** Upload every local file of these attachments the workspace lacks. */
export function shareLocalFiles(attachments = []){
  if(!cloudTarget()) return Promise.resolve(0);
  const ids = [];
  for(const a of attachments){
    if(!a.mock) ids.push(a.id);
    for(const v of (a.versions || [])) if(!v.mock && v.blobId) ids.push(v.blobId);
  }
  return backfill(ids, async id => (await readLocal(id))?.blob || null);
}
