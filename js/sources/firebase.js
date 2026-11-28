// -----------------------------------------------------------------------
// sources/firebase.js — the Firebase (Cloud Firestore) DataSource.
//
// Tracker's only remote. It speaks Firestore's REST API with the signed-in
// person's Firebase ID token (auth.js), the same way 4D Chicago's
// visitor-store.js does: the SDK is about a megabyte and this is a handful of
// document reads and batched writes.
//
// Layout, in the project's default database:
//   workspaces/{wid}                  one per workspace: owner, ownerEmail,
//                                     members (lower-case emails), name, app,
//                                     schemaVersion, rev, writer, updatedAt,
//                                     and the singletons (meta, settings,
//                                     workspace) as JSON strings.
//   workspaces/{wid}/{table}/{rowId}  one document per row of jobs,
//                                     savedViews, campaigns, dashboards:
//                                     { data: <the row as JSON>, updatedAt }.
// A person's own workspace id is their uid. The rules in docs/FIREBASE.md let
// the owner and the listed members read and write, and only the owner change
// who the members are.
//
// save() writes only rows that changed since the last load/save (and deletes
// the rows that went away), so an edit costs a couple of writes, not the
// whole workspace — the free plan allows 20,000 writes a day.
//
// cfg = { projectId, collection, workspaceId, getIdToken }
//
// One Firebase project holds both environments: production's workspaces live
// in `workspaces`, the /dev/ and /stage/ previews' in `workspaces_dev`
// (cfg.collection, picked by firebaseMode()).
// -----------------------------------------------------------------------

import { TABLE_NAMES, APP_ID, SCHEMA_VERSION, emptySnapshot } from './schema.js';

const BATCH = 400;   // Firestore allows 500 writes per commit

const COLLECTIONS = ['workspaces', 'workspaces_dev'];
/** The top-level collection for this environment (production by default). */
export const coll = cfg => COLLECTIONS.includes(cfg?.collection) ? cfg.collection : 'workspaces';

const base = projectId =>
  `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
const docName = (projectId, path) => `projects/${projectId}/databases/(default)/documents/${path}`;

const str = v => ({ stringValue: String(v ?? '') });
const int = v => ({ integerValue: String(Math.trunc(Number(v) || 0)) });
const arr = list => ({ arrayValue: { values: (list || []).map(str) } });

/** A Firestore REST value, as plain JavaScript. */
export function fromValue(v){
  if(!v || typeof v !== 'object') return null;
  if('stringValue' in v) return v.stringValue;
  if('integerValue' in v) return Number(v.integerValue);
  if('doubleValue' in v) return v.doubleValue;
  if('booleanValue' in v) return v.booleanValue;
  if('timestampValue' in v) return v.timestampValue;
  if('nullValue' in v) return null;
  if('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  if('mapValue' in v) return fromFields(v.mapValue.fields);
  return null;
}
export function fromFields(fields = {}){
  const out = {};
  for(const [k, v] of Object.entries(fields || {})) out[k] = fromValue(v);
  return out;
}
const parse = (s, fallback) => { try{ return s ? JSON.parse(s) : fallback; }catch{ return fallback; } };

// The last-synced JSON of every row, per workspace, so save() sends a diff.
const synced = new Map();   // key `${projectId}/${wid}` → { table: Map(id → json) }
// A row id as a Firestore document id (no slashes, never '.' or '..').
const docId = id => String(id).replace(/\//g, '_').replace(/^\.\.?$/, '_');
const keyOf = cfg => `${cfg.projectId}/${coll(cfg)}/${cfg.workspaceId}`;
function remember(cfg, snapshot){
  const m = {};
  TABLE_NAMES.forEach(t => {
    m[t] = new Map((snapshot.tables[t] || []).filter(r => r && r.id).map(r => [String(r.id), JSON.stringify(r)]));
  });
  synced.set(keyOf(cfg), m);
}

async function call(cfg, path, { method = 'GET', body, query = '' } = {}){
  if(!cfg || !cfg.projectId || !cfg.workspaceId || typeof cfg.getIdToken !== 'function') throw new Error('Not signed in');
  const token = await cfg.getIdToken();
  let res;
  try{
    res = await fetch(`${base(cfg.projectId)}${path}${query}`, {
      method,
      headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
  }catch(e){ throw new Error('Could not reach Firebase: ' + (e.message || e)); }
  if(res.status === 404) return { notFound:true };
  const json = await res.json().catch(() => ({}));
  if(res.status === 401 || res.status === 403) throw new Error('Firebase refused access to this workspace (' + (json?.error?.message || res.status) + ')');
  if(!res.ok) throw new Error(`Firebase ${res.status}: ${json?.error?.message || 'request failed'}`);
  return json;
}

const commit = (cfg, writes) => call(cfg, ':commit', { method:'POST', body:{ writes } });

async function listAll(cfg, table){
  const rows = [];
  let pageToken = '';
  do{
    const q = `?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const r = await call(cfg, `/${coll(cfg)}/${encodeURIComponent(cfg.workspaceId)}/${table}`, { query:q });
    if(r.notFound) break;
    (r.documents || []).forEach(d => {
      const row = parse(fromFields(d.fields).data, null);
      if(row && row.id) rows.push(row);
    });
    pageToken = r.nextPageToken || '';
  }while(pageToken);
  return rows;
}

async function getWorkspace(cfg){
  const r = await call(cfg, `/${coll(cfg)}/${encodeURIComponent(cfg.workspaceId)}`);
  if(r.notFound) return null;
  return fromFields(r.fields);
}

function workspaceFields(snapshot, cfg, extra = {}){
  return {
    app: str(APP_ID),
    schemaVersion: int(SCHEMA_VERSION),
    meta: str(JSON.stringify(snapshot?.meta || {})),
    settings: str(JSON.stringify(snapshot?.settings || {})),
    workspace: str(JSON.stringify(snapshot?.workspace || {})),
    updatedAt: int(Date.now()),
    ...extra,
  };
}

/** Workspaces this person can open: their own and any that list their email. */
export async function listWorkspaces(cfg, { uid, emailLower }){
  const out = [];
  const own = await getWorkspace({ ...cfg, workspaceId: uid }).catch(() => null);
  if(own) out.push({ id: uid, own: true, name: own.name || 'My workspace', ownerEmail: own.ownerEmail || '', updatedAt: own.updatedAt || 0, members: own.members || [] });
  if(emailLower){
    const r = await call({ ...cfg, workspaceId: uid }, ':runQuery', { method:'POST', body:{ structuredQuery:{
      from: [{ collectionId: coll(cfg) }],
      where: { fieldFilter:{ field:{ fieldPath:'members' }, op:'ARRAY_CONTAINS', value: str(emailLower) } },
      limit: 50,
    } } }).catch(err => { console.warn('[Tracker] shared workspaces', err); return []; });
    (Array.isArray(r) ? r : []).forEach(x => {
      if(!x.document) return;
      const id = x.document.name.split('/').pop();
      if(id === uid) return;
      const f = fromFields(x.document.fields);
      out.push({ id, own: false, name: f.name || 'Shared workspace', ownerEmail: f.ownerEmail || '', updatedAt: f.updatedAt || 0, members: f.members || [] });
    });
  }
  return out;
}

/** Create the person's own (empty) workspace document. */
export async function createWorkspace(cfg, { uid, email, name }){
  return commit({ ...cfg, workspaceId: uid }, [{
    update: { name: docName(cfg.projectId, `${coll(cfg)}/${uid}`), fields: workspaceFields({}, cfg, {
      owner: str(uid), ownerEmail: str((email || '').toLowerCase()), members: arr([]),
      name: str(name || 'My workspace'), rev: int(0), writer: str(''),
    }) },
    currentDocument: { exists: false },
  }]);
}

/** Owner only: set who else may open the workspace (lower-case emails). */
export async function setMembers(cfg, emails){
  const clean = [...new Set((emails || []).map(e => String(e).trim().toLowerCase()).filter(Boolean))].slice(0, 100);
  await commit(cfg, [{
    update: { name: docName(cfg.projectId, `${coll(cfg)}/${cfg.workspaceId}`), fields: { members: arr(clean) } },
    updateMask: { fieldPaths: ['members'] },
    currentDocument: { exists: true },
  }]);
  return clean;
}

/**
 * Owner only: ask the mail function (firebase/functions) to email `email` an
 * invite to this workspace, opening the app at `path`. The rules allow it only
 * for someone already on the member list; returns the request's id.
 */
export async function requestInvite(cfg, { email, uid, path = '/app/' }){
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await commit(cfg, [{
    update: { name: docName(cfg.projectId, `${coll(cfg)}/${cfg.workspaceId}/invites/${id}`), fields: {
      email: str(String(email || '').trim().toLowerCase()), uid: str(uid), path: str(String(path).slice(0, 40)),
    } },
    updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  }]);
  return id;
}

/** What the mail function did with an invite request: { status, error } or {} while it works. */
export async function readInvite(cfg, id){
  const r = await call(cfg, `/${coll(cfg)}/${encodeURIComponent(cfg.workspaceId)}/invites/${encodeURIComponent(id)}`);
  if(r.notFound) return {};
  const f = fromFields(r.fields);
  return { status: f.status || '', error: f.error || '' };
}

/** Owner only: rename the workspace. */
export async function renameWorkspace(cfg, name){
  await commit(cfg, [{
    update: { name: docName(cfg.projectId, `${coll(cfg)}/${cfg.workspaceId}`), fields: { name: str(String(name || '').slice(0, 120)) } },
    updateMask: { fieldPaths: ['name'] },
    currentDocument: { exists: true },
  }]);
}

export const firebaseSource = {
  id: 'firebase',
  label: 'Firebase',
  blurb: 'Your team’s shared workspace in Cloud Firestore. Sign in and every change is saved and shared automatically.',
  icon: 'db',
  accent: 'var(--brand)',
  browserProvision: true,
  local: false,
  fields: [],
  docsUrl: '',

  async test(cfg){ try{ await getWorkspace(cfg); return { ok:true }; }catch(e){ return { ok:false, error:e.message }; } },

  async probe(cfg){
    const ws = await getWorkspace(cfg);
    if(!ws) return { state:'empty', tables:[] };
    // A workspace that has never been pushed to has rev 0 and no rows.
    const tables = [];
    for(const t of TABLE_NAMES){ tables.push({ name:t, count:(await listAll(cfg, t)).length }); }
    const anyRows = tables.some(t => t.count > 0);
    return { state: (ws.rev || anyRows) ? 'polecat' : 'empty', app: ws.app || APP_ID, schemaVersion: ws.schemaVersion || SCHEMA_VERSION, tables, workspace: ws };
  },
  async provision(){ return { ok:true }; },
  async summarize(cfg){ return this.probe(cfg); },

  async head(cfg){
    try{
      const ws = await getWorkspace(cfg);
      return { rev: ws && ws.rev != null ? Number(ws.rev) : null, writer: ws?.writer || null };
    }catch{ return { rev:null, writer:null }; }
  },

  async drop(){ return { ok:false, error:'Deleting a Firebase workspace is done in the Firebase console.' }; },

  async load(cfg){
    const ws = await getWorkspace(cfg);
    const snap = emptySnapshot();
    if(!ws) throw new Error('That workspace does not exist (or you are not a member).');
    for(const t of TABLE_NAMES) snap.tables[t] = await listAll(cfg, t);
    snap.meta = parse(ws.meta, {});
    snap.settings = parse(ws.settings, {});
    snap.workspace = parse(ws.workspace, {});
    snap.schemaVersion = ws.schemaVersion || SCHEMA_VERSION;
    snap.syncRev = ws.rev != null ? Number(ws.rev) : null;
    snap.syncWriter = ws.writer || null;
    snap.info = { name: ws.name || '', owner: ws.owner || '', ownerEmail: ws.ownerEmail || '', members: ws.members || [] };
    remember(cfg, snap);
    return snap;
  },

  async save(cfg, snapshot, sync){
    try{
      const prev = synced.get(keyOf(cfg)) || null;
      const writes = [];
      const wsPath = `${coll(cfg)}/${cfg.workspaceId}`;
      TABLE_NAMES.forEach(t => {
        const seen = new Set();
        const before = prev?.[t] || new Map();
        (snapshot.tables[t] || []).forEach(row => {
          if(!row || !row.id) return;
          const id = String(row.id);
          seen.add(id);
          const json = JSON.stringify(row);
          if(before.get(id) === json) return;
          writes.push({ update: { name: docName(cfg.projectId, `${wsPath}/${t}/${docId(id)}`),
            fields: { data: str(json), updatedAt: int(row.updatedAt || Date.now()) } } });
        });
        // Rows gone since the last sync. Without a baseline (a first push
        // after reconnecting), nothing is deleted: the push only adds/updates.
        if(prev) before.forEach((_, id) => { if(!seen.has(id)) writes.push({ delete: docName(cfg.projectId, `${wsPath}/${t}/${docId(id)}`) }); });
      });
      for(let i = 0; i < writes.length; i += BATCH) await commit(cfg, writes.slice(i, i + BATCH));
      // The workspace document last: singletons plus the revision stamp that
      // head() reads for conflict detection.
      const extra = {};
      const mask = ['app', 'schemaVersion', 'meta', 'settings', 'workspace', 'updatedAt'];
      if(sync && sync.rev != null){ extra.rev = int(sync.rev); extra.writer = str(sync.writer || ''); mask.push('rev', 'writer'); }
      await commit(cfg, [{
        update: { name: docName(cfg.projectId, wsPath), fields: workspaceFields(snapshot, cfg, extra) },
        updateMask: { fieldPaths: mask },
        currentDocument: { exists: true },
      }]);
      remember(cfg, snapshot);
      return { ok:true, writes: writes.length };
    }catch(e){ return { ok:false, error:e.message }; }
  },
};
