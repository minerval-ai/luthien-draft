import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { PLAN } from "../minerval/plan.ts";

/** Enough of Minerval's API to make views against. */
async function graph({ isPublic = false } = {}) {
  const state = { proposed: [] as string[], paid: [] as string[], written: new Set<string>() };
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const send = (status: number, value: unknown) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(value)); };
    const [, area, id, act] = req.url!.split("/");
    if (!req.headers["x-api-key"] && !isPublic) return send(404, {});
    if (id === "propose-artifact") { assert.equal(body.assess, false); state.proposed.push(body.specification); return send(202, { contribution: { id: `n${state.proposed.length}` } }); }
    if (area === "contributions") return send(200, { contribution: { review_status: "accepted", became_claim_id: id } });
    if (act === "contribute") { assert.equal(body.owls, 2); state.paid.push(id!); state.written.add(id!); return send(201, {}); }
    if (act === "view") return send(200, { revision: state.written.has(id!) ? 1 : 0 });
    return send(200, { claim: {}, assessment_under_way: null });
  });
  await new Promise<void>((r) => server.listen(0, r));
  const file = join(await mkdtemp(join(tmpdir(), "views-")), "ids.json");
  await writeFile(file, "{}");
  const run = (...args: string[]) =>
    new Promise<{ code: number; out: string }>((resolve) =>
      execFile(process.execPath, ["scripts/propose-views.ts", ...args], {
        env: { ...process.env, MINERVAL_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, MINERVAL_WORK_KEY: "k", VIEW_IDS_FILE: file, POLL_MS: "5" },
      }, (error, stdout, stderr) => resolve({ code: error ? 1 : 0, out: stdout + stderr })));
  return { state, run, ids: async () => JSON.parse(await readFile(file, "utf8")), close: () => server.close() };
}

test("without --go nothing is proposed or paid for", async () => {
  const g = await graph();
  assert.equal((await g.run()).code, 0);
  assert.deepEqual([g.state.proposed, g.state.paid], [[], []]);
  g.close();
});

test("each view is proposed and paid for once, however often it is run", async () => {
  const g = await graph();
  const first = await g.run("--go");
  assert.equal(first.code, 0, first.out);
  assert.equal((await g.run("--go")).code, 0);
  assert.equal(g.state.proposed.length, PLAN.length);
  assert.equal(new Set(g.state.paid).size, PLAN.length);
  assert.equal(g.state.paid.length, PLAN.length);
  assert.deepEqual(Object.keys(await g.ids()), PLAN.map((p) => p.key));
  g.close();
});

test("it stops before it would hold more owls than allowed", async () => {
  const g = await graph();
  const r = await g.run("--go", "--most", "5");
  assert.equal(r.code, 1);
  assert.equal(g.state.paid.length, 2);
  g.close();
});

test("a key at the public label is caught at the first view, before anything is paid", async () => {
  const g = await graph({ isPublic: true });
  assert.equal((await g.run("--go")).code, 1);
  assert.equal(g.state.proposed.length, 1);
  assert.equal(g.state.paid.length, 0);
  g.close();
});
