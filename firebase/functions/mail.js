// -----------------------------------------------------------------------
// mail.js — what Tracker's emails say. Pure, so tests can read every word
// (.github/test-mail.mjs). index.js decides who gets them and sends them.
// Same shape as the family albums' mail (kevinrhaas/custom memories/firebase/functions).
//
//   inviteEmail({ to, inviter, workspaceName, link })   "Kevin invited you to Tracker by Polecat"
//   appUrl(collection, path)                            the page an email's button opens
//   resendBody(mail)                                    the Resend API body
//
// Each email is { to, subject, text, html, replyTo? }.
// -----------------------------------------------------------------------

export const BRAND = 'Tracker by Polecat';
export const FROM = `${BRAND} <noreply@mail.tracker.polecat.live>`;
export const SITE = 'https://tracker.polecat.live';

// The app pages an email may open, per collection: production's workspaces
// open the live app; workspaces_dev belongs to the /dev/ and /stage/ previews.
export const PAGES = Object.freeze({
  workspaces: ['/app/'],
  workspaces_dev: ['/dev/app/', '/stage/app/'],
});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = (s, max = 120) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** The app page for this collection: the one the invite asked for, if it is allowed. */
export function appUrl(collection, path = '', site = SITE) {
  const allowed = PAGES[collection] || PAGES.workspaces;
  const clean = String(path || '').replace(/index\.html$/, '');
  return new URL(allowed.includes(clean) ? clean : allowed[0], site).href;
}

/** A plain, clean page: one heading, a few lines, one button. Works in every mail app. */
function page({ heading, lines, button, link, foot }) {
  const p = (t) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#0c1c2e">${t}</p>`;
  return `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#eef3f9;font-family:'Hanken Grotesk',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #ccdcec;border-radius:14px;padding:28px 24px">
<p style="margin:0 0 18px;font-size:14px;font-weight:700;letter-spacing:.02em;color:#0071bc">${esc(BRAND)}</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0c1c2e">${esc(heading)}</h1>
${lines.map((l) => p(esc(l))).join('\n')}
<p style="margin:22px 0"><a href="${esc(link)}" style="display:inline-block;background:#0071bc;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:16px;font-weight:600">${esc(button)}</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#48596f">${esc(foot)}</p>
</div></body></html>`;
}

/**
 * The owner gave someone access to a workspace and ticked "Email them an
 * invite". link signs them straight in when it is fresh, and opens the app either way.
 */
export function inviteEmail({ to, inviter = {}, workspaceName = '', link }) {
  const who = oneLine(inviter.name) || oneLine(inviter.email) || 'A teammate';
  const ws = oneLine(workspaceName) || 'their workspace';
  const subject = `${who} invited you to ${BRAND}`;
  const heading = `You're invited to ${BRAND}`;
  const lines = [
    `${who} gave you access to ${ws} in Tracker, the job tracker from Polecat.`,
    'Tap the button to open it. It signs you in with this email, so there is no password to set up. Next time, Tracker opens straight away on this phone or computer.',
  ];
  const foot = `The button signs you in for a few hours. After that it still opens Tracker; sign in there with Google, Microsoft, or ${to}.`;
  const button = 'Open Tracker';
  const text = [heading, '', ...lines.flatMap((l) => [l, '']), link, '', foot].join('\n');
  return { to, subject, text, html: page({ heading, lines, button, link, foot }), ...(inviter.email ? { replyTo: inviter.email } : {}) };
}

/** The Resend API body. */
export function resendBody(mail, from = FROM) {
  return {
    from,
    to: Array.isArray(mail.to) ? mail.to : [mail.to],
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
  };
}
