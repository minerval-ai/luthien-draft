// What the site reads, as TypeScript. minerval/schemas.ts is the authority;
// lib/validate.ts checks each view against it before anything here is trusted.

export interface GraphNode {
  id: string;
  resolved_from: { id: string; stance_relation: string | null } | null;
  kind: string | null;
  text: string | null;
  state: string;
  url: string;
  status: string | null;
  credence: number | null;
  estimate: unknown;
  unit: unknown;
  standing: string | null;
  fidelity: string | null;
}

/** GET /claims/:id/view */
export interface ViewRead<T = unknown> {
  id: string;
  title: string;
  page_url: string;
  schema_version: number;
  superseded: { at: string; by_version: number; reason: string | null } | null;
  revision: number;
  written_at: string | null;
  fidelity: string | null;
  assessed_at: string | null;
  stale: boolean | null;
  data: T | null;
}

export type Bearing = "reassuring" | "concerning" | "mixed" | "context";
export interface Evidence { node: GraphNode; bearing: Bearing }
export type Coverage = "answered" | "partly" | "open";
export interface Answer { question: string; coverage: Coverage; answer: string | null; evidence: Evidence[]; missing: string | null }

export interface Model {
  slug: string; name: string; stage: "internal" | "preview" | "released" | "withdrawn";
  released: string | null; open_weights: boolean; why: string; system_card: string | null;
}
export interface Lab { slug: string; name: string; about: string; view: GraphNode | null; models: Model[] }
export interface LabsData { labs: Lab[]; left_out: { name: string; reason: string }[] }

export interface Question { slug: string; area: string; about: "lab" | "model"; label: string; question: string; why: string; good_evidence: string }
export interface QuestionsData { areas: { slug: string; name: string; about: string }[]; questions: Question[] }

export interface LabData { lab: string; summary: string; answers: Answer[]; models: { model: string; summary: string; answers: Answer[] }[] }

export interface Severity { slug: string; name: string; meaning: string; list: GraphNode | null }
export interface IncidentsData { counts: string; severities: Severity[]; left_out: { name: string; reason: string }[] }

export interface Occurred { from: string; to: string | null; precision: "day" | "month" | "year" }
export interface Incident { slug: string; title: string; occurred: Occurred; labs: string[]; models: string[]; line: string; report: GraphNode | null }
export interface IncidentListData { severity: string; incidents: Incident[] }
export interface ReportData {
  slug: string; title: string; occurred: Occurred; labs: string[]; models: string[]; disclosed: string | null;
  severity: string; severity_reason: string; summary: string;
  timeline: { date: string; event: string; node: GraphNode | null }[];
  findings: { heading: string; text: string; evidence: Evidence[] }[];
  response: { who: string; action: string }[];
  unknown: { text: string; node: GraphNode | null }[];
  sources: { title: string; publisher: string; url: string }[];
}
