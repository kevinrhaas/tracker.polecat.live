// -----------------------------------------------------------------------
// views/docs.js — the in-app documentation center.
//
// A two-pane reader: a sticky topic list on the left, one long scrollable
// prose column on the right. Content is split into a friendly USER GUIDE and
// an accurate DEVELOPER DOCS section, the latter written to match this repo
// (see store.js / access.js / theme.js / app.js). Topic clicks scroll to the
// matching section; an IntersectionObserver keeps the nav highlight in sync.
// -----------------------------------------------------------------------
import { el, escapeHtml } from '../../vendor/polecat-shell/ui.js';
import { icon } from '../icons.js';
import { startTour } from '../tour.js';
import { openWhatsNew } from '../changelog.js';
import { APP_VERSION } from '../changelog.js';

// Each topic: { id, group, title, icon, html }. `group` splits the nav.
function topics(){ return [
  // ----------------------------- USER GUIDE -----------------------------
  { id:'getting-started', group:'user', title:'Getting started', icon:'rocket', html:`
    <h2>Getting started</h2>
    <p>Tracker is the creative team's job console — a single place to log projects,
    watch them move through the pipeline, and report on what's shipping. It runs entirely
    in your browser, so it's fast and works offline once loaded.</p>
    <h3>How access works</h3>
    <p>The app is invite-only. You get in one of two ways: open a <b>share link</b> someone
    sent you, or paste an <b>access token</b> on the unlock screen. Admins hold a special
    admin token that also lets them mint invites (see <a data-jump="sharing">Sharing &amp; access</a>).</p>
    <h3>Create your first job</h3>
    <ol>
      <li>Click <b>New Job</b> (top-right, on every screen).</li>
      <li>Give it a name — that's the only required field. A job number is assigned automatically.</li>
      <li>Fill in type, client, division, due date and anything else you know. You can always come back.</li>
      <li>Save. The job now appears in your Dashboard, Jobs list, Board and Calendar.</li>
    </ol>
    <h3>Quick add</h3>
    <p>Press <kbd>Q</kbd> or the wand icon in the top bar for a faster way in: type a plain
    sentence like <i>"rush social post for Membership due Friday"</i> and Tracker picks out
    the type, client or campaign, due date and rush flag as you type, then creates the job and
    opens the full editor so you can fill in anything it didn't catch.</p>
    <h3>The dashboard</h3>
    <p>Your home screen surfaces live KPIs (open jobs, due soon, overdue, rush), your
    favorites, and recently touched jobs — a quick daily launchpad.</p>
    <h3>Notifications</h3>
    <p>The bell icon in the top bar keeps a running feed of what needs attention right
    now — overdue jobs, jobs due in the next couple of days, approval requests, jobs
    that have gone quiet in their current stage, and upcoming or overdue milestones.
    Click any entry to jump straight to that job, dismiss ones you've handled with the
    <b>×</b>, or clear the whole feed with <b>Mark all read</b>. It's all computed live from
    your jobs — nothing to configure.</p>` },

  { id:'managing-jobs', group:'user', title:'Managing jobs', icon:'edit', html:`
    <h2>Managing jobs</h2>
    <h3>Statuses &amp; workflow</h3>
    <p>Every job has a <b>status</b> (In Progress, Waiting, Completed, and so on). Statuses
    are ordered and color-coded, and some are <em>terminal</em> (done/canceled). Aging dots
    quietly flag jobs that have sat in one stage too long — green is healthy, amber is
    slowing, red is stale.</p>
    <h3>The job editor</h3>
    <p>Open any job to edit it. The editor is organized into tabs:</p>
    <ul>
      <li><b>Details</b> — the core fields: type, client, divisions, designers, dates, PO &amp; invoice info.</li>
      <li><b>Checklist</b> — a checkable subtasks list (seeded from the job's type) with a progress
      rollup, plus dated <b>milestones</b> that also show up on the Calendar.</li>
      <li><b>Activity</b> — a running discussion thread; every comment is timestamped and attributed.</li>
      <li><b>Approval</b> — request review, then mark <em>Approved</em> or <em>Changes requested</em>. Each round is logged.</li>
      <li><b>Attachments</b> — link deliverables and reference files to the job. Uploading a new
      file over an existing one via the upload icon keeps the old file in a per-attachment
      <b>version history</b> — open it with the clock icon to download or restore any prior
      version.</li>
      <li><b>History</b> — an audit trail of every change: who changed what, and when.</li>
    </ul>
    <h3>Undo anything</h3>
    <p>Made a mistake? Press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Z</kbd> or use the undo arrow in the
    top bar. Redo with <kbd>Shift</kbd> held. The last 200 changes are undoable.</p>
    <h3>Clone &amp; delete</h3>
    <p>Duplicate a similar job with <b>Clone</b> (it copies the details and assigns a new number),
    or delete one you no longer need — deletes are undoable too. Cloning never carries recurrence
    forward, so duplicating a repeating job doesn't accidentally start a second series.</p>
    <h3>Recurring jobs</h3>
    <p>For work that repeats — a weekly newsletter, a monthly report, an annual renewal — open the
    Details tab's <b>Recurring</b> section, set a due date, and turn on <b>Repeat this job</b>. Pick a
    cadence (weekly, every 2 weeks, monthly, quarterly, or annually) and how many days before the due
    date the next occurrence should be created. Once that day arrives, the next occurrence auto-spawns
    with the same type, owner, division, campaign and checklist — no need to remember to clone it
    yourself.</p>
    <h3>Dependencies</h3>
    <p>When one deliverable gates another — photography before the print ad that uses it, a brand
    refresh before the collateral built on it — open the Details tab's <b>Dependencies</b> section
    and <b>Add blocker</b> to link the job it's waiting on. A job with any open (non-terminal)
    blocker shows a <b>Blocked</b> chip in its hero and on its Board card / Jobs row; moving a
    blocked job's status asks for a quick confirmation instead of silently allowing it, the same
    pattern as an unusual status transition. The <b>Blocks</b> list is the read-only inverse — every
    job waiting on this one — so you can see the whole chain from either side. Circular
    dependencies are rejected outright.</p>
    <h3>Focus mode</h3>
    <p>Heads-down on one deliverable? Click the target icon in a job's hero (or its
    <b>Focus mode</b> action in the Jobs list) for a calm, full-screen view of just that
    job's name, status, checklist and comment thread — no tabs, no rail, no topbar. Copy
    a shareable focus link, jump to the full editor any time, or press <kbd>Esc</kbd> to leave.</p>` },

  { id:'views-filters', group:'user', title:'Views, filters & export', icon:'list', html:`
    <h2>Views, filters &amp; export</h2>
    <h3>Four ways to look at work</h3>
    <ul>
      <li><b>List</b> — a sortable, filterable table with the columns you choose.</li>
      <li><b>Board</b> — a Kanban board grouped by status; drag a card to change its status,
      or focus one and use the arrow keys to move around and <kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd>
      to change its status — no mouse required.</li>
      <li><b>Calendar</b> — jobs plotted on their due dates.</li>
      <li><b>Timeline</b> — a Gantt-style view: each job is a bar from its Date In to its
      Due Date, grouped by status, with milestones overlaid and a live "today" line.
      Zoom to Week, Month or Quarter and step back and forth with Prev/Today/Next.</li>
    </ul>
    <h3>Pill filters</h3>
    <p>Along the top of the Jobs list, tap the pill filters to narrow by status, type,
    client, division, priority, rush, or "mine". Combine as many as you like — the count
    updates instantly.</p>
    <h3>Saved views</h3>
    <p>Got a filter + column + sort combination you use often? Save it as a named view and
    it'll be one click away next time. Manage every view from <b>Settings → Saved views</b>.</p>
    <p>Click the <b>link icon</b> next to a saved view (in the Jobs list or the View Library) to
    copy a shareable link. Opening it loads that same filter/column/sort combination as an
    unsaved working view, with a banner offering to save it into your own library — the whole
    view config rides in the link itself, nothing is uploaded anywhere.</p>
    <h3>Exporting</h3>
    <p>Export the current list to <b>CSV</b>, <b>Excel</b> (.xls), or <b>JSON</b> from the Jobs
    toolbar. The JSON export from Settings is a full workspace backup you can re-import later
    (see <a data-jump="importing">Importing data</a>).</p>` },

  { id:'campaigns', group:'user', title:'Campaigns', icon:'flag', html:`
    <h2>Campaigns</h2>
    <p>A campaign groups related jobs — a product launch, an annual event, a rebrand — so you can
    see rollup status in one place instead of hunting across the Jobs list.</p>
    <h3>Creating &amp; managing</h3>
    <p>Open <a data-go="campaigns">Campaigns</a> and click <b>New campaign</b> to give it a name,
    status (Active, Planned, On hold, Complete), owner and description. Every campaign card shows
    its % complete, job count, overdue count and latest due date at a glance.</p>
    <h3>Linking jobs</h3>
    <p>Open a campaign for a detail view with rollup KPIs, a status-mix chart, and the full list of
    linked jobs. Use <b>Add jobs</b> to search and attach existing jobs, or remove one with the
    <b>×</b> next to it. You can also set a job's <b>Campaign</b> field directly from its own
    editor (Deliverables section) — either way stays in sync.</p>
    <p>Renaming or deleting a campaign automatically updates every job linked to it, so nothing is
    ever left pointing at a campaign that no longer exists.</p>` },

  { id:'reports', group:'user', title:'Reports', icon:'presentation', html:`
    <h2>Reports</h2>
    <p><a data-go="reports">Reports</a> generates a shareable summary for any date range — the
    "end of year report" you'd otherwise build by hand. Unlike <a data-go="metrics">Metrics</a>,
    which always shows the live, right-now picture, Reports is scoped to a period and compares it
    against the equivalent prior period.</p>
    <h3>Picking a period</h3>
    <p>Choose a preset (This year, Last year, This/Last quarter, This month, Last 12 months, All
    time) or <b>Custom…</b> to pick your own start and end month.</p>
    <h3>What's in it</h3>
    <ul>
      <li>KPIs — completed, created, on-time delivery, average cycle time, and rush share — each
      with a trend arrow versus the prior period of the same length.</li>
      <li>Breakdowns of completed work by type, division, client and owner; click any bar to open
      that slice in the Jobs list.</li>
      <li>A monthly completed-jobs chart across the period.</li>
    </ul>
    <h3>Sharing it</h3>
    <p>Use <b>Copy summary</b> for a quick plain-text digest to paste into an email or chat,
    <b>Export Excel</b> for the full KPI + breakdown tables as a spreadsheet, or <b>Print report</b>
    for a clean, print-friendly page (Save as PDF from the browser's print dialog works great).</p>
    <h3>Custom KPI dashboards</h3>
    <p>The <b>Custom</b> tab on <a data-go="metrics">Metrics</a> lets you build your own KPI cards —
    pick a metric (count, sum/average of a field, average cycle time, or on-time delivery %), filter
    it to exactly the status, type, division, owner or client you care about, and optionally scope it
    to a date period. Save several cards into a named dashboard, and keep as many dashboards as you
    like — a "Client X Overview" alongside your studio-wide one, for example. Everything is computed
    live from your current jobs; only the card configuration itself is saved.</p>` },

  { id:'importing', group:'user', title:'Importing data', icon:'upload', html:`
    <h2>Importing data</h2>
    <p>The <a data-go="import">Import wizard</a> walks you through bringing outside data in,
    step by step. It accepts:</p>
    <ul>
      <li><b>Tracker JSON</b> — a workspace export from Settings; imported whole, no mapping needed.</li>
      <li><b>CSV / TSV</b> — the classic spreadsheet export.</li>
      <li><b>Excel</b> — save your sheet as CSV, or copy-paste the cells straight into the wizard.</li>
      <li><b>Microsoft Forms</b> — export responses to Excel/CSV, then import that file the same way.</li>
      <li><b>Load sample data</b> — one click adds ~40 realistic, fully made-up jobs so you can explore. Import your own real export when ready.</li>
    </ul>
    <h3>Column mapping</h3>
    <p>For spreadsheet-style data the wizard shows a mapping table and pre-guesses which
    source column feeds which Tracker field (e.g. <span class="mono">Project ID → Job #</span>,
    <span class="mono">Project Name → Project</span>). Adjust any guess with the dropdowns.</p>
    <h3>Safe by design</h3>
    <p>Before anything is written, a preview grades every row as OK, Warning, Duplicate or
    Error, with a reason for each. Choose whether to import only the valid rows or nothing at
    all, and whether to skip duplicate job numbers or auto-renumber them. Cancel any time —
    nothing is saved until the final confirm. Afterward you can download an error report of
    any skipped rows.</p>
    <p><button class="btn sm primary" data-go="import">${icon('upload',15)}<span>Open the Import wizard</span></button></p>` },

  { id:'numbers-icons', group:'user', title:'Job numbers & icons', icon:'tag', html:`
    <h2>Job numbers &amp; icons</h2>
    <h3>Auto-numbering</h3>
    <p>Job numbers increment automatically and are guaranteed unique — you never have to pick
    one. You <em>can</em> override a number manually; the app won't let two jobs share it.</p>
    <h3>Choosing an icon</h3>
    <p>Each job gets a little deliverable icon (print, video, social, email, web…). We pick a
    sensible default from the project type, but you can change it in the job editor's icon
    picker to make jobs easy to spot at a glance.</p>` },

  { id:'sharing', group:'user', title:'Sharing & access', icon:'key', html:`
    <h2>Sharing &amp; access</h2>
    <h3>Admin tokens &amp; invites</h3>
    <p>Admins unlock the app with an admin token, which also enables the <b>Admin</b> screen for
    minting invites. Each invite is a signed link you can send to a teammate; you can set an
    expiry and revoke it later.</p>
    <h3>Share links</h3>
    <p>You can generate a link that deep-links straight to a specific job. Anyone who opens it
    with a valid token lands on that job.</p>
    <h3>Kiosk / intake links</h3>
    <p>A kiosk link (minted from Admin with the "Kiosk / intake-only" toggle) skips the app
    entirely and opens straight into a friendly, distraction-free <b>"Submit a job request"</b>
    form — no dashboard, no nav, no other jobs visible. Whoever fills it out and hits submit
    creates a real job (in the "Requested" status, tagged with a small <b>Intake</b> badge)
    directly in whichever workspace opened the link — great for a shared front-desk device
    where anyone on the team can drop off a request.</p>
    <div class="doc-note warn"><b>Security note.</b> Share links expose the linked jobs to anyone
    holding the link and a valid token. Treat them like passwords, and don't put confidential
    client data behind a shared link.</div>` },

  { id:'themes-a11y', group:'user', title:'Themes & accessibility', icon:'palette', html:`
    <h2>Themes &amp; accessibility</h2>
    <h3>Six themes</h3>
    <p>Two palettes — <b>Agency</b> (ADA-inspired green & blue) and <b>Polecat</b> (warm brown/amber)
    — each in <b>Dark</b>, <b>Light</b>, or <b>System</b>. That's six combinations; the default is
    Agency Dark. Flip light/dark instantly with the sun/moon button in the top bar, or pick a
    full theme in Settings.</p>
    <h3>Built to be usable by everyone</h3>
    <ul>
      <li>Full keyboard navigation with visible focus rings.</li>
      <li>ARIA labels and strong color contrast throughout.</li>
      <li><b>Reduced motion</b> is respected — animations are disabled if your OS asks, or via Settings.</li>
      <li><b>Simple mode</b> tones down density for a calmer, more focused layout.</li>
    </ul>` },

  { id:'shortcuts', group:'user', title:'Tips & shortcuts', icon:'bolt', html:`
    <h2>Tips &amp; keyboard shortcuts</h2>
    <table class="kbd-tbl">
      <tr><td><kbd>/</kbd></td><td>Jump to search — find a job by number, name, client or status</td></tr>
      <tr><td><kbd>Q</kbd></td><td>Quick add — describe a job in plain text ("rush social post for Membership due Friday") and Tracker fills in the type, client/campaign, due date and rush flag for you</td></tr>
      <tr><td><kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>K</kbd></td><td>Open the command palette — jump to a section, toggle theme, undo/redo, export, restart the tour</td></tr>
      <tr><td><kbd>Tab</kbd></td><td>Inside search: switch between <b>Jobs</b> and <b>Commands</b></td></tr>
      <tr><td><kbd>&gt;</kbd></td><td>Typed as the first character in search: jump straight to Commands</td></tr>
      <tr><td><kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Z</kbd></td><td>Undo the last change</td></tr>
      <tr><td><kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></td><td>Redo</td></tr>
      <tr><td><kbd>?</kbd></td><td>Open the full keyboard shortcut cheat-sheet</td></tr>
      <tr><td><kbd>Esc</kbd></td><td>Close a dialog or the job editor</td></tr>
      <tr><td><kbd>Enter</kbd></td><td>Open the focused board card or list row</td></tr>
    </table>
    <p class="tiny muted">All timestamps in the app are shown in Central Time.</p>` },

  // --------------------------- DEVELOPER DOCS ---------------------------
  { id:'architecture', group:'dev', title:'Architecture overview', icon:'layers', html:`
    <h2>Architecture overview</h2>
    <p>Tracker is a <b>local-first</b>, single-page app built with plain HTML, CSS and
    ES modules — <b>no framework and no build step</b>. You can open the source, edit a file,
    and reload. Key modules:</p>
    <ul>
      <li><span class="mono">app.js</span> — boot, the invite gate, hash routing, the top bar, and global glue. Hands every view a <span class="mono">ctx</span> object (<span class="mono">go</span>, <span class="mono">refresh</span>, <span class="mono">newJob</span>, <span class="mono">openJob</span>, <span class="mono">undo</span>, <span class="mono">redo</span>, <span class="mono">toast</span>).</li>
      <li><span class="mono">store.js</span> — the data model singleton: jobs, metadata pick lists, saved views, audit trail and undo/redo. Emits events (<span class="mono">change</span>, <span class="mono">jobs</span>, <span class="mono">meta</span>…) that views subscribe to.</li>
      <li><span class="mono">views/*</span> — one module per section (home, inventory, board, calendar, timeline, campaigns, metrics, documents, import, docs, admin, settings) exporting a <span class="mono">render…(view, ctx, params)</span> function.</li>
      <li><span class="mono">access.js</span> — the token gate (see <a data-jump="security">Security</a>).</li>
      <li><span class="mono">theme.js</span> — palette + light/dark, applied as <span class="mono">data-palette</span>/<span class="mono">data-theme</span> on <span class="mono">&lt;html&gt;</span>.</li>
      <li><span class="mono">ui.js</span> — a tiny DOM toolkit (<span class="mono">el</span>, <span class="mono">modal</span>, <span class="mono">toast</span>, formatters); <span class="mono">icons.js</span> — inline SVG icon set.</li>
      <li><span class="mono">idb.js</span> — a tiny IndexedDB wrapper storing attachment file bytes, keyed by attachment id (see <a data-jump="storage">Storage &amp; migration</a>).</li>
    </ul>` },

  { id:'data-model', group:'dev', title:'Data model & schema', icon:'db', html:`
    <h2>Data model &amp; schema</h2>
    <p>Everything persists under the single localStorage key <span class="mono">jt.workspace</span>
    as one JSON blob: <span class="mono">{ schemaVersion, jobs, meta, views, campaigns, favorites,
    recents, config, audit, nextJobNumber }</span>.</p>
    <h3>The job shape</h3>
    <pre><code>{ id, jobNumber, letter, name, type, client,
  divisions:[], designers:[], status, requester,
  owner, assignee, priority, rush,
  dateIn, dueDate, inHandsDate, dateCompleted,
  quantity, deliverables, vendor, programId,
  glNumber, contractNumber, po1, po1amt, po2, po2amt,
  invoiceDate, invoiceNumber, invoiceAmount, postageCost,
  campaign, notes, comments:[],
  attachments:[{id,name,size,type,ts,version,mock,tags:[],by,
    versions:[{version,blobId,name,size,type,ts,by,mock}]}],
  subtasks:[{id,text,done}], milestones:[{id,name,date,done}],
  blockedBy:[jobId], approval:{state,rounds:[]}, icon,
  createdAt, updatedAt, createdBy, updatedBy }</code></pre>
    <h3>Metadata (managed pick lists)</h3>
    <p><span class="mono">meta</span> holds the editable lists that drive dropdowns and coloring:
    <span class="mono">statuses</span> (name, color, order, terminal, ageDays, allowedNext, wipLimit),
    <span class="mono">types</span> (name, icon, checklist), plus divisions, priorities, letters,
    vendors, clients and <span class="mono">people</span>.</p>
    <h3>Subtasks &amp; milestones</h3>
    <p>A new job's <span class="mono">subtasks</span> checklist is seeded from its type's default
    <span class="mono">checklist</span> (managed in <a data-go="settings">Settings → Pick lists</a>);
    changing a job's type reseeds it, but only while nothing has been added or checked yet. The
    job editor's <b>Checklist</b> tab shows a progress rollup and lets you add/check/reorder
    subtasks and add dated <span class="mono">milestones</span>, which also surface as chips on
    the <a data-go="calendar">Calendar</a>.</p>
    <h3>Dependencies</h3>
    <p>A job's <span class="mono">blockedBy</span> is a list of other job ids it depends on; the
    inverse ("blocks") is never stored, only computed by scanning for jobs whose
    <span class="mono">blockedBy</span> includes this one — same approach as campaign membership.
    Adding a blocker is rejected if it would create a cycle (walks the candidate's own
    <span class="mono">blockedBy</span> chain looking for a path back to the job being edited).</p>
    <h3>Numbering</h3>
    <p>Job numbers start at <span class="mono">14800</span> and increment; uniqueness is enforced
    on write. The schema is versioned (<span class="mono">SCHEMA = 13</span>).</p>` },

  { id:'storage', group:'dev', title:'Storage & migration', icon:'history', html:`
    <h2>Storage &amp; migration strategy</h2>
    <h3>Today: localStorage + IndexedDB</h3>
    <p>The workspace (jobs, metadata, views, settings, audit trail) lives in
    <span class="mono">localStorage</span> as one JSON blob, re-serialized on every mutation —
    simple, synchronous, offline-friendly, at the cost of a few-MB quota (the store emits a
    <span class="mono">quota</span> event when it fills up). That blob stays text-only and
    portable for export/import because binaries live elsewhere.</p>
    <h3>Attachments</h3>
    <p>In a shared cloud workspace, files are stored in <b>Firebase Cloud Storage</b>
    (<span class="mono">js/cloudfiles.js</span>) so everyone in the workspace can open them; only
    the workspace's members can read or change its files, and each browser keeps a copy as a cache.
    Outside a cloud workspace, files stay in this browser, as described next.</p>
    <p>File bytes are stored in <b>IndexedDB</b> (<span class="mono">js/idb.js</span>, database
    <span class="mono">jt-files</span>), keyed by the attachment's id — a job's
    <span class="mono">attachments</span> array only ever holds metadata (name, size, type, tags,
    who added it). Turning on <b>Mock Uploads</b> (Settings → Data &amp; Privacy) skips IndexedDB
    entirely and keeps metadata only, capped by <span class="mono">maxFileMB</span>. Uploading a
    replacement file archives the outgoing one into that attachment's
    <span class="mono">versions</span> list (its own metadata + a separate IndexedDB key) so it can
    be downloaded or restored later — restoring always creates a new version rather than rewinding
    the counter, keeping the history a clean, ever-increasing timeline. The
    <a data-go="documents">Document Library</a> section lists every attachment across every job for
    search, tagging and cleanup. Because binaries live in IndexedDB rather than the exported JSON,
    a workspace export/import moves metadata but not file bytes, and <b>Reset all local data</b>
    (Settings → Data &amp; Privacy) clears both.</p>
    <h3>Migration never wipes data</h3>
    <p>On load, <span class="mono">Store._migrate()</span> upgrades an old blob field-by-field —
    every step is <b>additive</b>, so a new deploy backfills missing fields (icons, comment/
    approval arrays, config sub-objects) without ever dropping what's there. Downgrades degrade
    gracefully rather than crash.</p>` },

  { id:'formats', group:'dev', title:'Import / export formats', icon:'download', html:`
    <h2>Import / export formats</h2>
    <h3>Tracker JSON (preferred)</h3>
    <p><span class="mono">Store.exportAll()</span> emits <span class="mono">{ format:"tracker.v3",
    exportedAt, …workspace }</span> — a complete, re-importable backup. <span class="mono">importAll(blob,
    {merge})</span> either merges the jobs or replaces the workspace wholesale.</p>
    <h3>CSV / Excel</h3>
    <p>List export produces UTF-8 CSV (with BOM) and an <span class="mono">.xls</span> HTML table
    that Excel opens natively — no binary xlsx library required. The import wizard reads CSV/TSV
    with a quote-aware parser (handles embedded commas, newlines and doubled quotes).</p>
    <h3>Airtable mapping</h3>
    <p>The wizard also reads Airtable's <span class="mono">records[].fields</span> JSON. It
    maps its headers to job fields — e.g. <span class="mono">Project ID → jobNumber</span>,
    <span class="mono">Division Code → divisions</span> (array), <span class="mono">Designer Name →
    designers</span> (array), <span class="mono">Comments → notes</span>.</p>` },

  { id:'security', group:'dev', title:'Security & limitations', icon:'shield', html:`
    <h2>Security &amp; limitations</h2>
    <p>The gate in <span class="mono">access.js</span> uses <b>ECDSA P-256</b> signatures: the
    <b>public key</b> is embedded so any client can <em>verify</em> a token, while the <b>private
    key is the admin token</b> and is the only thing that can <em>mint</em> invites. Tokens are
    signed payloads carried in the URL (<span class="mono">?token=…</span>); nothing is checked
    against a server.</p>
    <div class="doc-note warn"><b>This is a preview gate, not hard security.</b> The source is
    public, so a determined user can read it and remove the gate. It stops casual access and gives
    a clean invite flow — which is exactly what "invite-only preview" needs. Because data is local
    and share links expose linked jobs, do not store confidential client data here.</div>` },

  { id:'roadmap', group:'dev', title:'Backend roadmap', icon:'rocket', html:`
    <h2>Backend roadmap</h2>
    <p>The store is deliberately abstracted so the persistence layer can evolve without
    rewriting the views.</p>
    <ol>
      <li><b>Local-first.</b> The working copy is always in this browser (localStorage, IndexedDB
      for attachments), so every view is instant and works offline.</li>
      <li><b>Firebase (now).</b> Sign in with Google, Microsoft, or email (Firebase
      Authentication). The team's workspace lives in <b>Cloud Firestore</b>; every change mirrors
      up a moment later, and the security rules let only the owner and the people they add open it.
      Previews keep their own dev data in the same project, so they never touch production workspaces.</li>
      <li><b>Next.</b> Attachments in Cloud Storage, and realtime updates instead of refresh-on-load.</li>
    </ol>` },

  { id:'deployment', group:'dev', title:'Deployment', icon:'compass', html:`
    <h2>Deployment</h2>
    <p>The app is a static site served from <b>GitHub Pages</b> at
    <span class="mono">tracker.polecat.live</span> (set via the <span class="mono">CNAME</span>
    file). Because there's no build step, deploys are just the files.</p>
    <h3>GitHub Actions</h3>
    <ul>
      <li><b>Deploy</b> — publishes the site to Pages on push.</li>
      <li><b>Hourly self-improve</b> — a scheduled workflow that iterates on the app and stamps the
      changelog at ship time (dates are stamped server-side so they can't be fabricated).</li>
    </ul>
    <p class="tiny muted">Current version: v${escapeHtml(APP_VERSION)}.</p>` },
]; }

export function renderDocs(view, ctx, params){
  ensureDocsCss();
  const list = topics();

  const wrap = el('div',{class:'view'});

  // Header with quick actions.
  const head = el('div',{class:'section-head'});
  head.append(
    el('h2',{text:'Documentation'}),
    el('span',{class:'sub', text:'User guide & developer reference'}),
    el('span',{class:'sp'}),
    el('button',{class:'btn sm ghost', html:`${icon('compass',15)}<span>Restart tour</span>`,
      onclick:()=>startTour(ctx)}),
    el('button',{class:'btn sm ghost', html:`${icon('sparkle',15)}<span>What's new</span>`,
      onclick:()=>openWhatsNew()}),
  );
  wrap.append(head);

  const layout = el('div',{class:'doc-layout'});

  // ---- left: sticky topic nav -------------------------------------------
  const nav = el('nav',{class:'doc-nav', 'aria-label':'Documentation topics'});
  const linkFor = {};
  function group(label, g){
    nav.append(el('div',{class:'doc-nav-h', text:label}));
    list.filter(t=>t.group===g).forEach(t=>{
      const a = el('a',{class:'doc-nav-i', href:'#docs', 'data-id':t.id,
        html:`${icon(t.icon,15)}<span>${escapeHtml(t.title)}</span>`,
        onclick:e=>{ e.preventDefault(); scrollTo(t.id); }});
      linkFor[t.id] = a;
      nav.append(a);
    });
  }
  group('User guide', 'user');
  group('Developer docs', 'dev');

  // ---- right: prose column ----------------------------------------------
  const body = el('div',{class:'doc-body'});
  list.forEach(t=>{
    const sec = el('section',{class:'doc-sec', id:'doc-'+t.id, 'aria-label':t.title});
    sec.innerHTML = t.html;
    body.append(sec);
  });

  // Delegate in-content links: [data-go] navigates, [data-jump] scrolls.
  body.addEventListener('click', e=>{
    const go = e.target.closest('[data-go]');
    if(go){ e.preventDefault(); ctx.go(go.getAttribute('data-go')); return; }
    const jump = e.target.closest('[data-jump]');
    if(jump){ e.preventDefault(); scrollTo(jump.getAttribute('data-jump')); }
  });

  layout.append(nav, body);
  wrap.append(layout);
  view.append(wrap);

  function scrollTo(id){
    const target = body.querySelector('#doc-'+id);
    if(target) target.scrollIntoView({ behavior:'smooth', block:'start' });
    setActive(id);
  }
  function setActive(id){
    Object.values(linkFor).forEach(a=>a.classList.remove('on'));
    linkFor[id]?.classList.add('on');
  }

  // Keep the nav highlight synced to the section in view.
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(entries=>{
      const vis = entries.filter(en=>en.isIntersecting)
        .sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];
      if(vis) setActive(vis.target.id.replace('doc-',''));
    }, { rootMargin:'-15% 0px -70% 0px', threshold:0 });
    body.querySelectorAll('.doc-sec').forEach(s=>io.observe(s));
  }
  setActive(list[0].id);
}

// Append the docs-specific prose styles once.
function ensureDocsCss(){
  if(document.getElementById('docs-css')) return;
  const css = `
/* docs additions */
.doc-layout{display:grid;grid-template-columns:232px 1fr;gap:26px;align-items:start}
.doc-nav{position:sticky;top:8px;display:flex;flex-direction:column;gap:2px;max-height:calc(100vh - 120px);overflow-y:auto;scrollbar-width:thin}
.doc-nav-h{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);margin:14px 8px 4px}
.doc-nav-h:first-child{margin-top:0}
.doc-nav-i{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:9px;color:var(--text-2);font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;border-left:2px solid transparent}
.doc-nav-i:hover{background:var(--surface-2);color:var(--text);text-decoration:none}
.doc-nav-i.on{background:var(--surface-2);color:var(--text);border-left-color:var(--brand)}
.doc-body{max-width:760px;min-width:0}
.doc-sec{scroll-margin-top:12px;padding-bottom:10px;margin-bottom:26px;border-bottom:1px solid var(--border)}
.doc-sec:last-child{border-bottom:none}
.doc-body h2{font-size:21px;margin:6px 0 12px;letter-spacing:-.02em}
.doc-body h3{font-size:15px;margin:20px 0 7px;color:var(--text)}
.doc-body p{color:var(--text-2);line-height:1.7;margin:0 0 12px}
.doc-body ul,.doc-body ol{color:var(--text-2);line-height:1.7;margin:0 0 12px;padding-left:22px}
.doc-body li{margin-bottom:5px}
.doc-body li>b,.doc-body p>b{color:var(--text)}
.doc-body a{color:var(--brand-2);cursor:pointer;font-weight:600}
.doc-body code{font-family:var(--mono);font-size:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:1px 6px;color:var(--text)}
.doc-body pre{background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:14px 16px;overflow-x:auto;margin:0 0 14px}
.doc-body pre code{background:none;border:none;padding:0;font-size:12px;line-height:1.6;color:var(--text-2);white-space:pre}
.doc-body .mono{font-family:var(--mono);font-size:12.5px;color:var(--text)}
.doc-note{border-radius:11px;padding:12px 15px;margin:0 0 14px;font-size:13px;line-height:1.6;color:var(--text-2);background:var(--surface-2);border:1px solid var(--border)}
.doc-note.warn{border-color:color-mix(in srgb,var(--warning) 45%,var(--border));background:color-mix(in srgb,var(--warning) 10%,var(--surface))}
.doc-note b{color:var(--text)}
.kbd-tbl{border-collapse:collapse;width:100%;margin:0 0 12px}
.kbd-tbl td{padding:8px 10px;border-bottom:1px solid var(--border);color:var(--text-2);font-size:13px;vertical-align:middle}
.kbd-tbl td:first-child{white-space:nowrap;width:1%}
@media (max-width:820px){
  .doc-layout{grid-template-columns:1fr}
  .doc-nav{position:static;flex-direction:row;flex-wrap:wrap;max-height:none;margin-bottom:8px;gap:6px}
  .doc-nav-h{width:100%;margin:8px 4px 2px}
  .doc-nav-i{border-left:none;border:1px solid var(--border)}
  .doc-nav-i.on{border-color:var(--brand)}
}`;
  document.head.append(el('style',{id:'docs-css', text:css}));
}
