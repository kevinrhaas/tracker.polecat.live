# Tracker — Roadmap

The hourly self-improvement loop (`.github/workflows/self-improve.yml`) works
through this list. Each **feature run** should complete one substantial item
(~30–45 min of work — *no tiny releases*). Every **5th run** is a polish /
reflection sweep that also adds new, ambitious ideas here.

Guiding principles: local-first, HTML/JS/CSS only, never wipe local data,
delightful + accessible + mobile-friendly, Central Time everywhere.

---

## ✅ Shipped in v1.0.0 (foundation)
- [x] Invite-only, admin-token access gate (ECDSA-signed tokens) + gate screen.
- [x] Marketing website with token access section + one-click launch links.
- [x] App shell: collapsible rail nav, topbar, global search (`/`), undo/redo.
- [x] Polecat Shell adoption (v0.1.0): the rail/topbar/right-panel chrome, fleet
      app-switcher and What's-New feed now come from `vendor/polecat-shell/`
      (read-only, synced from kevinrhaas/polecat-platform), keeping all
      historical storage keys. Views system stays app-local until shell v2.
- [x] Six themes (Agency / Polecat × dark / light / system), default Agency Dark.
- [x] Data model with versioned schema + forward migration, history/audit, undo/redo.
- [x] Dashboard with live KPIs, recent + favorites, status-at-a-glance.
- [x] Jobs inventory: pill filters, saved views, sortable columns, bulk edit,
      pagination, CSV/Excel/JSON export.
- [x] Kanban board (drag-and-drop) and month calendar (by due date).
- [x] Metrics view (status/type/division bars, throughput, workload, aging).
- [x] Full job editor: details, comments/activity, attachments, approvals, history.
- [x] Managed pick lists, team members, saved views, campaigns.
- [x] Import wizard: JSON / CSV / Excel / Microsoft Forms with mapping,
      validation preview, duplicate detection, error report, rollback.
- [x] Settings: appearance, pick lists, team, credentials, DB profiles (stub),
      data/privacy, onboarding, version switcher.
- [x] Admin console: mint/revoke share links.
- [x] In-app user + developer documentation; restartable welcome tour.
- [x] Generated (fictional) demo data; import your own real data when needed.
- [x] Deploy + hourly self-improve GitHub Actions, smoke-test gate.

---

## ✅ Shipped: Firebase sign-in and shared workspace

- [x] Renamed JobTracker to **Tracker** across the app, site and docs, and
      moved the site to tracker.polecat.live (the fleet id stays `jobtracker`).
- [x] **Firebase replaces every other remote option.** Turso and the stub
      database profiles are removed. Sign-in (Google, Microsoft, email +
      password) with Firebase Authentication; the workspace in Cloud Firestore
      with per-row diff sync, owner-managed member emails, and security rules.
      One project (later consolidated): production data in `workspaces`,
      the previews' in `workspaces_dev`.
      See docs/FIREBASE.md.
- [x] Email invites: giving a teammate access can email them a Firebase
      sign-in link (email-link sign-in, 5/day on the free plan).
- [ ] Tracker's own email, the family albums' way: invites through a Cloud
      Function + Resend from noreply@mail.tracker.polecat.live (code shipped,
      off until deployed — docs/FIREBASE.md § Email); password reset and
      verification from the same domain via Firebase Auth's custom domain.
      Next: email notifications (e.g. a job assigned to you) on the same function.
- [x] Import keeps repeated job numbers (the letter is the piece version);
      only exact repeats (same job #, letter and name) are flagged.
- [x] Shared attachments: in a cloud workspace, files are stored in
      Firebase Cloud Storage (members only) so the whole team can open them;
      each browser keeps a cached copy. Needs the Blaze plan.
- [ ] Next: realtime listeners instead of
      refresh-on-load; move the kiosk/intake form onto Firebase.

## 🎯 Next up (feature runs) — prioritized

- [x] **Radically improve mobile across the whole app.** ✅ Shipped — every
      screen tested at 360–430px. Immediate fixes shipped (marketing brand wrap,
      topbar crowding, full-screen job sheet, letter shown with the job #).
      [x] **Inventory table → card list on phones** ✅ Shipped — under ~700px the
      Jobs table is replaced by a stacked card list (icon, name, job #, status,
      rush flag, due date with age dot, client/owner), each card opening the job
      on tap with a 44px "more actions" kebab (Open/Clone/Favorite/Delete) and a
      44px-tall checkbox hit-area wired into the same selection Set as the
      table, so bulk edit keeps working unchanged. Pure CSS toggle (both are
      rendered, one hidden per breakpoint) — no JS resize listener, survives
      device rotation for free.
      [x] **Calendar: compact/agenda mode** ✅ Shipped — the Calendar's header
      gained a Month/Agenda segmented toggle. Agenda flattens the month's due
      dates + milestones into a day-grouped scrolling list (today's section
      highlighted, tap straight into a job) instead of the 7-column grid,
      which cramps badly under ~400px. Both views render every time; a pure
      CSS media query picks Agenda under 700px and Month above by default (so
      rotating the device needs no rerender, same trick as the inventory
      card list), and picking a view explicitly via the toggle overrides that
      at any width, remembered in localStorage.
      [x] **Safe-area insets** ✅ Shipped — every full-bleed fixed surface (the
      app shell `#app`, the mobile slide-out rail + its collapse toggle, the
      login gate, Focus mode, the mobile full-screen modal sheet, toast stack
      and the "viewing an archived release" bar) now pads itself with
      `env(safe-area-inset-*)`, so installed as a home-screen PWA on a
      notched/home-indicator phone (portrait or landscape), nothing sits
      under the status bar, the camera cutout, or the swipe-up gesture area.
      Resolves to `0px` with no visual change on any device without insets
      (desktop, older phones, plain browser tabs), so nothing to test there.
      [x] **Board columns swipeable with snap** ✅ Shipped — see the Idea
      parking lot entry below.
      [x] **Filter bar as a bottom sheet** ✅ Shipped (jobtracker#4) — a single
      "Filters" pill replaces the wrapping pill rows under ~700px and opens a
      thumb-friendly bottom sheet (Type pills, quick toggles, checklist
      groups with live counts), applying live behind the sheet.
      [x] **Tap-target audit: hover-reveal controls invisible on touch** ✅
      Shipped — three controls were only shown on `:hover`/`:focus-within`
      with no touch equivalent, making them undiscoverable (not just
      small) on phones: the Metrics custom-KPI-card "options" menu, the
      notification dismiss button, and the kanban card's keyboard move
      (◀▶) buttons — the last of these being the *primary* way to change a
      card's status on touch, since drag reordering is unreliable there.
      Under ~700px all three now stay visible and grow to a 44px target;
      desktop hover behavior is unchanged. Table row-actions stay
      hover-only (the table itself is desktop-only — phones get the card
      list instead, so it's unreachable there).
      [x] **Settings nav as a true scrollable segmented control** ✅ Shipped —
      under ~820px the Settings nav (previously a plain horizontal-scroll row
      of buttons) is now wrapped in a pill-shaped segmented-control container
      matching the Calendar/Timeline `tl-seg` pattern used elsewhere: rounded
      outer chrome, connected pill buttons, brand-filled active state, and
      scroll-snap so swiping between sections settles cleanly. Pure CSS, no
      JS change — desktop's vertical sidebar is untouched.
      The smoke test now runs a 390px pass — extend per view.
- [x] **Marketing site: real media — screenshots, carousel, video.** ✅ Shipped —
      the hero now frames a real dashboard capture; a "See it in action" section
      tabs through eight real views (Dashboard, Jobs, Board, Calendar, Timeline,
      Metrics, Reports, Job editor) with autoplay that pauses on hover and
      respects reduced-motion; an "On every device" section shows the
      responsive dashboard/jobs/board in phone frames. Self-hosted PNGs under
      `assets/shots`, lazy-loaded.

### ⭐ Requested by the owner (do these first)
- [x] **Simplify & reorganize the job editor.** ✅ Shipped — the Details tab's
      full mode now leads with an *Overview* grid (name, job #, letter, type,
      client, status, priority, owner, due date, rush), then clearly labeled
      collapsible sections: *People* (requester, assignee, designers),
      *Schedule* (date in, in-hands, completed), *Deliverables* (count,
      quantity, vendor, campaign, divisions, icon), and *Finance & tracking*
      (collapsed by default). Each section remembers open/closed per user.
      Simple mode unchanged.
- [x] **Media-type filter + tidy the pill filters.** ✅ Shipped — a dedicated
      "Type" chip filters by media type (Podcast, Video, Print, Social, Email,
      Web, …) via a checklist dropdown with icons + live counts. Status, Rush,
      Overdue and My jobs stay as primary inline pills; Division, Priority and
      Client moved into one grouped "Filters" dropdown chip so the bar stays tidy.
- [x] **Make Saved Views clearer + fully manageable.** ✅ Shipped — a
      **Settings → Saved views** "View Library" lists every saved view with a
      plain-language summary of its filters, columns & sort; each row supports
      inline rename, icon change, duplicate, ↑↓ reorder, star-to-set-default,
      "Open in Jobs" (loads the view there to tweak filters/columns/sort), and
      delete. Jobs now opens to the starred default view, and the inventory's
      views row links straight to the View Library with an explanatory tooltip.

### Data & attachments
- [x] **IndexedDB attachment store** ✅ Shipped — non-mock uploads now persist
      real file bytes to IndexedDB (`js/idb.js`, a tiny promise-based wrapper,
      db `jt-files`) keyed by attachment id, instead of a leaking in-session
      `URL.createObjectURL`. Attachment metadata gains a free-form `tags`
      list. Mock Uploads (the existing setting) and the size/extension limits
      work exactly as before — turning it on simply skips the IndexedDB write
      and keeps metadata only. **Reset all local data** now clears IndexedDB
      too, and workspace export/import stays text-only (bytes never leave
      the browser, by design).
- [x] **Attachment versioning** ✅ Shipped — an upload icon on each attachment
      row (job editor's Attachments tab, and the Document Library) lets you
      push a replacement file without losing the original: the outgoing file
      is archived into that attachment's version history (own metadata + its
      own IndexedDB blob key), the visible `vN` badge increments, and a clock
      icon opens a **Version history** dialog listing every version with
      download and restore. Restoring always adds a *new* version rather than
      rewinding the counter, so the timeline only ever grows — nothing to
      reconcile. Works the same whether Mock Uploads is on or off (mock
      versions just carry no bytes, same as any mock attachment). Existing
      attachments upgrade with an empty history, nothing to backfill.
- [x] **Global Document Library view** ✅ Shipped — a new **Documents** nav
      section flattens every attachment across every job into one searchable
      list: search by file/job name/#, filter by type (Images/Video/Docs) or
      tag, preview images or download inline, add/remove tags, jump to the
      linked job, and bulk-select + delete. The job editor's Attachments tab
      links straight here and gained the same tagging + IndexedDB-backed
      preview/download.

### Workflow depth
- [x] **Job intake form** ✅ Shipped — Admin can mint a **Kiosk / intake-only
      link** (a toggle next to the usual invite fields) that, when opened,
      skips the whole app shell and boots straight into a friendly, full-screen
      **"Submit a job request"** form (`js/views/intake.js`) — no dashboard,
      no nav, no other jobs visible. Fields are type-driven: picking a print/
      event/banner-style type reveals Quantity + Vendor; everything else
      (project name, requester, client, due date, priority, Rush, campaign,
      details) stays visible. Submitting creates a real job straight away, in
      the workflow's first ("Requested") status, tagged with a small **Intake**
      badge in the job editor hero — no import/export round-trip needed. Since
      this stays local-first (no backend), the request lands in whichever
      workspace opened the link, so kiosk links are meant for a shared device
      (e.g. a front-desk tablet) rather than broad distribution; a "Done — lock
      this device" button on the confirmation screen revokes access again when
      someone's finished. After submitting, "Submit another request" resets
      the form for the next person in line.
- [x] **Job type templates** ✅ Shipped — each type's default checklist (set in
      Settings → Pick lists) auto-seeds a new job's subtasks. **Subtasks &
      milestones UI** ✅ Shipped — the job editor's new Checklist tab has
      checkable subtasks with a progress bar + rollup badge in the hero, plus
      dated milestones that also appear as chips on the Calendar.
- [x] **Campaigns / programs** ✅ Shipped — a new **Campaigns** nav section lists
      every campaign as a card (status, description, owner, % complete, overdue
      count, latest due date). Open one for a detail view: rollup KPIs, a status
      mix chart, and the full list of linked jobs — add jobs from a searchable
      picker, remove them individually, or jump straight into one. Create, edit
      and delete campaigns inline; renaming or deleting cascades to every linked
      job automatically (jobs still link via the existing free-text Campaign
      field, so the job editor needed no changes). Campaign names already in use
      on jobs are auto-adopted as real campaigns on upgrade — nothing to redo.
- [x] **Status transition rules** ✅ Shipped — each status in **Settings →
      Pick lists → Statuses** now has an optional "Can move to" workflow map
      (a button on each row opens a checklist of allowed next statuses).
      Leaving it unset keeps a status unrestricted — the default for every
      upgraded workspace, so nothing that worked before changes. The demo
      data ships with a sensible workflow pre-wired. Moving a job somewhere
      not on the list (via the Details tab's Status field, dragging a board
      card, or a bulk "Set status…" edit) still works, it just asks for a
      quick confirmation first instead of silently allowing or blocking it.
      Aging indicators were already surfaced on the board (age dot per card)
      and inventory list (age dot + overdue highlight in the Due column).

### Views & UX
- [x] **Focus mode** ✅ Shipped — a target icon in the job editor's hero (and a
      "Focus mode" action in the Jobs list's mobile card menu) opens a calm,
      full-screen, deep-linkable (`#focus/<id>`) view of just one job: its name,
      status, due date and rush flag up top, a live progress bar, then only the
      **Checklist** (subtasks + milestones, still checkable/addable) and the
      **Conversation** (comment thread) — no other tabs, no rail, no topbar.
      "Copy focus link" shares the exact state; "Open full editor" escalates to
      the regular job editor when you need everything else; `Esc` or "Exit
      focus" returns to wherever you were, hash restored via `replaceState` so
      it never pollutes browser history.
- [x] **Timeline / Gantt view** ✅ Shipped — a new **Timeline** nav section plots
      every dated job as a bar from Date In to Due Date, grouped by status
      (colored like the board), with milestone diamonds overlaid on each job's
      lane and a live "today" line. Zoom between Week / Month / Quarter and
      step with Prev / Today / Next; search, Rush-only, Show-done and a status
      filter narrow what's plotted. Jobs with only one date, or no due date
      yet (drawn open-ended with a trailing arrow), still show up.
- [x] **Column drag-to-reorder & resize** in the inventory table; sticky first
      column. ✅ Shipped — on desktop/tablet, drag any Jobs table header left
      or right to reorder it (a live drop indicator shows before/after; a
      plain click still sorts, since HTML5 drag only engages once the mouse
      actually moves). Drag the thin handle on a header's right edge to
      resize that column; double-click the handle to reset it to auto width.
      Whichever column ends up first (after the row-select checkbox) stays
      pinned while scrolling right — so dragging Name or Job # to the front
      keeps it visible next to the row-select checkbox no matter how many
      columns are shown. Order and widths save into the saved view along with
      filters/sort, same "Save view" / "Edit view" flow as before. The mobile
      card list is unchanged (no wide table to scroll there).
- [x] **Inline cell editing** ✅ Shipped — in the desktop/tablet Jobs table, click
      (or focus + Enter) a Name, Type, Client, Status, Priority, Owner, Assignee,
      Due date or Rush cell to edit it right there — a live input/select/date
      picker swaps in, commits on blur/Enter, cancels on Escape. Status still
      honors the workflow's "can move to" rules with a confirmation for unusual
      transitions, and still fires the completion confetti. The mobile card
      list is unchanged (tap still opens the job) since a full-width control
      doesn't suit a card.
- [x] **Saved view sharing** ✅ Shipped — a link icon on any saved view (in the
      Jobs list's views row, or Settings → Saved views' View Library) copies a
      `#view/<code>` URL that packs the view's filters, columns, sort and
      column widths straight into the link — no server, nothing new to store.
      Opening it jumps to Jobs and applies that config as an unsaved working
      view, with a dismissible banner ("Save as view") to adopt it into your
      own library, or just browse it once and move on. Each view already
      carries its own sort/column set independent of the others, so nothing
      further was needed there.
- [x] **Command palette actions** ✅ Shipped — the `/` palette now has a
      **Jobs / Commands** toggle (press `Tab`, or type `>` to jump straight
      in). Commands cover new job, jump to any section, toggle light/dark,
      undo/redo, export all jobs (CSV/Excel/JSON), restart the tour, and
      What's new — `Ctrl`/`Cmd`+`K` opens straight into Commands.
- [x] **Keyboard shortcut cheat-sheet** ✅ Shipped — press `?` anywhere for a
      full overlay of every shortcut, grouped by Navigate/Edit/Help; also
      reachable from the palette's command list and hint bar.

### Reporting
- [x] **End-of-year report generator** ✅ Shipped — a new **Reports** nav
      section: pick a period (This/Last year, This/Last quarter, This month,
      Last 12 months, All time, or a Custom month range) and get a summary of
      what shipped — KPIs (completed, created, on-time %, avg cycle time, rush
      share) each with a trend arrow vs. the equivalent prior period, bar-chart
      breakdowns by type/division/client/owner (click a bar to open that slice
      in Jobs), and a monthly completed-jobs chart. Export via **Copy summary**
      (plain text), **Export Excel** (.xls, KPIs + every breakdown table), or
      **Print report** (clean print stylesheet, Save-as-PDF from the browser).
      Everything is computed live from Store.jobs() — nothing new to store.
- [x] **Custom KPI builder** + savable dashboards. ✅ Shipped — Metrics gained
      an **Overview / Custom** toggle. Custom lets you build your own KPI
      cards: pick a metric (job count, sum/average of a numeric field, average
      cycle time, or on-time delivery %), filter it by status/type/division/
      owner/client + rush, and optionally scope it to a date period (this
      year/quarter/month, last 12 months, or all time). Cards live in named,
      savable **dashboards** — keep several (e.g. a studio-wide one plus a
      per-client one) and switch between them; each card supports edit,
      duplicate and delete from its own menu. A fresh install ships one
      example "Studio Overview" dashboard to show it off; existing workspaces
      upgrade to an empty list (nothing retrofitted). Purely config — every
      value is computed live from `Store.jobs()`, nothing is cached.
- [x] **In-app notifications feed** ✅ Shipped — a bell in the top bar with a live
      unread count surfaces overdue jobs, jobs due within 2 days, approval
      requests, jobs gone stale in their stage, and upcoming/overdue milestones.
      Click through to the job, dismiss individually, or mark the whole feed read;
      everything is computed live (nothing new to store), so it's always in sync.

### Backend progression (design only until asked)
- [ ] **Phase 2 API bridge** — a settings-driven `fetch()` data adapter behind a
      feature flag; graceful fallback to local. Document the REST contract.
- [x] **Remote DB connect flow** ✅ Shipped (v44 built the inspect→seed wizard;
      v49 hardened it: busy-guarded connect button, newer-schema block,
      foreign-DB table summary, one-tap pre-adopt backup download, and a
      failed adopt no longer strands the sync status on "connecting")
      against a configured endpoint (mocked adapter first).
- [x] **Conflict UI** ✅ Shipped — every save now stamps a revision + writer id
      in the shared database's meta; before pushing, sync.js checks whether
      another writer moved the revision and, if so, flags a Conflict (pulsing
      top-bar chip) instead of clobbering them. Clicking it opens a resolve
      dialog with a job-level diff (changed in both / only theirs / only
      yours) and three ways out: Keep mine (force-push), Take theirs (adopt,
      with a one-tap backup first), or decide later. Also fixed along the way:
      settings-only edits never triggered a sync push, and the sync chip
      claimed "Synced" while still connecting.

### Polish backlog (for polish runs)
- [x] **Dashboard KPI tiles are clickable.** ✅ Shipped — the six stat tiles
      (Active jobs, Due this week, Overdue, Completed this month, Avg cycle,
      On-time delivery) were plain unclickable numbers, flagged repeatedly
      across UX sweeps. Each now jumps to Jobs filtered to exactly the set
      behind it (keyboard-accessible, matching the "Status at a glance"
      pills), with a dismissible "Filtered from the Dashboard" banner since
      an ids-based filter has no pill of its own to show/clear. Same pattern
      manager and relay already shipped on their dashboards. Also added the
      changelog's missing `LATEST_VERSION` export (fleet contract, flagged
      three tech sweeps running).
- [x] **Micro-interactions: confetti on job completion.** ✅ Shipped — moving a
      job into any terminal, non-Canceled status (via the Details tab's Status
      field, or dragging a card into a terminal board column) fires a themed
      confetti burst using the active palette's own colors (`celebrate()` in
      `ui.js`). Respects the OS *and* in-app "reduce motion" preference —
      skipped entirely, zero DOM cost either way.
- [x] Print stylesheet for jobs and reports — already shipped (see the
      `@media print` block in `css/styles.css`); marking it done here since the
      backlog hadn't caught up.
- [x] PWA manifest + offline service worker — already shipped (`manifest.json`
      + `sw.js`, network-first with cache fallback, scoped to `/app/`); marking
      done for the same reason.
- [x] **Celebratory streak counter** ✅ Shipped (already live, backlog hadn't
      caught up) — the dashboard hero shows a "N completed this week" badge
      once at least one job finishes this calendar week, reusing `celebrate()`;
      clicking it re-fires the confetti, and it auto-celebrates once per week
      the first time it appears.
- [x] **Smooth board reflow when cards move between columns** ✅ Shipped — the
      Board now uses a small FLIP (First-Last-Invert-Play) helper: before a
      re-render it snapshots every visible card's on-screen rect, then after
      rebuilding, any card that landed somewhere new is nudged back to its old
      spot and eased into place with a transform transition, instead of
      instantly popping into its new column/position. Applies to drag-drop,
      the ◀ ▶ buttons, Shift+←/→ keyboard moves, and toolbar filter changes.
      Automatically degrades to the old instant jump under the OS or in-app
      "reduce motion" setting since both already force `transition:none` /
      near-zero durations globally — no extra motion-preference check needed.
- [x] **Empty-state illustrations per section** ✅ Shipped — a new
      `js/illustrations.js` draws small themed SVG "hero" scenes (a rocket for
      the dashboard's first run, kanban lanes with a card in flight for the
      Board, a gantt bar with a "today" marker for Timeline, a flag with
      linked-job dots for Campaigns, a folder for Documents, bar charts for
      Metrics/Reports, a calendar grid, and a locked shield for Admin) in
      place of the generic icon-in-a-circle, for every section's true
      "nothing here yet" state. Every shape is drawn purely with the app's
      CSS custom properties, so it repaints correctly across all six themes
      for free — nothing new to store, and lighter filtered/no-match empties
      (e.g. "no cards match", "no attachments match your search") keep the
      smaller icon treatment since they're a quick nudge, not a first-run
      moment.
- [x] Performance: virtualize very large lists/boards (>1000 jobs). ✅ Shipped —
      Board columns materialize cards in chunks of 40 as you scroll (an
      IntersectionObserver sentinel that's also a "Show more" button; column
      counts always show the true total; drops target the column body so drag
      works regardless). Timeline caps the grid at 200 rows with an explicit
      "Show all N" footer button (never a silent cut). Verified with a
      1,500-job workspace: board materializes 280 cards instead of ~1,500,
      timeline renders in ~100ms. Inventory was already paginated; Calendar
      already caps per-day chips.
- [x] **Focus hygiene for anchored popovers** ✅ Shipped — `modal()` already
      trapped Tab and restored focus to the trigger on close, but the three
      lighter-weight anchored popovers (Jobs' Type/Filters checklist
      dropdowns, the Export menu, the Notifications bell panel) didn't: a
      keyboard user opening one with Enter/Space could Tab straight out into
      the rest of the page behind it, with no way back without a mouse.
      Extracted a shared `anchoredPopover()` helper in `ui.js` (position +
      outside-click/Escape-close + Tab trap + return-focus-to-anchor,
      mirroring `modal()`'s pattern) and rebuilt all three call sites on it,
      cutting ~30 lines of duplicated close/outside-click/Escape plumbing.
      Also fixed a small listener leak where re-opening the notifications
      panel didn't unwire the previous instance's document-level listeners.
      Remaining: a full axe pass across every view is still open.
- [x] **Admin console tap targets** ✅ Shipped — "Lock admin" (29px) and
      "Generate link" (34px) were both under the 44px thumb-target minimum on
      phones, carried across several UX sweeps. Scoped `.admin-lock-btn`/
      `.admin-gen-btn` classes grow both to 44px tall under ~700px; desktop
      density is unchanged, same targeted pattern as `.kpi .kpi-menu-btn` and
      `.bc-move .btn.icon.sm`. (The rail's 38px `.ps-rail-item` touch target,
      also flagged, lives in the vendored `polecat-shell` — out of scope for
      an app-local fix; belongs in a platform `lib/` slice instead.)

---

## 💡 Idea parking lot
- [x] **Natural-language quick-add** ✅ Shipped — a wand icon in the top bar
  (press `Q`, or "Quick add a job…" in the command palette) opens a single
  text field: type something like *"rush social post for Membership due
  Friday"* and a live preview shows the type, client/campaign, due date and
  rush flag it picked out as you go, using the workspace's own pick lists
  (fuzzy-matched, so renamed types/clients still resolve) and a small
  hand-rolled date parser (weekdays, "in N days", "end of month", explicit
  dates — no dependency). Hitting Enter or "Create job" hands off to the
  normal new-job flow (still opens the full editor afterward, confetti/
  duplicate-detection and all) with whatever it inferred pre-filled — nothing
  here is final, it's just a head start. Leftover words become the job name.
- Client/requester portal (read-only status via token).
- Time tracking per job; capacity planning.
- Slack/email digest export (copy-to-clipboard summaries).
- Theming: per-workspace accent color picker.
- **"On this day" / job anniversary nudges** — surface jobs whose due date or
  completion date lines up with today from a prior year, useful for recurring
  annual campaigns (e.g. "Membership Drive" every spring).
- [x] **Smart duplicate detection on New Job** ✅ Shipped — as a job's name is
  typed in the hero field, a themed callout fuzzy-matches it (Sørensen–Dice
  over character bigrams, plus a same-client boost — no dependency, just a
  small helper in `shared.js`) against every other job's name and, above a
  similarity threshold, lists the near-matches with "Open it" / "Duplicate
  instead" actions. If the job you're editing is still a fresh, untouched
  blank (no name/client/comments/attachments/checked subtasks when the editor
  opened), picking either option quietly discards it too, so choosing the
  existing job never leaves an orphaned duplicate behind — anything with real
  content is always left alone. Dismissing the suggestion for the current text
  won't nag again until the name changes further.
- [x] **Keyboard-only board mode** ✅ Shipped — a focused Board card now
  responds to ↑/↓ to move focus to the next/previous card in the same
  column, and ←/→ to jump into the adjacent column at the same row.
  `Shift`+←/→ moves the focused card to that adjacent status (same rules,
  confirmation and confetti as dragging or the ◀ ▶ buttons) and keeps
  keyboard focus on it in its new column, so a whole triage pass — reading
  a card, deciding, moving it — never needs the mouse. Documented in the
  `?` shortcut sheet's new "Board" group and in the in-app Views docs.
- [x] **Workload heatmap** ✅ Shipped — Metrics' "Workload heatmap" card grids
  the top 8 people by active workload against a 21-day window, one cell per
  person per day, colored by how many active jobs they have due that day
  (darker = more). Prev/Next steps a week at a time, "This week" resets;
  today's column is outlined and weekends are dimmed. Click any colored cell
  to see (and jump straight into) the jobs due, without leaving Metrics.
  Complements the existing per-person workload bars — nothing new to store,
  purely derived from `Store.jobs()`.
- [x] **"Since you've been away" digest** ✅ Shipped — after a gap of 3+ days
  since the dashboard was last open, a dismissible card summarizes what
  changed while away: status moves, new comments, approvals resolved, and new
  jobs created, each row jumping straight to the job. Computed live from the
  existing audit trail (`Store.audit()`); the only new state is a UI-only
  "last seen" timestamp in its own localStorage key (`jt.lastSeen`), same
  pattern as the streak-celebration flag — nothing added to the workspace
  schema.
- [x] **Board WIP limits** ✅ Shipped — each status in **Settings → Pick
  lists → Statuses** now has an optional numeric "WIP #" field (blank =
  unlimited) next to the existing "Can move to" workflow button. Leaving it
  blank keeps a column unrestricted — the default for every upgraded
  workspace and most demo statuses; "In Progress" ships with a limit of 8 to
  show the feature off. On the **Board**, a column over its limit gets a
  red-tinted header, a warning icon, and its count badge switches to
  "N/limit" so the overage is obvious at a glance — purely visual, moving a
  card into a full column still works, it just nudges triage before work
  piles up in one stage.
- **Undo toast for destructive bulk actions** ✅ Shipped — attachment deletes
  (Documents bulk + single, and the job editor's Attachments tab) now apply
  instantly and surface a 7-second "Undo" toast instead of a confirm dialog;
  the IndexedDB blob is only deleted once the window closes (flushed on
  pagehide so closing the tab can't leak), so Undo restores the file
  completely. Helper: `undoToast()` in views/shared.js — reuse it for any
  future destructive action outside the store's undo stack.
- **Command palette recent/frequent ranking** — the `/` palette lists
  commands and jobs in a fixed order; ranking by recency + frequency of use
  (a small localStorage tally, no new schema) would make the 2nd and 3rd
  keystrokes far more often land on the right result.
- [x] **Recurring jobs** ✅ Shipped — the job editor's Details tab (full mode)
  gained a **Recurring** section: a "Repeat this job" toggle (needs a due
  date), a cadence (Weekly / Every 2 weeks / Monthly / Quarterly / Annually),
  and "create next occurrence N days before due" lead time. Once today
  crosses that trigger point, the next occurrence auto-spawns — same type,
  owner, division, campaign and checklist, milestones shifted by the same
  interval — with a toast on load and an audit-trail entry on both jobs. A
  `spawnedNextId` flag stops a job from spawning twice; the clone carries a
  fresh copy of the recurrence config so the chain continues indefinitely. A
  "Repeats" chip shows in the job hero, and the section links straight to
  the already-created next occurrence once one exists. Manually duplicating
  a job (the hero's clone button) does *not* carry recurrence forward, so
  duplicating a recurring job never accidentally starts a second series.
- **Board card "quiet hours" auto-collapse** — a column that's been at zero
  WIP-limit overage and untouched for N days could offer to collapse itself
  (like the rail nav already does) so a board with 10+ statuses stays scannable
  without everyone having to manually manage column width.
- **Relative due-date entry** ("in 3 days", "next Friday", "end of month") for
  the Due Date / Date In fields, parsed client-side with a tiny hand-rolled
  parser (no dependency) and a live preview of the resolved date — quicker
  than opening the date picker for the common cases.
- **Per-view row density toggle** (comfortable / compact) for the Jobs table,
  remembered per saved view alongside columns/sort — compact rows would help
  the "virtualize very large lists" backlog item feel less urgent for
  mid-size workspaces (200–1000 jobs) even before virtualization lands.
- **"Board FLIP" everywhere** — now that the Board eases cards into their new
  position instead of popping (see Polish backlog), the same tiny FLIP helper
  could animate Jobs table rows re-sorting/re-filtering, Campaign cards
  reordering, and Timeline bars shifting zoom levels — one small shared
  utility (`js/ui.js`) instead of one bespoke copy per view.
- [x] **Board columns as a horizontal snap-scroll on phones** ✅ Shipped —
  under ~700px the Board's columns become a one-at-a-time, full-bleed
  horizontal snap-scroll (pure CSS `scroll-snap-type`/`scroll-snap-align`,
  no gesture library), replacing the desktop legend with a live label
  ("In Review · 3 jobs") plus a row of tappable dots — one per visible
  status, colored to match — above the board. Tapping a dot smooth-scrolls
  straight to that column; swiping between columns keeps the label and
  active dot in sync via a lightweight scroll listener. Degrades to instant
  jumps under reduce-motion. Desktop is untouched (legend + narrow columns,
  dots row stays `display:none`) — the natural mobile counterpart to the
  "Inventory table → card list" and "Calendar agenda mode" work already
  shipped.
- [x] **Ambient "today" nudge on the Dashboard** ✅ Shipped — a small
  dismissible callout surfaces the single most time-sensitive thing (the
  most-overdue job, or a rush job due today), linking straight into it.
  Only ever shows when the "since you've been away" digest isn't already
  showing (one gentle prompt at a time), and dismissing it is remembered
  per calendar day (Central Time) in its own `jt.todayNudge.dismissed`
  localStorage key — nothing added to the workspace schema.
- [x] **Cross-job dependency links** ✅ Shipped — the job editor's Details tab
  gained a **Dependencies** section: **Add blocker** opens a searchable
  picker of other jobs (cyclic candidates are grayed out and disabled, so a
  circular dependency can't be created), and each linked blocker shows as a
  removable chip colored by its own status. A job with any open
  (non-terminal) blocker gets a **Blocked** chip in its hero badges, on its
  Board card, and next to its name in the Jobs table/card list — all purely
  derived from `job.blockedBy`, nothing new to poll. Moving a blocked job's
  status (via the Details tab, dragging/keyboard on the Board, or the Jobs
  table's inline/bulk edit) now asks for one shared confirmation that covers
  both "blocked" and the existing "unusual transition" case instead of two
  separate prompts. The reverse **Blocks** list (read-only — every job
  waiting on this one) is computed the same way campaign membership is,
  so there's nothing to keep in sync. Existing jobs upgrade with an empty
  `blockedBy` list — nothing starts out blocked that wasn't already.
- **Theming: per-workspace accent color picker** (already parked above) could
  extend to a small built-in palette gallery (5–6 curated accent pairs beyond
  the two brand palettes) so a workspace can feel distinct without anyone
  having to pick raw hex values.
