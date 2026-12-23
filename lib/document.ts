import { MINERVAL, nodeIn } from "./links.ts";
import type { GraphNode } from "./types.ts";

// The documents Minerval's Stewards write: markdown that names nodes and
// sources in forms of its own (docs/artifacts.md in Minerval). A node on a
// line by itself, {{node <id>}}, is shown with its judgment. In a sentence,
// [[claim:<id>|words]] links the words, [[claim:<id>]] the node's own words,
// and [claim:<id>] is a mark after the words it supports. [[source:<id>|words]]
// links a source's page.

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const FENCE = /^(```+|~~~+)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const BLOCK = new RegExp(`^[ \\t]*\\{\\{\\s*(?:node|nodes|decomposition)\\s+((?:${UUID}[\\s,]*)+)\\}\\}[ \\t]*$`, "gim");
const NAMED = new RegExp(`\\[\\[claim:(${UUID})(?:\\|([^\\]]*))?\\]\\]|\\[claim:(${UUID})\\]`, "gi");
const SOURCE = new RegExp(`\\[\\[source:(${UUID})(?:\\|([^\\]]*))?\\]\\]`, "gi");
const LINK = /\]\((\S+?)(?:\s+"[^"]*")?\)/g;

export type Part = { markdown: string } | { nodes: string[] };

const words = (s: string) => s.replace(/[\\[\]*_`<>]/g, "\\$&");
const ids = (s: string) => (s.match(new RegExp(UUID, "gi")) ?? []).map((id) => id.toLowerCase());

/** Runs `change` on everything outside the fenced blocks. */
function outsideFences<T>(body: string, change: (text: string) => T, fence: (text: string) => T): T[] {
  const out: T[] = [];
  let from = 0;
  for (const m of body.matchAll(FENCE)) {
    out.push(change(body.slice(from, m.index)), fence(m[0]));
    from = m.index + m[0].length;
  }
  return [...out, change(body.slice(from))];
}

/** Every node the document names or links to, once. */
export function nodesNamed(body: string): string[] {
  const found = outsideFences(body, (text) => [
    ...[...text.matchAll(BLOCK)].flatMap((m) => ids(m[1]!)),
    ...[...text.matchAll(NAMED)].map((m) => (m[1] ?? m[3])!.toLowerCase()),
    ...[...text.matchAll(LINK)].flatMap((m) => nodeIn(m[1]!) ?? []),
  ], () => []);
  return [...new Set(found.flat())];
}

function plain(text: string, nodes: ReadonlyMap<string, GraphNode>): string {
  return text
    .replace(NAMED, (_, named: string | undefined, phrase: string | undefined, mark: string | undefined) => {
      const id = (named ?? mark)!.toLowerCase();
      if (mark) return nodes.has(id) ? `[↗](${MINERVAL}/claims/${id})` : "";
      const say = phrase?.trim() || nodes.get(id)?.text;
      return say ? `[${words(say)}](${MINERVAL}/claims/${id})` : "";
    })
    .replace(SOURCE, (_, id: string, phrase: string | undefined) =>
      `[${phrase?.trim() ? words(phrase.trim()) : "↗"}](${MINERVAL}/sources/${id.toLowerCase()})`);
}

/** The document as ordinary markdown, with the nodes to show between its parts. */
export function parts(body: string, nodes: ReadonlyMap<string, GraphNode>): Part[] {
  const out: Part[] = [];
  const say = (markdown: string) => {
    const last = out.at(-1);
    if (last && "markdown" in last) last.markdown += markdown;
    else if (markdown.trim()) out.push({ markdown });
  };
  outsideFences(body, (text) => {
    let from = 0;
    for (const m of text.matchAll(BLOCK)) {
      say(plain(text.slice(from, m.index), nodes));
      out.push({ nodes: ids(m[1]!) });
      from = m.index + m[0].length;
    }
    say(plain(text.slice(from), nodes));
  }, say);
  return out;
}
