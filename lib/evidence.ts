import type { Bearing, Evidence, GraphNode } from "./types.ts";

/** A node shown as evidence, with its bearing as the node is worded now. */
export interface Shown { node: GraphNode; bearing: Bearing; /** 0 to 1, where the graph gives one number. */ credence: number | null; assessed: boolean; gone: boolean }

const OPPOSITE: Record<Bearing, Bearing> = { reassuring: "concerning", concerning: "reassuring", mixed: "mixed", context: "context" };

export function shown({ node, bearing }: Evidence): Shown {
  // Merged into its own negation, the node now says the opposite of what the
  // view named, so what it would mean if true is turned round as well.
  const turned = node.resolved_from?.stance_relation === "opposed";
  return {
    node,
    bearing: turned ? OPPOSITE[bearing] : bearing,
    credence: node.kind === "claim" ? node.credence : null,
    assessed: Boolean(node.status ?? node.standing ?? node.estimate),
    gone: node.state !== "active",
  };
}

/** Rows for marks on one scale, so that marks closer than `gap` do not cover each other. */
export function lanes(at: number[], gap: number): number[] {
  const lastIn: number[] = [];
  const order = at.map((x, i) => [x, i] as const).sort((p, q) => p[0] - q[0]);
  const out: number[] = new Array(at.length);
  for (const [x, i] of order) {
    let lane = lastIn.findIndex((last) => x - last >= gap);
    if (lane === -1) lane = lastIn.length;
    lastIn[lane] = x;
    out[i] = lane;
  }
  return out;
}

/** Which way the graph's judgment of a claim, with what the claim would mean, points on the question. */
export type Lean = "problem" | "unsettled" | "safety";

const JUDGED_TRUE: Record<string, boolean | undefined> = { verified: true, supported: true, doubtful: false, contradicted: false };

export function lean({ node, bearing }: Shown): Lean | null {
  if (node.kind !== "claim" || !node.status || (bearing !== "reassuring" && bearing !== "concerning")) return null;
  const held = JUDGED_TRUE[node.status];
  if (held === undefined) return "unsettled";
  return held === (bearing === "reassuring") ? "safety" : "problem";
}

/** Where a claim goes on the line from a problem (0) to safety (1): its credence, turned round where its being true would be bad news. */
export function place(item: Shown): number | null {
  if (item.credence === null || lean(item) === null) return null;
  return item.bearing === "reassuring" ? item.credence : 1 - item.credence;
}
