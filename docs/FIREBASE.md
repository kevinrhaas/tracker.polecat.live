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

The project is on the free Spark plan. (Until 2026-11-28 the previews had a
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
  has access), the box **Email them an invite** (on by default) has Firebase
  Authentication send that address a sign-in link (`sendInvite()` in
  `js/auth.js`, Firebase's email-link sign-in). The email comes from the
  project's own `noreply@tracker-prod-73a87.firebaseapp.com`; there is no mail
  app or other service involved. Clicking the link opens `/app/?invite=…`,
  signs them in with that address (already verified) and drops them into the
  workspace. The envelope next to a member sends it again. The free Spark
  plan allows **5 invite emails a day** for the whole project (dev and prod
  together); adding a billing account (Blaze) raises that to 25,000, still
  free at this volume. Past the limit the app says so, and the person can
  simply sign in at tracker.polecat.live.
- **Sync** stays a write-through mirror: the app reads and writes its local
  copy; a moment after each change, only the rows that changed are written to
  Firestore (`js/sources/firebase.js`). The revision stamp on the workspace
  document still catches two people saving over each other (the Conflict
  dialog).
- **Sharing**: the owner adds teammates' emails under Settings → Data source →
  Who has access. They sign in with Google, Microsoft, or that email and land
  in the workspace. Settings → Data source → Switch workspace moves between
  the ones a person can open.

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
   the invite email's subject and sender name use it.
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

## Firestore rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    // An email is trusted for sharing only when the provider verified it
    // (Google and Microsoft do; a password account once its link is clicked).
    function verifiedEmail() {
      return signedIn() && request.auth.token.email != null
        && request.auth.token.email_verified == true;
    }
    function isMember(ws) {
      return signedIn() && (ws.owner == request.auth.uid
        || (verifiedEmail() && request.auth.token.email.lower() in ws.members));
    }
    function wsFields(d) {
      return d.keys().hasOnly(['owner', 'ownerEmail', 'members', 'name', 'app', 'schemaVersion',
          'rev', 'writer', 'updatedAt', 'meta', 'settings', 'workspace'])
        && d.owner is string && d.ownerEmail is string && d.ownerEmail.size() <= 254
        && d.members is list && d.members.size() <= 100
        && d.name is string && d.name.size() <= 120;
    }
    // Production's workspaces and the previews' (workspaces_dev): the same rules.
    match /{coll}/{wid} {
      // Your own (perhaps not yet created) workspace, or one you belong to.
      allow get: if coll in ['workspaces', 'workspaces_dev']
        && ((resource == null && signedIn() && wid == request.auth.uid) || isMember(resource.data));
      allow list: if coll in ['workspaces', 'workspaces_dev'] && isMember(resource.data);
      // Each person may create exactly one workspace of their own, at their uid.
      allow create: if coll in ['workspaces', 'workspaces_dev'] && signedIn() && wid == request.auth.uid
        && request.resource.data.owner == request.auth.uid
        && wsFields(request.resource.data);
      // Members save; only the owner changes the owner or the member list.
      allow update: if coll in ['workspaces', 'workspaces_dev'] && isMember(resource.data) && wsFields(request.resource.data)
        && request.resource.data.owner == resource.data.owner
        && (resource.data.owner == request.auth.uid
            || !request.resource.data.diff(resource.data).affectedKeys().hasAny(['members', 'ownerEmail']));
      allow delete: if coll in ['workspaces', 'workspaces_dev'] && signedIn() && resource.data.owner == request.auth.uid;

      match /{table}/{rowId} {
        allow read, write: if coll in ['workspaces', 'workspaces_dev'] && table in ['jobs', 'savedViews', 'campaigns', 'dashboards']
          && isMember(get(/databases/$(database)/documents/$(coll)/$(wid)).data);
      }
    }
  }
}
```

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
