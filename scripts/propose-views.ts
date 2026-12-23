// Makes the site's views in Luthien's private graph, and pays for the first
// version of each. See README.md, "Setting it up".
//
//   npm run views                      say what it would do; needs no key
//   npm run views -- --go              do it
//   npm run views -- --go --most 20    commit at most 20 owls (default 20)
//
// Safe to run again: it goes on from minerval/view-ids.json and what the graph
// says of each view, and pays only for a view nobody has written.
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { PLAN, SCHEMAS, type PlannedView } from "../minerval/plan.ts";

const API = process.env.MINERVAL_API_URL ?? "https://api.claimgraph.io";
const KEY = process.env.MINERVAL_WORK_KEY;
const POLL_MS = Number(process.env.POLL_MS ?? 20_000);
const LIMIT_MS = Number(process.env.LIMIT_MS ?? 10 * 60_000);
const IDS = process.env.VIEW_IDS_FILE ?? new URL("../minerval/view-ids.json", import.meta.url);
/** What each first version may cost. Whatever it does not use comes back. */
const OWLS_EACH = 2;

const args = process.argv.slice(2);
const go = args.includes("--go");
const most = args.includes("--most") ? Number(args[args.indexOf("--most") + 1]) : 20;
if (!Number.isFinite(most) || most < 0) throw new Error("--most takes a number of owls.");

// Each wave reads the slugs and definitions the one before it wrote.
const WAVES: PlannedView["kind"][][] = [["labs", "questions", "incidents"], ["lab", "incident-list"]];

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(API + path, {
    method,
    headers: { "x-api-key": KEY!, ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let parsed: any = text;
  try { parsed = JSON.parse(text); } catch { /* an error page */ }
  return { status: res.status, body: parsed };
}
const must = (what: string, r: { status: number; body: any }) => {
  if (r.status >= 300) throw new Error(`${what}: ${r.status} ${JSON.stringify(r.body).slice(0, 500)}`);
  return r.body;
};

if (!go) {
  for (const p of PLAN) console.log(`${p.key}\n  ${p.specification}\n`);
  console.log(`${PLAN.length} views. Proposing them is free. Their first versions would hold up to ${Math.min(most, PLAN.length * OWLS_EACH)} owls.`);
  process.exit(0);
}
if (!KEY) throw new Error("Set MINERVAL_WORK_KEY: a key that acts for Luthien at its private graph's label.");

const ids: Record<string, string> = JSON.parse(await readFile(IDS, "utf8"));
const save = () => writeFile(IDS, JSON.stringify(ids, null, 2) + "\n");

// The views, unassessed, so that each can link to the others from the start.
for (const p of PLAN) {
  if (ids[p.key]) continue;
  const propose = () => call("POST", "/claims/propose-artifact", {
    specification: p.specification, subtype: "view", parts: { json_schema: SCHEMAS[p.kind] }, assess: false,
  });
  // Minerval takes a few proposals an hour from a new account. Wait for the next.
  let proposed = await propose();
  while (proposed.status === 429) {
    console.log(`${p.key}: waiting for room under Minerval's hourly limit on proposals`);
    await sleep(LIMIT_MS);
    proposed = await propose();
  }
  const { contribution } = must(`Proposing ${p.key}`, proposed);
  process.stdout.write(`${p.key}: proposed, waiting for review`);
  for (;;) {
    const { contribution: now } = must(`Reading contribution ${contribution.id}`, await call("GET", `/contributions/${contribution.id}`));
    if (now.became_claim_id) { ids[p.key] = now.became_claim_id; await save(); console.log(`. It is ${now.became_claim_id}`); break; }
    if (now.review_status === "rejected") throw new Error(`${p.key} was rejected: see contribution ${contribution.id}.`);
    process.stdout.write(".");
    await sleep(POLL_MS);
  }
  // A view proposed by a key at the public label is public, and the rest would follow it there.
  const { claim } = must(`Reading ${p.key}`, await call("GET", `/claims/${ids[p.key]}`));
  if (!claim?.label || claim.label === "public") {
    throw new Error(`${p.key} is on the public graph (${ids[p.key]}): this key is not at the private graph's label. Remove it from the ids file and use one that is.`);
  }
}

let held = 0;
for (const kinds of WAVES) {
  const wave = PLAN.filter((p) => kinds.includes(p.kind));
  const waiting = new Set<PlannedView>();
  for (const p of wave) {
    const view = must(`Reading ${p.key}`, await call("GET", `/claims/${ids[p.key]}/view`));
    if (view.revision > 0) continue;
    waiting.add(p);
    if (must(`Reading ${p.key}`, await call("GET", `/claims/${ids[p.key]}`)).assessment_under_way) continue;
    if (held + OWLS_EACH > most) throw new Error(`Stopped at ${held} owls held: the next would pass ${most}. Raise --most to go on.`);
    must(`Paying for ${p.key}`, await call("POST", `/claims/${ids[p.key]}/contribute`, { owls: OWLS_EACH }));
    held += OWLS_EACH;
    console.log(`${p.key}: being written`);
  }
  const giveUp = Date.now() + 60 * 60_000;
  while (waiting.size > 0) {
    await sleep(POLL_MS);
    for (const p of [...waiting]) {
      const view = must(`Reading ${p.key}`, await call("GET", `/claims/${ids[p.key]}/view`));
      if (view.revision > 0) { waiting.delete(p); console.log(`${p.key}: written`); }
    }
    if (Date.now() > giveUp) throw new Error(`Still unwritten after an hour: ${[...waiting].map((p) => p.key).join(", ")}. Run this again later.`);
  }
}
console.log(`Done. At most ${held} owls held in this run. Commit minerval/view-ids.json.`);
console.log("The site needs a key for each view, made on these pages as Luthien at the private graph's label:");
for (const p of PLAN) console.log(`  ${p.key.padEnd(20)} https://minerval.ai/account?key_for=${ids[p.key]}#keys`);
