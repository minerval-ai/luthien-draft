import "server-only";
import { cache } from "react";
import { labViewName, readReport, readView, type ReportResult, type Result } from "./read.ts";
import type { Answer, Incident, IncidentListData, IncidentsData, Lab, LabData, LabsData, Model, QuestionsData, Severity } from "./types.ts";

// The site's pages, from the views. The three below say which labs and which
// levels of severity there are; the view of each is read by its name, since
// each has a key of its own. The incident reports are on the public graph and
// are reached through the links the severity lists hold.

export const labsView = cache(() => readView<LabsData>("labs", "labs"));
export const questionsView = cache(() => readView<QuestionsData>("questions", "questions"));
export const incidentsView = cache(() => readView<IncidentsData>("incidents", "incidents"));

export interface LabEntry { lab: Lab; view: Result<LabData> }
export interface ModelEntry { lab: Lab; model: Model; summary: string | null; answers: Answer[]; view: Result<LabData> }
export interface IncidentEntry { incident: Incident; severity: Severity }

export const labs = cache(async (): Promise<LabEntry[]> => {
  const root = await labsView();
  if (!root.ok) return [];
  return Promise.all(root.view.data.labs.map(async (lab) => ({ lab, view: await readView<LabData>("lab", labViewName(lab.slug)) })));
});

export const models = cache(async (): Promise<ModelEntry[]> =>
  (await labs()).flatMap(({ lab, view }) =>
    lab.models.map((model) => {
      const found = view.ok ? view.view.data.models.find((m) => m.model === model.slug) : undefined;
      return { lab, model, summary: found?.summary ?? null, answers: found?.answers ?? [], view };
    })
  )
);

/** Whether anything at all is written for a model. */
export const hasAnswers = (answers: Answer[]): boolean => answers.some((a) => a.coverage !== "open");

export const questions = cache(async (): Promise<QuestionsData> => {
  const root = await questionsView();
  return root.ok ? root.view.data : { areas: [], questions: [] };
});

export const severityLists = cache(async () => {
  const root = await incidentsView();
  if (!root.ok) return [];
  return Promise.all(root.view.data.severities.map(async (severity) => ({ severity, list: await readView<IncidentListData>("incident-list", `incidents/${severity.slug}`) })));
});

/** Every incident once, newest first. Where two lists hold one, the more severe has it. */
export const incidents = cache(async (): Promise<IncidentEntry[]> => {
  const seen = new Map<string, IncidentEntry>();
  for (const { severity, list } of await severityLists()) {
    if (!list.ok) continue;
    for (const incident of list.view.data.incidents) if (!seen.has(incident.slug)) seen.set(incident.slug, { incident, severity });
  }
  return [...seen.values()].sort((x, y) => (y.incident.occurred.from < x.incident.occurred.from ? -1 : 1));
});

/** An incident's report, or null while the public graph has none. */
export const report = async ({ report: node }: Incident): Promise<ReportResult | null> => (node?.url ? readReport(node.id) : null);

/** The answers in the order of the questions, one for each, open where the view has none yet. */
export function inOrder(asked: QuestionsData, about: "lab" | "model", answers: Answer[]) {
  const by = new Map(answers.map((x) => [x.question, x]));
  return asked.areas.flatMap((area) =>
    asked.questions
      .filter((q) => q.about === about && q.area === area.slug)
      .map((question) => ({
        area,
        question,
        answer: by.get(question.slug) ?? { question: question.slug, coverage: "open" as const, answer: null, evidence: [], missing: null },
      }))
  );
}
