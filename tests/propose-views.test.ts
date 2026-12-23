import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { PLAN } from "../minerval/plan.ts";

/** Enough of Minerval's API to make views against. */
async function graph(t: TestContext, { isPublic = false, limited = 0 } = {}) {
  const state = { proposed: [] as string[], paid: [] as string[], written: new Set<string>() };
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const send = (status: number, value: unknown) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(value)); };
    const [, area, id, act] = req.url!.split("/");
    if (id === "propose-artifact" && limited-- > 0) return send(429, { error: { code: "CONTRIBUTION_RATE_LIMITED" } });
    if (id === "propose-artifact") { assert.equal(body.assess, false); state.proposed.push(body.specification); return send(202, { contribution: { id: `n${state.proposed.length}` } }); }
    if (area === "contributions") return send(200, { contribution: { review_status: "accepted", became_claim_id: id } });
    if (act === "contribute") { assert.equal(body.owls, 2); state.paid.push(id!); state.written.add(id!); return send(201, {}); }
    if (act === "view") return send(200, { revision: state.written.has(id!) ? 1 : 0 });
    return send(200, { claim: { label: isPublic ? "public" : "private-0" }, assessment_under_way: null });
  });
  await new Promise<void>((r) => server.listen(0, r));
  t.after(() => server.close());
  const file = join(await mkdtemp(join(tmpdir(), "views-")), "ids.json");
  await writeFile(file, "{}");
  const run = (...args: string[]) =>
    new Promise<{ code: number; out: string }>((resolve) =>
      execFile(process.execPath, ["scripts/propose-views.ts", ...args], {
        env: { ...process.env, MINERVAL_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, MINERVAL_WORK_KEY: "k", VIEW_IDS_FILE: file, POLL_MS: "5", LIMIT_MS: "5" },
      }, (error, stdout, stderr) => resolve({ code: error ? 1 : 0, out: stdout + stderr })));
  return { state, run, ids: async () => JSON.parse(await readFile(file, "utf8")) };
}

test("without --go nothing is proposed or paid for", async (t) => {
  const g = await graph(t);
  assert.equal((await g.run()).code, 0);
  assert.deepEqual([g.state.proposed, g.state.paid], [[], []]);
});

test("each view is proposed and paid for once, however often it is run", async (t) => {
  const g = await graph(t);
  const first = await g.run("--go");
  assert.equal(first.code, 0, first.out);
  assert.equal((await g.run("--go")).code, 0);
  assert.equal(g.state.proposed.length, PLAN.length);
  assert.equal(new Set(g.state.paid).size, PLAN.length);
  assert.equal(g.state.paid.length, PLAN.length);
  assert.deepEqual(Object.keys(await g.ids()), PLAN.map((p) => p.key));
});

test("a proposal over the hourly limit is made again later, once", async (t) => {
  const g = await graph(t, { limited: 2 });
  const r = await g.run("--go");
  assert.equal(r.code, 0, r.out);
  assert.equal(g.state.proposed.length, PLAN.length);
});

test("it stops before it would hold more owls than allowed", async (t) => {
  const g = await graph(t);
  const r = await g.run("--go", "--most", "5");
  assert.equal(r.code, 1);
  assert.equal(g.state.paid.length, 2);
});

test("a key at the public label is caught at the first view, before anything is paid", async (t) => {
  const g = await graph(t, { isPublic: true });
  assert.equal((await g.run("--go")).code, 1);
  assert.equal(g.state.proposed.length, 1);
  assert.equal(g.state.paid.length, 0);
});
