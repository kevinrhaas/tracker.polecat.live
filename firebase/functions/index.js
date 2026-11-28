// -----------------------------------------------------------------------
// Tracker's mail (Cloud Functions for Firebase, 2nd gen), the same approach as
// the family albums (kevinrhaas/custom memories/firebase/functions): the page
// writes a small request document, a Firestore trigger checks it and sends the
// email through Resend. The page never says who gets mail beyond a person the
// owner already let in, so nobody can use this to write to strangers.
//
//   workspaces/{wid}/invites/{id}       the owner ticked "Email them an invite"
//   workspaces_dev/{wid}/invites/{id}   (the /dev/ and /stage/ previews)
//       { email, uid, path, at }: checks again that uid owns the workspace and
//       email is on its member list, makes a sign-in link (Admin SDK) that opens
//       the app at path, sends "<owner> invited you to <workspace>", and marks the
//       entry status: sent | failed (the page reads it back for its toast).
//
// Sent through Resend (resend.com) from noreply@mail.tracker.polecat.live; the key
// is the secret RESEND_API_KEY (firebase functions:secrets:set RESEND_API_KEY).
// Password reset and email verification stay with Firebase Authentication, sent
// from the same domain (Authentication → Templates → Customise domain).
// Deploy from firebase/:  firebase deploy --only functions,firestore:rules
// See docs/FIREBASE.md § Email.
// -----------------------------------------------------------------------

import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { inviteEmail, appUrl, resendBody } from './mail.js';

initializeApp();
const db = getFirestore();
const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
const OPTS = { region: 'us-central1', secrets: [RESEND_API_KEY], retry: false, maxInstances: 2, memory: '256MiB', timeoutSeconds: 30 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESENDS = { per: 10 * 60 * 1000, max: 3 };   // at most 3 invites to one person in 10 minutes

async function send(mail) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY.value()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(resendBody(mail)),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${res.status}: ${body?.message || body?.name || 'failed'}`);
  return body.id || '';
}

/** A sign-in link for them that opens page (an expired one still opens it). */
async function signInLink(email, page) {
  const u = new URL(page);
  u.searchParams.set('invite', email); // the gate signs them in with it (js/auth.js)
  try {
    return await getAuth().generateSignInWithEmailLink(email, { url: u.href, handleCodeInApp: true });
  } catch (err) {
    logger.warn('sign-in link not made; sending the plain app link', { error: err.message });
    return page;
  }
}

const invite = (collection) => async (event) => {
  const snap = event.data;
  if (!snap) return;
  const { wid } = event.params;
  const inv = snap.data();
  const to = String(inv.email || '').trim().toLowerCase();
  const done = (fields) => snap.ref.update({ ...fields, doneAt: FieldValue.serverTimestamp() });
  try {
    if (!EMAIL_RE.test(to)) throw new Error('not an email');
    const ws = (await db.collection(collection).doc(wid).get()).data();
    if (!ws) throw new Error('no such workspace');
    if (!inv.uid || ws.owner !== inv.uid) throw new Error('only the owner sends invites');
    if (!(ws.members || []).includes(to)) throw new Error('not on the member list');
    const since = Date.now() - RESENDS.per;
    const recent = (await snap.ref.parent.where('email', '==', to).get()).docs
      .filter((d) => d.get('status') === 'sent' && (d.get('at')?.toMillis?.() || 0) >= since).length;
    if (recent >= RESENDS.max) throw new Error('Several invites went to them just now. Wait a few minutes.');
    let inviter = { email: ws.ownerEmail || '' };
    try {
      const u = await getAuth().getUser(ws.owner);
      inviter = { name: u.displayName || '', email: (u.email || ws.ownerEmail || '').toLowerCase() };
    } catch { /* the owner's email from the workspace will do */ }
    const page = appUrl(collection, inv.path);
    const link = await signInLink(to, page);
    const id = await send(inviteEmail({ to, inviter, workspaceName: ws.name, link }));
    logger.info('invite sent', { collection, id });
    await done({ status: 'sent' });
  } catch (err) {
    logger.warn('invite not sent', { collection, error: err.message });
    await done({ status: 'failed', error: String(err.message).slice(0, 200) });
  }
};

export const trackerInvite = onDocumentCreated({ ...OPTS, document: 'workspaces/{wid}/invites/{id}' }, invite('workspaces'));
export const trackerInviteDev = onDocumentCreated({ ...OPTS, document: 'workspaces_dev/{wid}/invites/{id}' }, invite('workspaces_dev'));
