import assert from "node:assert/strict";
import { test } from "node:test";
import { nodesNamed, parts } from "../lib/document.ts";
import { viewKeys } from "../lib/keys.ts";
import { addPage, hrefIn, hrefOf } from "../lib/links.ts";
import { asPublic, nodesOf } from "../lib/nodes.ts";
import type { GraphNode } from "../lib/types.ts";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const address = (n: number) => `https://minerval.ai/claims/${id(n)}`;
const node = (n: number, over: Partial<GraphNode> = {}): GraphNode => ({
  id: id(n), resolved_from: null, kind: "claim", text: `Claim ${n}`, state: "active", url: address(n), status: null, credence: null, estimate: null, unit: null, standing: null, fidelity: null, ...over,
});
const from = (n: number) => ({ id: id(n), stance_relation: null });

test("a node with a page here is linked to it, and any other to Minerval", () => {
  const pages = new Map<string, string>();
  addPage(pages, node(1), "/labs/openai");
  assert.equal(hrefOf(pages, node(1)), "/labs/openai");
  assert.equal(hrefOf(pages, node(2)), address(2));
});

test("a merged node is found by the id it has now and by the one it had", () => {
  const pages = new Map<string, string>();
  // The severity list still names 1, since merged into 2.
  addPage(pages, node(2, { resolved_from: from(1) }), "/incidents/x");
  assert.equal(hrefOf(pages, node(2)), "/incidents/x");
  assert.equal(hrefOf(pages, node(1)), "/incidents/x");
  // The list names 3, and a claim still names 4, since merged into it.
  addPage(pages, node(3), "/incidents/y");
  assert.equal(hrefOf(pages, node(3, { resolved_from: from(4) })), "/incidents/y");
  // The list names 6, and a document's old id 5 leads to 7, which 6 was merged into as well.
  addPage(pages, node(7, { resolved_from: from(6) }), "/incidents/z");
  assert.equal(hrefIn(address(5), pages, new Map([[id(5), node(7, { resolved_from: from(5) })]])), "/incidents/z");
});

test("a private node with no page here gets no link", () => {
  const content = { answers: [{ evidence: [{ node: node(1) }, { node: node(2) }] }], view: null };
  assert.deepEqual(nodesOf(content).map((x) => x.id), [id(1), id(2)]);
  const [open, closed] = nodesOf(asPublic(content, new Map([[id(1), true]])));
  assert.equal(hrefOf(new Map(), open!), address(1));
  assert.equal(hrefOf(new Map(), closed!), null);
  assert.equal(hrefOf(new Map([[id(2), "/labs/openai"]]), closed!), "/labs/openai");
  assert.equal(closed!.text, "Claim 2");
});

test("links in a document go where the site's own go", () => {
  const pages = new Map([[id(1), "/incidents/x"]]);
  const nodes = new Map([[id(1), node(1)], [id(2), node(2)]]);
  assert.equal(hrefIn(address(1), pages, nodes), "/incidents/x");
  assert.equal(hrefIn(`/claims/${id(1)}#record`, pages, nodes), "/incidents/x");
  assert.equal(hrefIn(address(2), pages, nodes), address(2));
  assert.equal(hrefIn(address(3), pages, nodes), null);
  assert.equal(hrefIn("https://example.org/claims/1", pages, nodes), "https://example.org/claims/1");
});

const BODY = `Words with [[claim:${id(1)}|a phrase]], [[claim:${id(2)}]] and a mark. [claim:${id(3)}] See [[source:${id(9)}|the report]].

{{nodes ${id(4)} ${id(5)}}}

\`\`\`svg A figure
<text>[claim:${id(8)}]</text>
\`\`\`

[Elsewhere](${address(6)}) and [there](https://example.org).
`;

test("a document's nodes are found in every form but not inside a figure", () => {
  assert.deepEqual(nodesNamed(BODY).sort(), [1, 2, 3, 4, 5, 6].map(id));
});

test("a document becomes markdown with its nodes set out between", () => {
  const nodes = new Map([1, 2, 4, 5, 6].map((n) => [id(n), node(n, { text: `Claim [${n}]` })]));
  const [first, middle, last, ...rest] = parts(BODY, nodes) as any[];
  assert.deepEqual(rest, []);
  assert.equal(first.markdown.trim(), `Words with [a phrase](${address(1)}), [Claim \\[2\\]](${address(2)}) and a mark.  See [the report](https://minerval.ai/sources/${id(9)}).`);
  assert.deepEqual(middle.nodes, [id(4), id(5)]);
  assert.match(last.markdown, new RegExp(`<text>\\[claim:${id(8)}\\]</text>`));
});

test("each view's key is read by its name, and a mistake does not show the key", () => {
  assert.deepEqual([...viewKeys("labs=a_1\nlab/openai=b=2, incidents/critical=c")], [["labs", "a_1"], ["lab/openai", "b=2"], ["incidents/critical", "c"]]);
  assert.equal(viewKeys(undefined).size, 0);
  assert.throws(() => viewKeys("secret"), (e: Error) => !e.message.includes("secret"));
});
