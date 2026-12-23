import type { GraphNode } from "./types.ts";

/** What GET /claims/cards says of a node, as far as the site uses it. */
export interface Card {
  id: string; kind: string; text: string; state: string; page_url: string;
  resolved_from: { id: string; stance_relation?: string | null } | null;
  assessment_status: string | null; assessment_credence: number | null; standing: string | null; estimate: unknown; unit: unknown;
}

export const fromCard = (c: Card): GraphNode => ({
  id: c.id,
  resolved_from: c.resolved_from ? { id: c.resolved_from.id, stance_relation: c.resolved_from.stance_relation ?? null } : null,
  kind: c.kind, text: c.text, state: c.state, url: c.page_url, status: c.assessment_status, credence: c.assessment_credence,
  estimate: c.estimate, unit: c.unit, standing: c.standing, fidelity: null,
});

const isNode = (value: object): value is GraphNode => "id" in value && "state" in value && "url" in value;

/** Every node in a view's content. */
export function nodesOf(content: unknown): GraphNode[] {
  if (content === null || typeof content !== "object") return [];
  if (isNode(content)) return [content];
  return Object.values(content).flatMap(nodesOf);
}

/** The content with the address taken from each node that is not among the `open` ones, which only Luthien can read. */
export function asPublic(content: unknown, open: ReadonlyMap<string, unknown>): unknown {
  if (content === null || typeof content !== "object") return content;
  if (Array.isArray(content)) return content.map((x) => asPublic(x, open));
  if (isNode(content)) return open.has(content.id) ? content : { ...content, url: null };
  return Object.fromEntries(Object.entries(content).map(([k, v]) => [k, asPublic(v, open)]));
}
