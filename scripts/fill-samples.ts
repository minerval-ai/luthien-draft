// Asks the public graph what it says of each node in samples/content.ts and
// samples/reports, and writes samples/filled.json, with each view in the form
// GET /claims/:id/view answers in.
// Free, and needs no key.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { nodesNamed } from "../lib/document.ts";
import { SAMPLES } from "../samples/content.ts";
import type { Json } from "../minerval/schemas.ts";

const API = process.env.MINERVAL_API_URL ?? "https://api.claimgraph.io";
const SITE = "https://minerval.ai";

const ids = new Set<string>();
const each = (value: Json, visit: (o: { [k: string]: Json }) => Json | undefined): Json => {
  if (Array.isArray(value)) return value.map((x) => each(x, visit));
  if (value === null || typeof value !== "object") return value;
  return visit(value) ?? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, each(v, visit)]));
};
for (const content of Object.values(SAMPLES)) each(content, (o) => { if (typeof o.$node === "string") ids.add(o.$node); return undefined; });

const folder = new URL("../samples/reports/", import.meta.url);
const bodies = Object.fromEntries(await Promise.all((await readdir(folder)).map(async (file) => [file.replace(/\.md$/, ""), await readFile(new URL(file, folder), "utf8")] as const)));
for (const body of Object.values(bodies)) for (const id of nodesNamed(body)) ids.add(id);

const nodes = new Map<string, Json>();
async function read(id: string): Promise<void> {
  const res = await fetch(`${API}/claims/${id}`);
  if (!res.ok) throw new Error(`${id}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  const d = (await res.json()) as any;
  nodes.set(id, {
    id: d.claim.id,
    resolved_from: d.resolved_from ? { id: d.resolved_from.id, stance_relation: d.resolved_from.stance_relation ?? null } : null,
    kind: d.claim.kind,
    text: d.claim.text,
    state: d.claim.state,
    url: d.claim.page_url ?? `${SITE}/claims/${d.claim.id}`,
    status: d.assessment?.status ?? null,
    credence: d.assessment?.claim_credence ?? null,
    estimate: d.quantity?.assessed?.estimate ?? null,
    unit: d.quantity?.definition?.unit ?? null,
    standing: d.question?.assessment?.standing ?? null,
    fidelity: null,
  });
}
const waiting = [...ids];
await Promise.all(Array.from({ length: 6 }, async () => { for (let id; (id = waiting.pop()); ) await read(id); }));

const taken_at = new Date().toISOString();
const views = Object.fromEntries(
  Object.entries(SAMPLES).map(([key, content]) => [
    key,
    {
      id: `sample:${key}`, title: key, page_url: SITE, schema_version: 1, superseded: null, revision: 1,
      written_at: taken_at, fidelity: null, assessed_at: null, stale: false,
      data: each(content, (o) => {
        if (typeof o.$node === "string") return nodes.get(o.$node);
        const to = o.$view ?? o.$report;
        if (typeof to !== "string") return undefined;
        if (!(to in (o.$view ? SAMPLES : bodies))) throw new Error(`${key} links to ${to}, which is not a sample.`);
        return { id: o.$view ? `sample:${to}` : to, resolved_from: null, kind: "artifact", text: to, state: "active", url: SITE, status: null, credence: null, estimate: null, unit: null, standing: null, fidelity: null };
      }),
    },
  ])
);
const reports = Object.fromEntries(Object.entries(bodies).map(([slug, body]) => [
  slug,
  { body, written_at: taken_at, fidelity: null, nodes: Object.fromEntries(nodesNamed(body).map((id) => [id, nodes.get(id)!])) },
]));
await writeFile(new URL("../samples/filled.json", import.meta.url), JSON.stringify({ taken_at, views, reports }, null, 1) + "\n");
const gone = [...nodes.values()].filter((x: any) => x.state !== "active" || x.resolved_from);
console.log(`${nodes.size} nodes in ${Object.keys(views).length} views and ${Object.keys(reports).length} reports. Merged or retired: ${gone.length}.`);
for (const x of gone as any[]) console.log(" ", x.id, x.state, JSON.stringify(x.resolved_from));
