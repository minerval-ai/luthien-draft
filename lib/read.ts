import "server-only";
import { cache } from "react";
import type { ViewKind } from "../minerval/plan.ts";
import ids from "../minerval/view-ids.json";
import samples from "../samples/filled.json";
import { nodesNamed } from "./document.ts";
import { viewKeys } from "./keys.ts";
import { asPublic, fromCard, nodesOf, type Card } from "./nodes.ts";
import type { GraphNode, Report, ViewRead } from "./types.ts";
import { problems } from "./validate.ts";

/** How long a page may go on showing what it read, in seconds. */
const FRESH_FOR = 300;
/** The version of each view's schema this site was built for. */
const SCHEMA_VERSION = 1;
/** The most nodes Minerval gives in one answer. */
const CARDS_AT_ONCE = 100;

const API = process.env.MINERVAL_API_URL ?? "https://api.claimgraph.io";
const keys = viewKeys(process.env.MINERVAL_VIEW_KEYS);
/** Each view's id, by name. */
export const viewIds = ids as Record<string, string | undefined>;

/** The name here of a lab's view. Moonshot's was named before the view of labs gave the lab its slug. */
export const labViewName = (slug: string): string => `lab/${slug === "moonshot-ai" ? "moonshot" : slug}`;
const sample = samples as unknown as { taken_at: string; views: Record<string, ViewRead>; reports: Record<string, Omit<Report, "nodes"> & { nodes: Record<string, GraphNode> }> };

/** Whether pages show the samples: until there are keys to the three views the site starts from. */
export const showingSamples = !["labs", "questions", "incidents"].every((name) => keys.has(name) && viewIds[name]);
export const samplesTakenAt = sample.taken_at;

/** unwritten: it exists and its Steward has not written it. */
type Missing = { ok: false; why: "absent" | "unwritten" | "unreadable" };
export type Result<T> = { ok: true; view: ViewRead<T> & { data: T } } | Missing;
export type ReportResult = { ok: true; report: Report } | Missing;

const RETRY_AFTER_MS = [1_000, 3_000, 8_000];

/** Null where there is nothing at that address. Any other failure is thrown, so that Next goes on serving the page it last built. */
async function get<T>(path: string, key?: string): Promise<T | null> {
  const ask = () => fetch(API + path, { ...(key ? { headers: { "x-api-key": key } } : {}), next: { revalidate: FRESH_FOR } });
  let res = await ask();
  // One read that fails would fail a whole build, and the API has moments when it is busy.
  for (const wait of RETRY_AFTER_MS) {
    if (res.status < 500 && res.status !== 429) break;
    await new Promise((done) => setTimeout(done, wait));
    res = await ask();
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Reading ${path.slice(0, 120)}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

/** The nodes anyone can read among these, by the id asked for. Asked with no key, so a private node is not among them. */
async function publicNodes(wanted: string[]): Promise<Map<string, GraphNode>> {
  const batches: string[][] = [];
  const sorted = [...new Set(wanted)].sort();
  for (let i = 0; i < sorted.length; i += CARDS_AT_ONCE) batches.push(sorted.slice(i, i + CARDS_AT_ONCE));
  const answers = await Promise.all(batches.map((batch) => get<{ cards: Card[] }>(`/claims/cards?ids=${batch.join(",")}`)));
  return new Map(answers.flatMap((a) => a?.cards ?? []).map((card) => [card.resolved_from?.id ?? card.id, fromCard(card)]));
}

/**
 * A view by name. One that is missing, unwritten or malformed leaves its part
 * of the page empty, and this says why.
 */
export const readView = cache(async <T>(kind: ViewKind, name: string): Promise<Result<T>> => {
  let view: ViewRead<T> | null;
  if (showingSamples) view = (sample.views[name] as ViewRead<T> | undefined) ?? null;
  else {
    const id = viewIds[name], key = keys.get(name);
    view = id && key ? await get<ViewRead<T>>(`/claims/${id}/view?version=${SCHEMA_VERSION}`, key) : null;
  }
  if (!view) return { ok: false, why: "absent" };
  if (view.data === null || view.revision === 0) return { ok: false, why: "unwritten" };
  const wrong = problems(kind, view.data);
  if (wrong.length > 0) {
    console.error(`The view ${name} does not match its schema:`, wrong);
    return { ok: false, why: "unreadable" };
  }
  if (showingSamples) return { ok: true, view: view as ViewRead<T> & { data: T } };
  const open = await publicNodes(nodesOf(view.data).map((node) => node.id));
  return { ok: true, view: { ...view, data: asPublic(view.data, open) as T } };
});

interface ArtifactRead {
  claim: { id: string; text: string; page_url?: string };
  artifact?: { document: { body: string; updated_at: string } | null; fidelity: string | null };
}

/** A report on the public graph: a document its Steward writes. Read with no key, as anyone may. */
export const readReport = cache(async (id: string): Promise<ReportResult> => {
  if (showingSamples) {
    const found = sample.reports[id];
    return found ? { ok: true, report: { ...found, nodes: new Map(Object.entries(found.nodes)) } } : { ok: false, why: "absent" };
  }
  const read = await get<ArtifactRead>(`/claims/${id}`);
  if (!read) return { ok: false, why: "absent" };
  const document = read.artifact?.document;
  if (!document) return { ok: false, why: "unwritten" };
  return {
    ok: true,
    report: { body: document.body, written_at: document.updated_at, fidelity: read.artifact!.fidelity, nodes: await publicNodes(nodesNamed(document.body)) },
  };
});
