# Third-party notices — Tracker (jobtracker.polecat.live)

Tracker is open source under the **GPL-3.0** license and is built as a
static, no-build-step web app. It bundles **no third-party runtime
libraries**: the UI is first-party code plus a vendored copy of the
**Polecat Shell** (`vendor/polecat-shell/`), part of the Polecat suite
(`kevinrhaas/polecat-platform`, GPL-3.0) — not a third party.

## Optional external services

Tracker signs people in with **Firebase Authentication** (Google, Microsoft,
or email and password) and keeps the team's shared workspace in **Cloud
Firestore**, both Google services. The Firebase web SDK is loaded at runtime
from Google's CDN (`www.gstatic.com/firebasejs/`, Apache-2.0); it is not
bundled in this repository.
