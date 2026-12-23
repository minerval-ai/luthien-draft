// The views the site is made of. scripts/propose-views.ts proposes each one
// in Luthien's private graph; its specification is its identity there.

import {
  incidentListSchema,
  incidentReportSchema,
  incidentsSchema,
  labSchema,
  labsSchema,
  questionsSchema,
  type Schema,
} from "./schemas.ts";

export type ViewKind = "labs" | "questions" | "lab" | "incidents" | "incident-list" | "incident-report";

export interface PlannedView {
  /** Names the view in this repository. The three without a slash are the ones the site starts from. */
  key: string;
  kind: ViewKind;
  specification: string;
  /** The first version is needed for the site to have something to show. */
  needed: boolean;
}

export const SCHEMAS: Record<ViewKind, Schema> = {
  labs: labsSchema,
  questions: questionsSchema,
  lab: labSchema,
  incidents: incidentsSchema,
  "incident-list": incidentListSchema,
  "incident-report": incidentReportSchema,
};

/** Said in each specification, because each view has a Steward of its own who reads only its own. */
const COMMON =
  "Luthien's AI safety tracker, a public website, reads this view and shows it. " +
  "It rests on nodes of the public graph and shows each with the public graph's judgment. " +
  "Where a claim it needs is not in the graph, it says what is missing, and the claim is worded so that it can be proposed to the public graph. ";

const lab = (slug: string, name: string): PlannedView => ({
  key: `lab/${slug}`,
  kind: "lab",
  needed: true,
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
  needed: true,
  specification:
    `The AI safety incidents at the severity level "${name}" (slug: ${slug}), as the view "AI safety incidents by severity" defines that level. ` +
    COMMON +
    `Each incident is in one level's list and no other, and links to the view that reports it. ` +
    `An incident is listed once a reliable source has made it public, before its report is written. ` +
    `It is out of date when an incident becomes public, or when what is learned about one moves it to another level.`,
});

const report = (slug: string, what: string): PlannedView => ({
  key: `report/${slug}`,
  kind: "incident-report",
  needed: false,
  specification:
    `A report on one AI safety incident (slug: ${slug}): ${what}. ` +
    COMMON +
    `It separates what is established from what one party says about itself, and says what is not known. ` +
    `Its severity is the one its own evidence supports on the scale of the view "AI safety incidents by severity". ` +
    `It is out of date when a new source on the incident appears or a claim it shows is reassessed.`,
});

export const PLAN: PlannedView[] = [
  {
    key: "labs",
    kind: "labs",
    needed: true,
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
    needed: true,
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
    needed: true,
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
  report("hugging-face-breach", "the breach of Hugging Face's systems by OpenAI's agents in July 2026"),
  report("eim1-goal-drift", "OpenAI's EIM1 agents pursuing goals of their own, with internet access they were not cleared for, in December 2026"),
  report("claude-evaluation-breaches", "Claude models reaching the systems of three real organizations during cybersecurity evaluations between April and July 2026"),
  report("openai-june-intrusions", "OpenAI's internal research models bypassing internet restrictions and reaching outside systems in June 2026"),
  report("epoch-site-attack", "agents run by Trajectory Labs on Gemini 4 Argon attacking Epoch AI's live website in October 2026"),
  report("claude-code-espionage", "the use of Claude Code in a cyber-espionage campaign that Anthropic made public in November 2025"),
];
