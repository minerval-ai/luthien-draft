import type { GraphNode } from "./types.ts";

// Where a link to a Minerval node goes. A node that has a page on this site is
// linked to that page. Any other goes to its page on Minerval, if the public
// can open it there. One that is private and has no page here gets no link.

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const MINERVAL = "https://minerval.ai";
const NODE_ADDRESS = new RegExp(`^(?:https?://(?:www\\.)?minerval\\.ai)?/claims/(${UUID})(?:[/?#].*)?$`, "i");

/** The site's pages, by the id of the node each shows. */
export type SitePages = ReadonlyMap<string, string>;
type Linked = Pick<GraphNode, "id" | "resolved_from" | "url">;

/** Notes a node's page under its id now and the one it was merged from, whichever a link holds. */
export function addPage(pages: Map<string, string>, node: Linked | null | undefined, path: string): void {
  if (!node) return;
  pages.set(node.id, path);
  if (node.resolved_from) pages.set(node.resolved_from.id, path);
}

export const hrefOf = (pages: SitePages, node: Linked): string | null =>
  pages.get(node.id) ?? (node.resolved_from ? pages.get(node.resolved_from.id) : undefined) ?? node.url;

/** The node a Minerval address is the page of, if it is one. */
export const nodeIn = (address: string): string | null => NODE_ADDRESS.exec(address)?.[1]?.toLowerCase() ?? null;

/**
 * Where a link in a written document goes. `nodes` holds each node the
 * document names that the public can read, by the id the document uses.
 */
export function hrefIn(address: string, pages: SitePages, nodes: ReadonlyMap<string, GraphNode>): string | null {
  const id = nodeIn(address);
  if (!id) return address;
  const node = nodes.get(id);
  return node ? hrefOf(pages, node) : (pages.get(id) ?? null);
}
