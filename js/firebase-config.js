// -----------------------------------------------------------------------
// firebase-config.js — Tracker's Firebase project and the switch that picks
// its environment. Mirrors 4D Chicago's js/sign-in-config.js
// (kevinrhaas/chicago), which also runs live and dev from one project.
//
// One project, two sets of data:
//   prod — production, served at the site root (/app/): `workspaces`.
//   dev  — the /dev/ and /stage/ previews: `workspaces_dev`, so work in
//          progress never reads or writes the real workspaces.
// Sign-in accounts are shared: the same Google, Microsoft or email sign-in
// works on the live site and on the previews.
//
// A Firebase web config is public by design: it names the project, it does
// not unlock it. What protects the data is the Firestore security rules in
// docs/FIREBASE.md (a workspace is readable only by its owner and the members
// the owner lists).
//
// Sign-in runs only on the hosts below. Anywhere else (a local serve, the
// smoke test, a Playwright page: navigator.webdriver) it stays off and the app
// is exactly the local-only app it always was, so tests never hit a login.
// Add `?firebase=dev` on localhost to try it locally against the dev data
// (localhost is an authorised domain).
// -----------------------------------------------------------------------

export const FIREBASE = {
  enabled: true,
  hosts: ['tracker.polecat.live', 'jobtracker.polecat.live'],
  // The ways in, each also switched on in the console (Authentication →
  // Sign-in method). 'google' and 'microsoft' are the big buttons; 'password'
  // (email + password, with reset and verification) sits under them.
  providers: ['google', 'microsoft', 'password'],
  project: {
    apiKey: 'AIzaSyDXBUjzUBeILEFqAaUnCMGAsgFCy0reuE4',
    authDomain: 'tracker-prod-73a87.firebaseapp.com',
    projectId: 'tracker-prod-73a87',
    appId: '1:963143673210:web:1e706537a898d32703e2c3',
  },
  // Attachment files shared through Cloud Storage (js/cloudfiles.js), in
  // <collection>/<workspaceId>/files/ — rules in docs/FIREBASE.md. Needs the
  // project on the Blaze plan; off, files stay in each browser as before.
  storage: { enabled: true, bucket: 'tracker-prod-73a87.firebasestorage.app' },
  // Email (docs/FIREBASE.md § Email). Invites go through Tracker's mail
  // function (firebase/functions), which sends them with Resend from
  // noreply@mail.tracker.polecat.live — the same approach as the family
  // albums. Deployed 2026-11-28. Set `function` to false to fall back to
  // Firebase Authentication's own plain sign-in email for invites.
  mail: { function: true },
  // The Firestore collection each environment's workspaces live in.
  collections: { prod: 'workspaces', dev: 'workspaces_dev' },
  // Sign-in served from Tracker's own address (docs/FIREBASE.md § Sign-in on
  // Tracker's address). On these hosts Google's account chooser says
  // "continue to tracker.polecat.live" instead of the firebaseapp.com project
  // address, and Google and Microsoft come back to the same site, which Safari
  // and iPhones need. deploy.yml copies Firebase's helper pages to /__/auth/ at
  // every deploy; until they are there the page keeps the firebaseapp.com one.
  sameSiteAuth: ['tracker.polecat.live'],
};

/** The sign-in address a page on this host would like to use. Pure, so it is testable. */
export function authDomainFor(hostname = '', config = FIREBASE){
  return (config.sameSiteAuth || []).includes(hostname) ? hostname : config.project?.authDomain;
}

/** Is a project's config complete enough to start Firebase? */
export function configured(p = {}){
  return ['apiKey', 'authDomain', 'projectId', 'appId'].every(k => String(p[k] || '').trim());
}

/** Which environment this page uses: 'dev' on the previews, 'prod' at the root. */
export function stageOf(pathname = ''){
  return /^\/(dev|stage)\//.test(pathname) ? 'dev' : 'prod';
}

/**
 * Should this page sign in, and which data does it use? Pure, so it is testable.
 * Returns { mode:'on'|'off'|'robot', stage, project, collection }.
 */
export function firebaseMode({ config = FIREBASE, hostname = '', pathname = '', search = '', webdriver = false } = {}){
  let forced = '';
  try{ forced = new URLSearchParams(search).get('firebase') || ''; }catch{ /* no URL */ }
  const local = hostname === 'localhost' || hostname === '127.0.0.1';
  const stage = (local && (forced === 'dev' || forced === 'prod')) ? forced : stageOf(pathname);
  const project = config.project || {};
  const collection = config.collections?.[stage] || (stage === 'dev' ? 'workspaces_dev' : 'workspaces');
  const hostOk = (config.hosts || []).includes(hostname) || (local && !!forced);
  const on = !!config.enabled && configured(project) && hostOk;
  const out = { stage, project, collection };
  if(!on) return { mode:'off', ...out };
  if(webdriver) return { mode:'robot', ...out };
  return { mode:'on', ...out };
}
