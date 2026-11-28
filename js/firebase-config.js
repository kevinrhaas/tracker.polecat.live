// -----------------------------------------------------------------------
// firebase-config.js — Tracker's two Firebase projects and the switch that
// picks one. Mirrors 4D Chicago's js/sign-in-config.js (kevinrhaas/chicago).
//
//   prod — production, served at the site root (/app/).
//   dev  — the /dev/ and /stage/ previews, so work in progress never reads or
//          writes the real workspace.
//
// A Firebase web config is public by design: it names the project, it does
// not unlock it. What protects the data is the Firestore security rules in
// docs/FIREBASE.md (a workspace is readable only by its owner and the members
// the owner lists).
//
// Sign-in runs only on the hosts below. Anywhere else (a local serve, the
// smoke test, a Playwright page: navigator.webdriver) it stays off and the app
// is exactly the local-only app it always was, so tests never hit a login.
// Add `?firebase=dev` on localhost to try the dev project locally (localhost is
// an authorised domain on both projects).
// -----------------------------------------------------------------------

export const FIREBASE = {
  enabled: true,
  hosts: ['jobtracker.polecat.live', 'tracker.polecat.live'],
  // The ways in, each also switched on in the console (Authentication →
  // Sign-in method). 'google' and 'microsoft' are the big buttons; 'password'
  // (email + password, with reset and verification) sits under them.
  providers: ['google', 'microsoft', 'password'],
  projects: {
    prod: {
      apiKey: 'AIzaSyDXBUjzUBeILEFqAaUnCMGAsgFCy0reuE4',
      authDomain: 'tracker-prod-73a87.firebaseapp.com',
      projectId: 'tracker-prod-73a87',
      appId: '1:963143673210:web:1e706537a898d32703e2c3',
    },
    dev: {
      apiKey: 'AIzaSyCe5P8LEPqw3BJB6IMpqEJXc1VQ-hF7_PI',
      authDomain: 'tracker-dev-ace7e.firebaseapp.com',
      projectId: 'tracker-dev-ace7e',
      appId: '1:452679851930:web:118cc6c73e8fb94308e423',
    },
  },
};

/** Is a project's config complete enough to start Firebase? */
export function configured(p = {}){
  return ['apiKey', 'authDomain', 'projectId', 'appId'].every(k => String(p[k] || '').trim());
}

/** Which project this page uses: 'dev' on the previews, 'prod' at the root. */
export function stageOf(pathname = ''){
  return /^\/(dev|stage)\//.test(pathname) ? 'dev' : 'prod';
}

/**
 * Should this page sign in, and to which project? Pure, so it is testable.
 * Returns { mode:'on'|'off'|'robot', stage, project }.
 */
export function firebaseMode({ config = FIREBASE, hostname = '', pathname = '', search = '', webdriver = false } = {}){
  let forced = '';
  try{ forced = new URLSearchParams(search).get('firebase') || ''; }catch{ /* no URL */ }
  const local = hostname === 'localhost' || hostname === '127.0.0.1';
  const stage = (local && (forced === 'dev' || forced === 'prod')) ? forced : stageOf(pathname);
  const project = config.projects?.[stage] || {};
  const hostOk = (config.hosts || []).includes(hostname) || (local && !!forced);
  const on = !!config.enabled && configured(project) && hostOk;
  if(!on) return { mode:'off', stage, project };
  if(webdriver) return { mode:'robot', stage, project };
  return { mode:'on', stage, project };
}
