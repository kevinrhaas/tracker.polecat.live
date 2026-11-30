# Firebase: sign-in and the shared workspace

Tracker signs people in with **Firebase Authentication** and keeps the team's
workspace in **Cloud Firestore**. The pattern follows 4D Chicago's sign-in
(kevinrhaas/chicago, `chicago/4d/docs/SIGN-IN.md`).

## One project, two sets of data

| Firebase project | Project ID |
|---|---|
| `tracker` | `tracker-prod-73a87` |

Like 4D Chicago, one Firebase project serves the live site and its previews,
and the environments are kept apart in the data:

| Environment | Pages | Firestore collection |
|---|---|---|
| production | `/app/` at the site root | `workspaces` |
| dev | the `/dev/` and `/stage/` previews | `workspaces_dev` |

`firebaseMode()` in `js/firebase-config.js` picks the collection from the
path, so a preview never reads or writes a production workspace. Sign-in
accounts are shared: one Google, Microsoft or email account works on both.
Firebase runs only on the hosts in `FIREBASE.hosts` (`tracker.polecat.live`,
and the old `jobtracker.polecat.live`). Anywhere else, and under automation
(`navigator.webdriver`: the smoke test), it stays off and the app is the
local-only app with the original invite-token gate. On localhost,
`?firebase=dev` turns it on against the dev data for a try-out.

The project is on the Blaze plan (since 2026-11-28, for Cloud Storage and the
mail function). (Until 2026-11-28 the previews had a
project of their own, `tracker-dev-ace7e`; it was deleted when the two were
consolidated.)

## How it works

- **Sign-in** (`js/auth.js`): **Continue with Google**, **Continue with
  Microsoft** (both Firebase popups, falling back to a redirect when the popup
  is blocked), and **email + password** (sign in, create an account, forgot
  password). A new password account gets a verification email; until it is
  verified it can open only its own workspace. Firebase keeps the sign-in on
  the device, so the next visit goes straight in. Settings → Data source shows
  who is signed in and has **Sign out**. If Firebase cannot load at all, the
  card offers **Work offline on this device** (local-only).
- **The workspace** (`js/sync.js` `connectCloud`): after sign-in, Tracker opens
  the workspace this device used last; otherwise one someone shared with the
  person's email (the most recently updated); otherwise their own, created on
  first sign-in from what is already in the browser. Before a shared workspace
  replaces jobs that only ever lived in this browser, it asks, and offers a
  backup download.
- **Invites**: when the owner adds an email (Settings → Data source → Who
  has access), the box **Email them an invite** (on by default) emails that
  address a link that signs them in. Tracker's mail function sends it (see
  **Email** below): Settings writes `invites/<id>` under the workspace, the
  function checks the owner asked and the address is on the member list, makes
  the sign-in link and sends "<owner> invited you to Tracker by Polecat" (from "Tracker by Polecat").
  The toast says whether it went. Clicking the link opens `/app/?invite=…`,
  signs them in with that address (already verified) and drops them into the
  workspace. The envelope next to a member sends it again (at most 3 to one
  person in 10 minutes). With the function switched off, Firebase
  Authentication sends its own plain sign-in email instead (`sendInvite()` in
  `js/auth.js`).
- **Sync** stays a write-through mirror: the app reads and writes its local
  copy; a moment after each change, only the rows that changed are written to
  Firestore (`js/sources/firebase.js`). The revision stamp on the workspace
  document still catches two people saving over each other (the Conflict
  dialog).
- **Sharing**: the owner adds teammates' emails under Settings → Data source →
  Who has access. They sign in with Google, Microsoft, or that email and land
  in the workspace. Settings → Data source → Switch workspace moves between
  the ones a person can open.

## Email

Every email Tracker sends comes from **Tracker
<noreply@mail.tracker.polecat.live>**. It is the same approach as the family
albums (kevinrhaas/custom, `memories/FIREBASE.md` § Album mail): no FormSubmit,
no mail app.

- **Invites** go through [Resend](https://resend.com) from a Cloud Function
  (2nd gen, `us-central1`, codebase `tracker`) in `firebase/functions/`:
  `trackerInvite` on a new `workspaces/<wid>/invites/<id>`, and
  `trackerInviteDev` on `workspaces_dev/…` for the previews. The page writes
  `email, uid, path, at`; the function re-checks, sends, and writes back
  `status: sent|failed`, `error`, `doneAt`. Only the owner can create or read
  them (`firebase/firestore.rules`). The words are in
  `firebase/functions/mail.js`; `node --test .github/test-mail.mjs` checks them.
- **Password reset and email verification** stay with Firebase
  Authentication (its built-in templates), sent from the same domain once it
  is set as the custom domain below. The default
  `noreply@tracker-prod-73a87.firebaseapp.com` sender is the one Yahoo and AOL
  hold or drop.

`mail.tracker.polecat.live` is a sending name only, never a web page (the
site's `tracker.polecat.live` is a CNAME to GitHub Pages, which cannot carry
the mail records). Setting it up, once:

1. **Resend** (the account the albums use; the free plan allows 3 domains,
   3,000 emails a month, 100 a day): Domains → Add domain →
   `mail.tracker.polecat.live`, and add the records it lists (a DKIM TXT
   `resend._domainkey.mail.tracker` and the `send.mail.tracker` return-path
   records) at GoDaddy under polecat.live. Then API Keys → create one with
   **Sending access** for that domain only.
2. **Firebase Authentication → Templates → (any template) → Customise
   domain** → `mail.tracker.polecat.live`, add the TXT and CNAME records it
   lists at GoDaddy, and Verify. Set each template's sender name to
   `Tracker` and the reply-to as you like.
3. From `firebase/`, with the Firebase CLI signed in as the project owner:

       firebase functions:secrets:set RESEND_API_KEY     # paste the key; once
       firebase deploy --only functions:tracker,firestore:rules

4. `mail: { function: true }` in `js/firebase-config.js` switches invites to
   the function (done 2026-11-28; Resend domain verified the same day).

Cost: the functions run only when an invite is sent, well inside the Blaze
plan's free tier; Resend's free plan covers the volume.

## Data layout

```
workspaces/{wid}                 owner (uid), ownerEmail, members [emails, lower case],
                                 name, app, schemaVersion, rev, writer, updatedAt,
                                 meta / settings / workspace (JSON strings)
workspaces/{wid}/jobs/{id}       { data: <the job as JSON>, updatedAt }
workspaces/{wid}/savedViews/{id} same shape
workspaces/{wid}/campaigns/{id}  same shape
workspaces/{wid}/dashboards/{id} same shape
```

`workspaces_dev/…` has exactly the same shape. A person's own workspace id
is their uid (in each collection).

Attachment files live in Cloud Storage, in the same split:

```
gs://tracker-prod-73a87.firebasestorage.app/
  workspaces/{wid}/files/{blobId}       production
  workspaces_dev/{wid}/files/{blobId}   the /dev/ and /stage/ previews
```

`{blobId}` is the attachment's id for its current file, or a version's
`blobId` for an archived one. Each browser still keeps a copy in IndexedDB
(`js/idb.js`) as a cache; `js/cloudfiles.js` uploads on add, fetches what the
browser lacks (or holds an older copy of), deletes when the undo window of a
removal closes, and uploads any local files the workspace is missing when the
workspace connects or the network returns. `FIREBASE.storage.enabled` in
`js/firebase-config.js` switches it on; off, files stay in each browser.

## Setting up the project (once)

1. <https://console.firebase.google.com> → **Create a project** (`tracker`). Gemini and Google Analytics are not needed.
2. **Authentication → Get started → Sign-in method**: enable **Email/Password**
   and its **Email link (passwordless sign-in)** (the invites use it), **Google** (support email: the owner's), and
   **Microsoft** (below). Under **Settings → Public-facing name** put `Tracker`:
   Firebase's own emails (reset, verification) use it.
3. **Authentication → Settings → Authorised domains → Add domain**:
   `jobtracker.polecat.live` and `tracker.polecat.live`.
4. **Firestore Database → Create database**: Standard edition, location
   `nam5 (United States)`, production mode. Then **Rules**: paste the rules
   below and **Publish**.
5. **Project settings → General → Your apps → Web (`</>`)**: register an app
   (no Hosting) and copy `apiKey`, `authDomain`, `projectId` and `appId` into
   `FIREBASE.project` in `js/firebase-config.js`. A web config is public by
   design; the rules are what protect the data.

### Microsoft

One Azure app registration ("Tracker") serves the project.

1. In the Firebase project: Authentication → Sign-in method → Add new provider
   → **Microsoft**; copy the callback URL it shows
   (`https://<project>.firebaseapp.com/__/auth/handler`).
2. **portal.azure.com → App registrations → New registration**: name `Tracker`;
   supported account types **any organizational directory and personal
   Microsoft accounts**; redirect URI **Web** = that callback URL.
3. Copy the **Application (client) ID** from Overview.
4. **Certificates & secrets → New client secret** (24 months) → copy its
   **Value**.
5. Paste both into the Firebase project's Microsoft dialog, enable, Save. The
   secret expires; renew it before then or Microsoft sign-in stops.

## Sign-in on Tracker's address

Google's account chooser says "to continue to <address>", where the address is
the `authDomain` the page signs in through. Left at the project default it reads
`tracker-prod-73a87.firebaseapp.com`. Tracker uses Firebase's "self-host the
helper code" option instead (the family album in kevinrhaas/custom does the same):

- At each deploy, `.github/workflows/deploy.yml` copies the helper pages from
  `tracker-prod-73a87.firebaseapp.com/__/auth/…` into the site at `/__/auth/`
  (`handler.html`, `iframe.html`, their scripts) and `/__/firebase/init.json`.
  They are not committed (`.gitignore`). After deploying it checks both pages
  answer and warns if not.
- On the hosts in `FIREBASE.sameSiteAuth` (`tracker.polecat.live`), `js/auth.js`
  signs in through the page's own address, after checking `/__/auth/handler.js`
  is really there; if not, it keeps `firebaseapp.com`. The /dev/ and /stage/
  previews share the root's pages. `sw.js` leaves `/__/` to the network.
- Google and Microsoft must accept the new return address. **One-time console
  steps, needed before the first deploy that copies the pages:**
  1. console.cloud.google.com → project `tracker-prod-73a87` → APIs & Services →
     Credentials → OAuth 2.0 Client IDs → "Web client (auto created by Google
     Service)" → Authorized redirect URIs → **Add URI**
     `https://tracker.polecat.live/__/auth/handler`; Authorized JavaScript origins
     → `https://tracker.polecat.live`. Keep the firebaseapp.com entries
     (localhost still uses them). Save.
  2. portal.azure.com (polecat.live tenant) → App registrations → "Tracker" →
     Authentication → Web → Redirect URIs → **Add URI**
     `https://tracker.polecat.live/__/auth/handler`. Keep the old one. Save.
  3. Firebase → Authentication → Settings → Authorized domains already lists
     `tracker.polecat.live`.

To have the chooser show a **name** ("Polecat") rather than an address, the
Google Auth Platform branding for the project needs that app name, a logo,
`polecat.live` as an authorised domain and a completed brand verification;
until Google verifies the brand it shows the address.

## Firestore rules

The rules live in [`firebase/firestore.rules`](../firebase/firestore.rules):
deploy them from `firebase/` with `firebase deploy --only firestore:rules`, or
paste the file into **Firestore → Rules** and **Publish**. In short: a
workspace is readable by its owner and the verified emails on its member
list; members save; only the owner changes who the members are; only the
owner may ask for an invite email, and only to someone already on the list.

## Cloud Storage rules

Cloud Storage needs the project on the **Blaze** plan. Storage → Get started
(production mode, same region as Firestore), then paste these on the Rules
tab. They read the workspace document from Firestore, so only its owner and
members reach its files; the console asks once to let Storage read Firestore.
The size cap matches the largest *Max file size* in Settings (200 MB).

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    function ws(coll, wid) {
      return firestore.get(/databases/(default)/documents/$(coll)/$(wid)).data;
    }
    function isMember(coll, wid) {
      let d = ws(coll, wid);
      return request.auth != null && (d.owner == request.auth.uid
        || (request.auth.token.email != null && request.auth.token.email_verified == true
            && request.auth.token.email.lower() in d.members));
    }
    match /{coll}/{wid}/files/{fileId} {
      allow read, delete: if coll in ['workspaces', 'workspaces_dev'] && isMember(coll, wid);
      allow create, update: if coll in ['workspaces', 'workspaces_dev'] && isMember(coll, wid)
        && request.resource.size < 200 * 1024 * 1024;
    }
  }
}
```

## Not done (yet)

- Realtime listeners: another person's change appears on the next load or
  **Sync now**, not instantly.
- The kiosk / intake link (`?token=` with `intake`) still saves to the
  browser it runs in.
