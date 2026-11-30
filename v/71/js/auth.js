// -----------------------------------------------------------------------
// auth.js — sign-in with Firebase Authentication: Google, Microsoft, and
// email + password, plus email invites (sendInvite). Ported from 4D Chicago's js/sign-in.js (kevinrhaas/chicago)
// and fitted to Tracker's gate card.
//
// signInGate() runs once at boot, before the workspace loads:
//   • Firebase off for this page (see firebase-config.js) → resolves at once
//     with { how:'off' } and not one Firebase byte is fetched.
//   • Someone already signed in on this device → { how:'returning', account }.
//   • Otherwise the sign-in card is drawn into #app and the promise resolves
//     once they are in. Google and Microsoft use a popup (the whole page goes
//     to the provider and back when the browser blocks it).
//   • If the Firebase SDK cannot load at all, the card says so and offers
//     "Work offline on this device", which carries on in local-only mode.
//
// The account handed back carries getIdToken(), which sources/firebase.js
// sends with every Firestore call; the security rules do the protecting.
// -----------------------------------------------------------------------

import { FIREBASE, firebaseMode, authDomainFor } from './firebase-config.js';
import { el } from '../vendor/polecat-shell/ui.js';
import { icon } from './icons.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.3.0/';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validEmail(v){ const s = String(v || '').trim(); return EMAIL_RE.test(s) && s.length <= 254; }

function timeout(promise, ms, what){
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out`)), ms))]);
}

let _fb = null;        // { app, auth, authMod }
let _loading = null;
let _account = null;
let _mode = null;

/**
 * Which address the sign-in pages come from: this site's own (/__/auth/, copied
 * from Firebase by deploy.yml) when this host is listed in FIREBASE.sameSiteAuth
 * and those pages are really there, else the project's firebaseapp.com address.
 * The check keeps sign-in working on a deploy that has not copied them yet.
 */
async function signInAddress(project){
  const own = authDomainFor(location.hostname, FIREBASE);
  if(!own || own === project.authDomain) return project.authDomain;
  try{
    const res = await timeout(fetch('/__/auth/handler.js', { method:'HEAD', cache:'no-store' }), 3000, 'sign-in pages');
    if(res.ok) return own;
  }catch{ /* not there: fall back */ }
  console.info('[Tracker] sign-in pages not on this site yet; using', project.authDomain);
  return project.authDomain;
}

function loadFirebase(project){
  _loading ??= (async () => {
    const [appMod, authMod, authDomain] = await Promise.all([
      import(`${SDK}firebase-app.js`),
      import(`${SDK}firebase-auth.js`),
      signInAddress(project),
    ]);
    const app = appMod.initializeApp({
      apiKey: project.apiKey, authDomain,
      projectId: project.projectId, appId: project.appId,
    });
    const auth = authMod.getAuth(app);
    _fb = { app, auth, authMod };
    return _fb;
  })();
  return _loading;
}

/** How a user signed in, in plain words the UI shows. */
export function methodOf(user){
  if(!user) return 'none';
  const p = user.providerData?.[0]?.providerId || '';
  return ({ 'google.com':'google', 'microsoft.com':'microsoft', password:'password' })[p] || p || 'other';
}
export const METHOD_LABEL = Object.freeze({ google:'Google', microsoft:'Microsoft', password:'email and password' });

/** What the person reads for each Firebase error code. */
export const AUTH_ERRORS = {
  'auth/popup-closed-by-user': 'Sign-in was closed. Try again, or use another way.',
  'auth/cancelled-popup-request': 'Sign-in was closed. Try again, or use another way.',
  'auth/user-cancelled': 'Sign-in was cancelled. Try again, or use another way.',
  'auth/network-request-failed': 'No connection just now. Try again in a moment.',
  'auth/account-exists-with-different-credential': 'That email has signed in here another way. Use the same way as last time.',
  'auth/operation-not-allowed': 'That way of signing in is not switched on yet. Use another way.',
  'auth/unauthorized-domain': 'Sign-in is not allowed on this address yet.',
  'auth/invalid-credential': 'That email and password do not match. Try again, or reset your password.',
  'auth/invalid-login-credentials': 'That email and password do not match. Try again, or reset your password.',
  'auth/wrong-password': 'That email and password do not match. Try again, or reset your password.',
  'auth/user-not-found': 'That email and password do not match. Try again, or create an account.',
  'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
  'auth/weak-password': 'Use a password of at least 6 characters.',
  'auth/invalid-email': 'That email does not look right.',
  'auth/too-many-requests': 'Too many tries. Wait a minute, or reset your password.',
  'auth/quota-exceeded': 'Firebase has sent all the sign-in emails it allows today. Try again tomorrow, or tell them to sign in at tracker.polecat.live.',
  'auth/invalid-action-code': 'That invite link has expired or was already used. Sign in below, or ask for a new invite.',
  'auth/expired-action-code': 'That invite link has expired. Sign in below, or ask for a new invite.',
};
const said = (err, fallback) => new Error(AUTH_ERRORS[err?.code] || fallback);

function accountOf(user){
  if(!user) return null;
  const email = (user.email || user.providerData?.find(p => p.email)?.email || '').trim();
  return {
    uid: user.uid,
    email,
    emailLower: email.toLowerCase(),
    name: user.displayName || user.providerData?.[0]?.displayName || '',
    method: methodOf(user),
    verified: !!user.emailVerified || methodOf(user) !== 'password',
    getIdToken: (force = false) => user.getIdToken(force),
  };
}

/** The current page's Firebase mode ({ mode, stage, project }). */
export function authMode(){
  _mode ??= firebaseMode({
    config: FIREBASE,
    hostname: location.hostname, pathname: location.pathname, search: location.search,
    webdriver: !!navigator.webdriver,
  });
  return _mode;
}

/** Who is signed in now (null when signed out or Firebase is off). */
export function currentAccount(){ return _account; }

/** Sign out, then reload so the gate asks again. */
export async function signOut({ reload = true } = {}){
  try{ if(_fb) await _fb.authMod.signOut(_fb.auth); }catch(e){ console.warn('[Tracker] sign-out', e); }
  _account = null;
  if(reload) location.reload();
}

/**
 * Email an invite to a teammate the plain way: Firebase Authentication sends
 * its own sign-in-link email. Used only while the mail function is off
 * (FIREBASE.mail.function; settings.js otherwise asks the function, which
 * sends a Tracker-worded invite through Resend). Either link opens the app
 * with ?invite=<email> and signs them straight in with that address.
 */
export async function sendInvite(email){
  if(!_fb) throw new Error('Sign in first.');
  const to = String(email || '').trim().toLowerCase();
  if(!validEmail(to)) throw new Error('That email does not look right.');
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('invite', to);
  try{
    await _fb.authMod.sendSignInLinkToEmail(_fb.auth, to, { url: url.href, handleCodeInApp: true });
  }catch(err){
    console.warn('[Tracker] invite', err?.code, err);
    throw said(err, 'The invite email could not be sent.');
  }
  return true;
}

/**
 * Who an invite link was for: ?invite=<email> on the app's address, or on the
 * continueUrl when the link arrives through Firebase's own action page.
 */
export function inviteOf(url){
  let invited = '';
  try{
    const u = new URL(url);
    invited = u.searchParams.get('invite') || '';
    if(!invited && u.searchParams.get('continueUrl')) invited = new URL(u.searchParams.get('continueUrl')).searchParams.get('invite') || '';
  }catch{ /* not a URL */ }
  return invited.trim().toLowerCase();
}

/** Re-send the verification email to a password account. */
export async function resendVerification(){
  const u = _fb?.auth?.currentUser;
  if(!u) return false;
  await _fb.authMod.sendEmailVerification(u);
  return true;
}

const GOOGLE_G = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M21.6 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.4a4.62 4.62 0 0 1-2 3.03v2.5h3.24c1.9-1.75 2.96-4.33 2.96-7.34z"/><path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.63-2.43l-3.24-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.58A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.52H3.06a10 10 0 0 0 0 8.96L6.4 13.9z"/><path fill="#EA4335" d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.94 5.52L6.4 10.1C7.19 7.74 9.4 5.98 12 5.98z"/></svg>';
const MICROSOFT_LOGO = '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16"><path fill="#F25022" d="M3 3h8.5v8.5H3z"/><path fill="#7FBA00" d="M12.5 3H21v8.5h-8.5z"/><path fill="#00A4EF" d="M3 12.5h8.5V21H3z"/><path fill="#FFB900" d="M12.5 12.5H21V21h-8.5z"/></svg>';

/**
 * Draw the sign-in card into `root`. `handlers` each resolve true (in), a
 * string (say it, stay), or throw an Error whose message is shown.
 * Exported so the smoke test and a preview can draw it without Firebase.
 */
export function renderSignIn(root, { providers = FIREBASE.providers, stage = 'prod', handlers, failed = false, notice = '' }){
  const has = p => providers.includes(p);
  root.innerHTML = '';
  const gate = el('div', { class:'gate' });
  const card = el('div', { class:'gate-card signin-card', role:'group', 'aria-labelledby':'signin-title' });
  card.innerHTML = `
    <div class="gate-logo">${icon('briefcase', 40)}</div>
    <h1 id="signin-title" tabindex="-1">Sign in to Tracker</h1>
    <p class="muted">The agency creative job console. Sign in to open your team's shared workspace.</p>`;
  if(stage === 'dev') card.append(el('span', { class:'chip tiny signin-stage', text:'Dev data' }));
  const msg = el('p', { class:'gate-err signin-msg', role:'status', 'aria-live':'polite' });
  const btns = [];
  const mk = (cls, html, fn) => { const b = el('button', { type:'button', class:`btn signin-btn ${cls}`, html, onclick:fn }); btns.push(b); return b; };

  let busy = false;
  const setBusy = on => { busy = on; btns.forEach(b => { b.disabled = on; }); card.toggleAttribute('aria-busy', on); };
  const say = (text, ok = false) => { msg.textContent = text || ''; msg.classList.toggle('ok', !!ok); };
  let resolveIn;
  const done = new Promise(r => { resolveIn = r; });
  const attempt = async (fn, how) => {
    if(busy) return;
    setBusy(true); say('');
    try{
      const r = await fn();
      if(r === true){ resolveIn(how); return; }
      if(typeof r === 'string') say(r, true);
    }catch(err){ say(err?.message || 'That did not work. Try again.'); }
    setBusy(false);
  };

  if(failed){
    say('Sign-in could not start (no connection to Firebase).');
    card.append(msg, mk('primary', `${icon('db', 16)} Work offline on this device`, () => resolveIn('offline')));
  } else {
    if(has('google')) card.append(mk('signin-google', `${GOOGLE_G}<span>Continue with Google</span>`, () => attempt(handlers.google, 'google')));
    if(has('microsoft')) card.append(mk('signin-microsoft', `${MICROSOFT_LOGO}<span>Continue with Microsoft</span>`, () => attempt(handlers.microsoft, 'microsoft')));
    if(has('password')){
      let mode = 'signin';
      const divider = el('div', { class:'signin-or tiny muted', text:'or use your email' });
      const email = el('input', { class:'input', type:'email', autocomplete:'email', inputmode:'email', placeholder:'you@agency.com', 'aria-label':'Email', spellcheck:'false', autocapitalize:'off' });
      const pw = el('input', { class:'input', type:'password', autocomplete:'current-password', placeholder:'Password', 'aria-label':'Password', minlength:'6' });
      const submit = el('button', { type:'submit', class:'btn primary', style:'width:100%', text:'Sign in' });
      btns.push(submit);
      const toCreate = el('button', { type:'button', class:'link tiny', text:'New here? Create an account' });
      const toSignIn = el('button', { type:'button', class:'link tiny', text:'Have an account? Sign in', hidden:'' });
      const reset = el('button', { type:'button', class:'link tiny', text:'Forgot password?' });
      btns.push(toCreate, toSignIn, reset);
      const paint = () => {
        submit.textContent = mode === 'create' ? 'Create account' : 'Sign in';
        pw.autocomplete = mode === 'create' ? 'new-password' : 'current-password';
        toCreate.hidden = mode === 'create'; toSignIn.hidden = mode !== 'create'; reset.hidden = mode === 'create';
      };
      toCreate.onclick = () => { mode = 'create'; say(''); paint(); };
      toSignIn.onclick = () => { mode = 'signin'; say(''); paint(); };
      reset.onclick = () => {
        const v = email.value.trim();
        if(!validEmail(v)){ say('Type your email first, then tap Forgot password.'); email.focus(); return; }
        void attempt(() => handlers.reset(v), 'reset');
      };
      const form = el('form', { class:'signin-form', novalidate:'' }, [email, pw, submit,
        el('div', { class:'signin-links' }, [toCreate, toSignIn, reset])]);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const v = email.value.trim();
        if(!validEmail(v)){ say('That email does not look right.'); email.focus(); return; }
        if(pw.value.length < 6){ say('Use a password of at least 6 characters.'); pw.focus(); return; }
        void attempt(() => handlers.password(v, pw.value, mode === 'create'), 'password');
      });
      card.append(divider, form);
    }
    card.append(msg);
    if(notice) say(notice);
  }
  card.append(el('a', { class:'link tiny', href:'/', text:'← Back to the Tracker home page' }));
  gate.append(card); root.append(gate);
  setTimeout(() => { try{ (btns[0] || card).focus({ preventScroll:true }); }catch{} }, 50);
  return done.then(how => { root.innerHTML = ''; return how; });
}

/**
 * The gate. Resolves { how, account } once the person may enter. `how` is
 * 'off', 'robot', 'returning', 'invite', 'google', 'microsoft', 'password' or
 * 'offline'.
 * Never rejects.
 */
export async function signInGate(root = document.getElementById('app')){
  const { mode, stage, project } = authMode();
  if(mode !== 'on') return { how: mode };

  let fb;
  try{
    fb = await timeout(loadFirebase(project), 12000, 'Firebase');
    await timeout(fb.authMod.getRedirectResult(fb.auth).catch(() => null), 8000, 'redirect result').catch(() => null);
    await timeout(fb.auth.authStateReady(), 8000, 'sign-in state');
  }catch(err){
    _loading = null;
    console.warn('[Tracker] sign-in: Firebase did not start', err);
    const how = await renderSignIn(root, { stage, failed:true, handlers:{} });
    return { how };
  }
  const { auth, authMod } = fb;

  // An invite link (sendInvite): sign in with the address it was sent to.
  let notice = '';
  if(authMod.isSignInWithEmailLink(auth, location.href)){
    const here = new URL(location.href);
    const invited = inviteOf(here);
    const clean = () => { try{ history.replaceState(null, '', here.pathname + here.hash); }catch{ /* keep it */ } };
    if(auth.currentUser && (auth.currentUser.email || '').toLowerCase() === invited){
      clean();
    } else if(validEmail(invited)){
      try{
        if(auth.currentUser) await authMod.signOut(auth);
        await authMod.signInWithEmailLink(auth, invited, location.href);
        clean();
        _account = accountOf(auth.currentUser);
        return { how:'invite', account:_account };
      }catch(err){
        console.warn('[Tracker] invite link', err?.code, err);
        clean();
        notice = (AUTH_ERRORS[err?.code]) || 'That invite link did not work. Sign in below, or ask for a new invite.';
      }
    } else {
      clean();
      notice = 'That invite link is incomplete. Sign in below with the email it was sent to.';
    }
  }

  if(auth.currentUser){
    _account = accountOf(auth.currentUser);
    return { how:'returning', account:_account };
  }

  const popup = async (provider, who) => {
    try{ await authMod.signInWithPopup(auth, provider); return true; }
    catch(err){
      const code = err?.code || '';
      if(code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment'){
        await authMod.signInWithRedirect(auth, provider);
        return false;
      }
      console.warn(`[Tracker] sign-in: ${who}`, code, err);
      throw said(err, `${who} sign-in did not work here. Try another way.`);
    }
  };

  const how = await renderSignIn(root, { stage, notice, handlers:{
    google: () => {
      const p = new authMod.GoogleAuthProvider();
      p.setCustomParameters({ prompt:'select_account' });
      return popup(p, 'Google');
    },
    microsoft: () => {
      const p = new authMod.OAuthProvider('microsoft.com');
      p.setCustomParameters({ prompt:'select_account' });
      return popup(p, 'Microsoft');
    },
    password: async (email, password, create) => {
      try{
        if(create){
          const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);
          // A shared workspace trusts a password account only once its email
          // is verified (see the rules in docs/FIREBASE.md), so send the link now.
          authMod.sendEmailVerification(cred.user).catch(() => {});
        } else {
          await authMod.signInWithEmailAndPassword(auth, email, password);
        }
        return true;
      }catch(err){
        console.warn('[Tracker] sign-in: password', err?.code, err);
        throw said(err, 'That did not work. Try again, or use another way.');
      }
    },
    reset: async email => {
      try{ await authMod.sendPasswordResetEmail(auth, email); }catch(err){
        if(err?.code === 'auth/invalid-email' || err?.code === 'auth/too-many-requests') throw said(err, '');
        // Anything else: say the same as success, so the card never tells who has an account.
      }
      return 'If that email has an account, a reset link is on its way.';
    },
  } });
  _account = accountOf(auth.currentUser);
  return { how, account:_account };
}
