# Firebase: sign-in and the shared workspace

Tracker signs people in with **Firebase Authentication** and keeps the team's
workspace in **Cloud Firestore**. The pattern follows 4D Chicago's sign-in
(kevinrhaas/chicago, `chicago/4d/docs/SIGN-IN.md`).

## Two projects

| Project | Project ID | Serves |
|---|---|---|
| `tracker-prod` | `tracker-prod-73a87` | production: `/app/` at the site root |
| `tracker-dev` | `tracker-dev-ace7e` | the `/dev/` and `/stage/` previews |

`firebaseMode()` in `js/firebase-config.js` picks the project from the path, so
a preview never reads or writes production data. Firebase runs only on the
hosts in `FIREBASE.hosts` (`tracker.polecat.live`, and the old `jobtracker.polecat.live`).
Anywhere else, and under automation (`navigator.webdriver`: the smoke test),
it stays off and the app is the local-only app with the original invite-token
gate. On localhost, `?firebase=dev` turns the dev project on for a try-out.

Both projects are on the free Spark plan.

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

A person's own workspace id is their uid. Attachment bytes stay in the
browser (IndexedDB), as before; only their metadata syncs.

## Setting up a project (once per project)

1. <https://console.firebase.google.com> → **Create a project** (`tracker-dev`,
   `tracker-prod`). Gemini and Google Analytics are not needed.
2. **Authentication → Get started → Sign-in method**: enable **Email/Password**
   (leave "Email link" off), **Google** (support email: the owner's), and
   **Microsoft** (below).
3. **Authentication → Settings → Authorised domains → Add domain**:
   `jobtracker.polecat.live` and `tracker.polecat.live`.
4. **Firestore Database → Create database**: Standard edition, location
   `nam5 (United States)`, production mode. Then **Rules**: paste the rules
   below and **Publish**.
5. **Project settings → General → Your apps → Web (`</>`)**: register an app
   (no Hosting) and copy `apiKey`, `authDomain`, `projectId` and `appId` into
   that project's entry in `js/firebase-config.js`. A web config is public by
   design; the rules are what protect the data.

### Microsoft

One Azure app registration ("Tracker") serves both projects.

1. In each Firebase project: Authentication → Sign-in method → Add new provider
   → **Microsoft**; copy the callback URL it shows
   (`https://<project>.firebaseapp.com/__/auth/handler`).
2. **portal.azure.com → App registrations → New registration**: name `Tracker`;
   supported account types **any organizational directory and personal
   Microsoft accounts**; redirect URI **Web** = the first callback URL. Then
   Authentication → add the second callback URL as another Web redirect URI.
3. Copy the **Application (client) ID** from Overview.
4. **Certificates & secrets → New client secret** (24 months) → copy its
   **Value**.
5. Paste both into each Firebase project's Microsoft dialog, enable, Save. The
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
    match /workspaces/{wid} {
      // Your own (perhaps not yet created) workspace, or one you belong to.
      allow get: if (resource == null && signedIn() && wid == request.auth.uid) || isMember(resource.data);
      allow list: if isMember(resource.data);
      // Each person may create exactly one workspace of their own, at their uid.
      allow create: if signedIn() && wid == request.auth.uid
        && request.resource.data.owner == request.auth.uid
        && wsFields(request.resource.data);
      // Members save; only the owner changes the owner or the member list.
      allow update: if isMember(resource.data) && wsFields(request.resource.data)
        && request.resource.data.owner == resource.data.owner
        && (resource.data.owner == request.auth.uid
            || !request.resource.data.diff(resource.data).affectedKeys().hasAny(['members', 'ownerEmail']));
      allow delete: if signedIn() && resource.data.owner == request.auth.uid;

      match /{table}/{rowId} {
        allow read, write: if table in ['jobs', 'savedViews', 'campaigns', 'dashboards']
          && isMember(get(/databases/$(database)/documents/workspaces/$(wid)).data);
      }
    }
  }
}
```

## Not done (yet)

- Attachments in Cloud Storage (bytes still live in each browser).
- Realtime listeners: another person's change appears on the next load or
  **Sync now**, not instantly.
- The kiosk / intake link (`?token=` with `intake`) still saves to the
  browser it runs in.
