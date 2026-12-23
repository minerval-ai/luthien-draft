import "server-only";
import { cache } from "react";
import type { ViewKind } from "../minerval/plan.ts";
import ids from "../minerval/view-ids.json";
import samples from "../samples/filled.json";
import type { ViewRead } from "./types.ts";
import { problems } from "./validate.ts";

/** How long a page may go on showing what it read, in seconds. */
const FRESH_FOR = 300;
/** The version of each view's schema this site was built for. */
const SCHEMA_VERSION = 1;

const API = process.env.MINERVAL_API_URL ?? "https://api.claimgraph.io";
const KEY = process.env.MINERVAL_READ_KEY;
const rootIds = ids as Record<string, string | undefined>;
const sampleViews = (samples as unknown as { views: Record<string, ViewRead> }).views;

/** Whether pages show the samples: until there is a key and the three views the site starts from. */
export const showingSamples = !(KEY && rootIds.labs && rootIds.questions && rootIds.incidents);
export const samplesTakenAt = (samples as { taken_at: string }).taken_at;

export type Result<T> =
  | { ok: true; view: ViewRead<T> & { data: T } }
  /** unwritten: the view exists and its Steward has not written it. */
  | { ok: false; why: "absent" | "unwritten" | "unreadable" };

/** One of the three views the site starts from. */
export const readRoot = <T>(key: "labs" | "questions" | "incidents"): Promise<Result<T>> =>
  readView<T>(key, showingSamples ? `sample:${key}` : rootIds[key]);

/**
 * A view by id. One that is missing, unwritten or malformed leaves its part of
 * the page empty, and this says why. One that could not be fetched throws.
 */
export const readView = cache(async <T>(kind: ViewKind, id: string | undefined | null): Promise<Result<T>> => {
  if (!id) return { ok: false, why: "absent" };
  let view: ViewRead<T>;
  if (showingSamples) {
    const sample = sampleViews[id.replace(/^sample:/, "")];
    if (!sample) return { ok: false, why: "absent" };
    view = sample as ViewRead<T>;
  } else {
    const res = await fetch(`${API}/claims/${encodeURIComponent(id)}/view?version=${SCHEMA_VERSION}`, {
      headers: { "x-api-key": KEY! },
      next: { revalidate: FRESH_FOR },
    });
    if (res.status === 404) return { ok: false, why: "absent" };
    // Thrown, so that Next goes on serving the page it last built.
    if (!res.ok) throw new Error(`Reading the ${kind} view ${id}: ${res.status} ${(await res.text()).slice(0, 300)}`);
    view = (await res.json()) as ViewRead<T>;
  }
  if (view.data === null || view.revision === 0) return { ok: false, why: "unwritten" };
  const wrong = problems(kind, view.data);
  if (wrong.length > 0) {
    console.error(`The ${kind} view ${id} does not match its schema:`, wrong);
    return { ok: false, why: "unreadable" };
  }
  return { ok: true, view: view as ViewRead<T> & { data: T } };
});
