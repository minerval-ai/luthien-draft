import type { Coverage, GraphNode, Model, Occurred } from "./types.ts";
import type { Lean } from "./evidence.ts";

const format = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" });
const DAY = format({ day: "numeric", month: "long", year: "numeric" });
const MONTH = format({ month: "long", year: "numeric" });
const at = (d: string) => new Date(d);

export const day = (d: string): string => DAY.format(at(d));

export function when({ from, to, precision }: Occurred): string {
  if (precision === "year") return to && to.slice(0, 4) !== from.slice(0, 4) ? `${from.slice(0, 4)} to ${to.slice(0, 4)}` : from.slice(0, 4);
  const f = precision === "month" ? MONTH : DAY;
  return to ? f.formatRange(at(from), at(to)) : f.format(at(from));
}

export const percent = (p: number): string => (p < 0.01 ? "under 1%" : p > 0.99 ? "over 99%" : `${Math.round(p * 100)}%`);

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

/** The graph's judgment of a node, in the graph's own words. */
export function judgment(node: GraphNode): string {
  if (node.state !== "active") return "No longer in the graph";
  if (node.kind === "claim" && node.status) return node.credence === null ? capital(node.status) : `${capital(node.status)}, ${percent(node.credence)}`;
  if (node.kind === "question" && node.standing) return capital(node.standing);
  if (node.kind === "quantity" && node.estimate) return "Estimated";
  return "Not assessed yet";
}

export const COVERAGE: Record<Coverage, string> = { answered: "Answered", partly: "Partly answered", open: "Open" };
export const LEAN: Record<Lean, string> = { problem: "Points to a problem", unsettled: "Unsettled", safety: "Points to safety" };

export function stage(m: Model): string {
  const weights = m.open_weights ? ", open weights" : "";
  switch (m.stage) {
    case "released": return (m.released ? `Released ${day(m.released)}` : "Released") + weights;
    case "preview": return "In preview" + weights;
    case "internal": return "Internal use only";
    case "withdrawn": return "Withdrawn" + weights;
  }
}

