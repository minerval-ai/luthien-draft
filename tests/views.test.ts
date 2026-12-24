import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { clearest, lanes, lean, names, place, shown, withEvidence } from "../lib/evidence.ts";
import type { Bearing, GraphNode } from "../lib/types.ts";
import { problems } from "../lib/validate.ts";
import { PLAN } from "../minerval/plan.ts";

const { views, reports } = JSON.parse(await readFile(new URL("../samples/filled.json", import.meta.url), "utf8"));
const at = (key: string) => views[key].data;

test("every planned view has a sample that matches its schema", () => {
  assert.deepEqual(Object.keys(views).sort(), PLAN.map((p) => p.key).sort());
  for (const { key, kind } of PLAN) assert.deepEqual(problems(kind, at(key)), [], key);
});

test("content that does not match is caught, down to the kind of node", () => {
  const bad = structuredClone(at("lab/openai"));
  bad.answers[0].evidence[0].node.kind = "artifact";
  bad.answers[1].coverage = "maybe";
  assert.equal(problems("lab", bad).length, 2);
});

test("the samples agree on their slugs", () => {
  const asked = at("questions").questions as { slug: string; about: string }[];
  const labs = at("labs").labs as { slug: string; models: { slug: string }[] }[];
  for (const lab of labs) {
    const view = at(`lab/${lab.slug}`);
    assert.deepEqual(view.models.map((m: any) => m.model), lab.models.map((m) => m.slug));
    const has = (about: string, answers: any[]) =>
      assert.deepEqual(answers.map((x) => x.question).sort(), asked.filter((q) => q.about === about).map((q) => q.slug).sort(), lab.slug);
    has("lab", view.answers);
    for (const m of view.models) has("model", m.answers);
  }
  const known = new Set(labs.flatMap((l) => l.models.map((m) => m.slug)));
  for (const s of at("incidents").severities) {
    for (const i of at(`incidents/${s.slug}`).incidents) {
      for (const m of i.models) assert.ok(known.has(m), m);
      if (i.report) assert.ok(reports[i.report.id], i.report.id);
    }
  }
});

test("an answer is given only where a claim it shows has been judged", () => {
  for (const lab of at("labs").labs) {
    const v = at(`lab/${lab.slug}`);
    for (const x of [...v.answers, ...v.models.flatMap((m: any) => m.answers)]) {
      const judged = x.evidence.some((e: any) => e.node.status);
      assert.equal(x.answer !== null, x.coverage !== "open", `${lab.slug} ${x.question}`);
      if (x.coverage !== "open") assert.ok(judged, `${lab.slug} ${x.question}`);
    }
  }
});

const claim = (status: string, credence: number | null, over: Partial<GraphNode> = {}): GraphNode => ({
  id: "a", resolved_from: null, kind: "claim", text: "t", state: "active", url: "u", status, credence, estimate: null, unit: null, standing: null, fidelity: null, ...over,
});
const see = (node: GraphNode, bearing: Bearing) => { const s = shown({ node, bearing }); return [lean(s), place(s)]; };

test("a claim is placed by its judgment and by what it would mean", () => {
  assert.deepEqual(see(claim("contradicted", 0), "reassuring"), ["problem", 0]);
  assert.deepEqual(see(claim("verified", 1), "concerning"), ["problem", 0]);
  assert.deepEqual(see(claim("doubtful", 0.25), "concerning"), ["safety", 0.75]);
  assert.deepEqual(see(claim("inconclusive", 0.5), "concerning"), ["unsettled", 0.5]);
  assert.deepEqual(see(claim("supported", null), "concerning"), ["problem", null]);
  assert.deepEqual(see(claim("supported", 0.9), "context"), [null, null]);
});

test("a claim merged into its negation has its meaning turned round", () => {
  const merged = claim("verified", 1, { resolved_from: { id: "b", stance_relation: "opposed" } });
  assert.deepEqual(see(merged, "concerning"), ["safety", 1]);
});

test("marks that would touch go on different rows", () => {
  assert.deepEqual(lanes([0.5, 0.51, 0.9, 0.52], 0.1), [0, 1, 0, 2]);
});

test("a claim counts as a model's own only where it names it, and the firmest findings come first", () => {
  const claim = (text: string, credence: number | null) => ({
    node: { id: text, resolved_from: null, kind: "claim", text, state: "active", url: null, status: credence === null ? null : "supported", credence, estimate: null, unit: null, standing: null, fidelity: null },
    bearing: "concerning" as Bearing,
  });
  const evidence = [claim("AI models cheat.", 0.99), claim("GPT-6.3 Astra cheats.", 0.99), claim("GPT-6 Astra may cheat.", 0.55), claim("GPT-6 Astra cheats.", 0.9), claim("GPT-6 Astra lies.", null)];
  const own = withEvidence([{ question: "q", coverage: "partly", answer: null, evidence, missing: null }, { question: "r", coverage: "partly", answer: null, evidence, missing: null }], (node) => names(node, { name: "GPT-6 Astra" }));
  assert.deepEqual(clearest(own, 3).map((e) => e.node.id), ["GPT-6 Astra cheats.", "GPT-6 Astra may cheat."]);
});
