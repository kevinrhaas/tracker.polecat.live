// -----------------------------------------------------------------------
// sources/schema.js — the backend-agnostic description of a Tracker
// workspace: which tables exist, and the marker that lets an adapter
// recognise "this is a Tracker workspace".
//
// Deliberately free of any Store / DOM import so every adapter (local,
// Firebase) builds against this one description and nothing else.
// -----------------------------------------------------------------------

// Bump when the shape below changes in a way an older client couldn't read.
export const SCHEMA_VERSION = 1;

// The app that owns a workspace. Workspaces written before the rename say
// 'jobtracker'; both are ours (isOwnApp).
export const APP_ID = 'tracker';

// Entity tables that make up a workspace. Each row is stored whole.
export const WORKSPACE_TABLES = [
  { name:'jobs' },
  { name:'savedViews' },
  { name:'campaigns' },
  { name:'dashboards' },
];

export const TABLE_NAMES = WORKSPACE_TABLES.map(t=>t.name);

// ---- snapshot shape ------------------------------------------------------
// { app, schemaVersion, tables:{ jobs:[…rows], … }, meta, settings, workspace }
export function emptySnapshot(){
  const tables = {}; TABLE_NAMES.forEach(t=>tables[t]=[]);
  return { app:APP_ID, schemaVersion:SCHEMA_VERSION, tables, meta:{}, settings:{}, workspace:{} };
}

export function isOwnApp(app){ return app === APP_ID || app === 'jobtracker'; }
