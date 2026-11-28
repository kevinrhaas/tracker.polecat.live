// -----------------------------------------------------------------------
// sources/base.js — the DataSource contract every backend adapter implements.
//
// A DataSource is a plain object exposing:
//   id, label, blurb, icon, accent
//   local             — true only for the always-present local fallback
//   async test(cfg)      → { ok, error? }
//   async probe(cfg)     → { state:'empty'|'polecat', app?, schemaVersion?, tables }
//   async head(cfg)      → { rev, writer }   (optional; conflict detection)
//   async load(cfg)      → snapshot
//   async save(cfg, snapshot, sync?) → { ok, error? }
//
// Every method is async and NEVER throws for an expected condition (bad
// access, empty workspace) — those come back in the result. A thrown error
// means a genuine, unexpected fault.
// -----------------------------------------------------------------------

// A friendly, human summary line from a probe/summarize result.
export function describeContents(res){
  const tbls = (res.tables||[]).filter(t=>t.count>0);
  if(!tbls.length) return 'no rows yet';
  return tbls.map(t=>`${t.count} ${t.name}`).join(', ');
}
