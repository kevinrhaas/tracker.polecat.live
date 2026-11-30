// test-mail.mjs — the words and links of Tracker's emails (firebase/functions/mail.js).
//   node --test .github/test-mail.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteEmail, appUrl, resendBody, FROM } from '../firebase/functions/mail.js';

test('appUrl keeps each collection on its own pages', () => {
  assert.equal(appUrl('workspaces', '/app/'), 'https://tracker.polecat.live/app/');
  assert.equal(appUrl('workspaces', '/app/index.html'), 'https://tracker.polecat.live/app/');
  assert.equal(appUrl('workspaces', '/dev/app/'), 'https://tracker.polecat.live/app/');
  assert.equal(appUrl('workspaces_dev', '/stage/app/'), 'https://tracker.polecat.live/stage/app/');
  assert.equal(appUrl('workspaces_dev', '/app/'), 'https://tracker.polecat.live/dev/app/');
  assert.equal(appUrl('workspaces', 'https://evil.example/'), 'https://tracker.polecat.live/app/');
  assert.equal(appUrl('nope', ''), 'https://tracker.polecat.live/app/');
});

test('the invite comes from Tracker by Polecat, names who sent it and the workspace, and replies go to them', () => {
  const m = inviteEmail({ to: 'pat@example.com', inviter: { name: 'Kevin Haas', email: 'kevin@example.com' }, workspaceName: 'Studio jobs', link: 'https://x.test/l?a=1&b=2' });
  assert.equal(m.subject, 'Kevin Haas invited you to Tracker by Polecat');
  assert.match(m.text, /^You're invited to Tracker by Polecat/);
  assert.match(m.text, /Kevin Haas gave you access to Studio jobs in Tracker/);
  assert.equal(m.replyTo, 'kevin@example.com');
  assert.match(m.text, /https:\/\/x\.test\/l\?a=1&b=2/);
  assert.match(m.html, /href="https:\/\/x\.test\/l\?a=1&amp;b=2"/);
  assert.match(m.text, /pat@example\.com/);
});

test('the invite escapes and flattens what people typed', () => {
  const m = inviteEmail({ to: 'a@b.co', inviter: { name: '<b>Eve</b>\nBcc: x' }, workspaceName: 'A & B', link: 'https://x.test/' });
  assert.ok(!m.html.includes('<b>Eve</b>'));
  assert.ok(m.html.includes('&lt;b&gt;Eve&lt;/b&gt; Bcc: x'));
  assert.ok(!m.subject.includes('\n'));
  assert.equal(m.replyTo, undefined);
});

test('the invite falls back to plain words without names', () => {
  const m = inviteEmail({ to: 'a@b.co', link: 'https://x.test/' });
  assert.equal(m.subject, 'A teammate invited you to Tracker by Polecat');
});

test('resendBody is what the Resend API takes', () => {
  const b = resendBody({ to: 'a@b.co', subject: 's', text: 't', html: 'h', replyTo: 'r@b.co' });
  assert.deepEqual(b, { from: FROM, to: ['a@b.co'], subject: 's', text: 't', html: 'h', reply_to: 'r@b.co' });
  assert.equal(FROM, 'Tracker by Polecat <noreply@mail.tracker.polecat.live>');
});
