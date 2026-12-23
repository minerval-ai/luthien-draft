// The views the site is made of. scripts/propose-views.ts proposes each one
// in Luthien's private graph; its specification is its identity there.

import {
  incidentListSchema,
  incidentsSchema,
  labSchema,
  labsSchema,
  questionsSchema,
  type Schema,
} from "./schemas.ts";

export type ViewKind = "labs" | "questions" | "lab" | "incidents" | "incident-list";

export interface PlannedView {
  /** Names the view in this repository: in view-ids.json, and beside its key in MINERVAL_VIEW_KEYS. */
  key: string;
  kind: ViewKind;
  specification: string;
}

export const SCHEMAS: Record<ViewKind, Schema> = {
  labs: labsSchema,
  questions: questionsSchema,
  lab: labSchema,
  incidents: incidentsSchema,
  "incident-list": incidentListSchema,
};

/** Said in each specification, because each view has a Steward of its own who reads only its own. */
const COMMON =
  "Luthien's AI safety tracker, a public website, reads this view and shows it. " +
  "It rests on nodes of the public graph and shows each with the public graph's judgment. " +
  "Where the public graph does not hold a claim it needs, it says what is missing. ";

const lab = (slug: string, name: string): PlannedView => ({
  key: `lab/${slug}`,
  kind: "lab",
  specification:
    `What is known about the safety of ${name} and of each of its models that Luthien tracks, question by question. ` +
    COMMON +
    `The questions are those of the view "The questions Luthien asks of each AI lab and model", and the models those listed under ${name} (slug: ${slug}) in the view "The AI labs and models Luthien tracks"; it uses their slugs. ` +
    `It has an answer for every question, including those where nothing is known. ` +
    `It is out of date when a claim it shows is reassessed, when a new claim bears on a question, when a question is added or changed, or when a model is added.`,
});

const level = (slug: string, name: string): PlannedView => ({
  key: `incidents/${slug}`,
  kind: "incident-list",
  specification:
    `The AI safety incidents at the severity level "${name}" (slug: ${slug}), as the view "AI safety incidents by severity" defines that level. ` +
    COMMON +
    `Each incident is in one level's list and no other, and links to the artifact on the public graph that reports it, where there is one. ` +
    `An incident is listed once a reliable source has made it public, whether or not it has a report. ` +
    `It is out of date when an incident becomes public, or when what is learned about one moves it to another level.`,
});

export const PLAN: PlannedView[] = [
  {
    key: "labs",
    kind: "labs",
    specification:
      "The AI labs and models Luthien tracks. " +
      COMMON +
      "It covers developers of general-purpose AI models at or near the frontier of capability, and for each the models that matter now: the most capable it offers, any it is known to use internally that is more capable, and any open-weight model near the frontier. " +
      "An earlier model stays while it is widely used or while its safety record is needed to understand a later one. " +
      "Each lab links to its own view. " +
      "It is out of date when a lab announces, releases, deploys internally or withdraws such a model.",
  },
  {
    key: "questions",
    kind: "questions",
    specification:
      "The questions Luthien asks of each AI lab and model. " +
      COMMON +
      "It states what has to be known about a lab, and about a model, for someone outside to judge how safe it is: its dangerous capabilities, whether safeguards against misuse hold, whether it is aligned and could be controlled if it were not, whether its evaluations can be believed, and how its developer behaves. " +
      "Each question can be answered by claims with evidence for or against them, applies to every lab or every model, and does not suppose its answer. There are few enough that every one gets answered. " +
      "It is out of date when incidents, evaluations or safety research show that a question is missing, idle or badly put.",
  },
  {
    key: "incidents",
    kind: "incidents",
    specification:
      "AI safety incidents by severity. " +
      COMMON +
      "It defines what counts as an AI safety incident for the tracker and the levels of severity incidents are sorted into, and links to the view that lists each level (slugs: critical, serious, contained). " +
      "It covers real events in which a general-purpose AI system acted against what its developer or user intended, or was used to do serious harm. A result obtained inside an evaluation working as designed is a finding about a model and not an incident. " +
      "It is out of date when an incident shows that the levels sort badly.",
  },
  level("critical", "Critical"),
  level("serious", "Serious"),
  level("contained", "Contained"),
  lab("openai", "OpenAI"),
  lab("anthropic", "Anthropic"),
  lab("google-deepmind", "Google DeepMind"),
  lab("moonshot", "Moonshot AI"),
];
