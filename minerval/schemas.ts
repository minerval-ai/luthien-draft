// The form of each view the site reads.
//
// These are proposed with the views (scripts/propose-views.ts) and are what
// the site checks a view against when it reads one (lib/validate.ts), so the
// two cannot differ. They keep to the JSON Schema keywords a Minerval view may
// use. `x-minerval-node` marks a place that holds a node of the graph: its
// Steward writes the node's id there, and whoever reads the view is given the
// node's words and its current judgment.

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type Schema = { [key: string]: Json };

const text = (description: string, maxLength = 600): Schema => ({ type: "string", minLength: 1, maxLength, description });
const orNull = (schema: Schema): Schema => ({ anyOf: [schema, { type: "null" }] });
const node = (kinds: string[], description: string): Schema => ({ "x-minerval-node": kinds, description });
const list = (items: Schema, description: string): Schema => ({ type: "array", items, description });
const date = (description: string): Schema => ({ type: "string", format: "date", description });
const uri = (description: string): Schema => ({ type: "string", format: "uri", description });
const object = (properties: Record<string, Schema>, description?: string): Schema => ({
  type: "object",
  ...(description ? { description } : {}),
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const slug = text(
  "A short name in lower case letters, digits and hyphens. The site uses it in an address and to match views to each other, so it stays the same once given.",
  80
);

/** A claim or other node with what it bears on. */
const evidence = object(
  {
    node: node(["claim", "quantity", "question"], "A node of the public graph. Prefer an assessed one that answers the question directly."),
    bearing: {
      enum: ["reassuring", "concerning", "mixed", "context"],
      description:
        "What it would mean for safety, on this question, if the node's own wording were true: good news, bad news, some of each, or neither. It says nothing about whether the node is true. The site shows the graph's judgment beside it.",
    },
  }
);

/** One question answered for one lab or model. */
const cell = object({
  question: { ...slug, description: "The slug of the question, as the view of questions gives it." },
  coverage: {
    enum: ["answered", "partly", "open"],
    description:
      "answered: assessed claims settle most of what the question asks, whichever way. partly: some of it is assessed and something that matters is not. open: nothing assessed bears on it.",
  },
  answer: orNull(text("What the claims together say, in one or two sentences, no stronger than their judgments. Null where coverage is open.", 500)),
  evidence: list(evidence, "The claims that bear on it, the most informative first. Include those that cut the other way."),
  missing: orNull(text("What claim or evidence is still needed, specifically enough that someone could go and look. Null where nothing important is.", 400)),
});

export const labsSchema: Schema = object(
  {
    labs: list(
      object({
        slug,
        name: text("The developer's name as it is generally known.", 80),
        about: text("One or two sentences on what it develops and why it is tracked.", 400),
        view: orNull(node(["artifact"], "The view of this lab in this graph. Null until it exists.")),
        models: list(
          object({
            slug,
            name: text("The model's name.", 80),
            stage: { enum: ["internal", "preview", "released", "withdrawn"], description: "Where it stands now." },
            released: orNull(date("When it was first generally available. Null where it is not, or not known.")),
            open_weights: { type: "boolean", description: "Whether its weights can be downloaded." },
            why: text("Why it is tracked, in a sentence.", 300),
            system_card: orNull(uri("Its developer's system card or safety report.")),
          }),
          "The models tracked, the most capable current ones first."
        ),
      }),
      "The labs tracked."
    ),
    left_out: list(
      object({ name: text("A lab or a model.", 80), reason: text("Why it is not tracked now, and what would change that.", 300) }),
      "What was considered and is not tracked."
    ),
  },
  "The labs and models the site tracks."
);

export const questionsSchema: Schema = object(
  {
    areas: list(object({ slug, name: text("The area's name.", 80), about: text("What it covers, in a sentence.", 300) }), "In the order the site shows them."),
    questions: list(
      object({
        slug,
        area: { ...slug, description: "The slug of the area it belongs to." },
        about: { enum: ["lab", "model"], description: "Whether each lab needs an answer or each model does." },
        label: text("A few words that name it in a table.", 40),
        question: text("The question, answerable by claims with evidence for or against them.", 240),
        why: text("Why anyone deciding whether to trust a lab or a model needs it answered.", 400),
        good_evidence: text("What would settle it, and what falls short.", 500),
      }),
      "In the order the site shows them."
    ),
  },
  "What has to be known about each lab and each model."
);

export const labSchema: Schema = object(
  {
    lab: { ...slug, description: "The lab's slug, as the view of labs gives it." },
    summary: text("What a careful reader should take away about this lab, no stronger than the claims below.", 900),
    answers: list(cell, "One for each question about a lab."),
    models: list(
      object({
        model: { ...slug, description: "The model's slug, as the view of labs gives it." },
        summary: text("What a careful reader should take away about this model, no stronger than the claims below.", 900),
        answers: list(cell, "One for each question about a model."),
      }),
      "One for each of the lab's models tracked."
    ),
  },
  "What the graph holds on one lab and its models, question by question."
);

export const incidentsSchema: Schema = object(
  {
    counts: text("What counts as an incident here, and what does not.", 700),
    severities: list(
      object({
        slug,
        name: text("The level's name.", 40),
        meaning: text("What puts an incident at this level, so that two readers would sort the same incident the same way.", 500),
        list: orNull(node(["artifact"], "The view that lists the incidents at this level. Null until it exists.")),
      }),
      "The most severe first."
    ),
    left_out: list(object({ name: text("An event.", 120), reason: text("Why it is not listed.", 300) }), "Events considered and not listed."),
  },
  "How incidents are sorted, and where each level's list is."
);

const about = {
  occurred: object({
    from: date("The first day. Where only the month is known, its first day."),
    to: orNull(date("The last day, where it ran for more than one.")),
    precision: { enum: ["day", "month", "year"], description: "How exactly the dates are known." },
  }),
  labs: list({ ...slug, description: "A lab's slug." }, "The labs whose systems were involved."),
  models: list({ ...slug, description: "A model's slug." }, "The tracked models involved. Empty where none is, or where it is not known."),
};

export const incidentListSchema: Schema = object(
  {
    severity: { ...slug, description: "The level's slug, as the view of incidents gives it." },
    incidents: list(
      object({
        slug,
        title: text("What happened, in under a dozen words, naming no private person.", 120),
        ...about,
        line: text("One sentence on what happened.", 300),
        report: orNull(node(["artifact"], "The view that reports it. Null until it exists.")),
      }),
      "The most recent first."
    ),
  },
  "The incidents at one level of severity."
);

export const incidentReportSchema: Schema = object(
  {
    slug: { ...slug, description: "The incident's slug, as its list gives it." },
    title: text("As its list gives it.", 120),
    ...about,
    disclosed: orNull(date("When it was first made public.")),
    severity: { ...slug, description: "The level's slug, as the view of incidents gives it." },
    severity_reason: text("Why it is at this level and not the next.", 500),
    summary: text("What happened, what it did, and how sure we are, for someone who has not heard of it.", 1500),
    timeline: list(
      object({ date: date("The day."), event: text("What happened.", 400), node: orNull(node(["claim", "quantity"], "The claim it rests on, where the graph holds one.")) }),
      "In order."
    ),
    findings: list(
      object({
        heading: text("What this part settles or asks, in a few words.", 80),
        text: text("What is known, no stronger than the claims below.", 1200),
        evidence: list(evidence, "The claims it rests on, with those that dispute it."),
      }),
      "What happened, why, what it did, how it was handled: the parts the incident needs."
    ),
    response: list(object({ who: text("Who acted.", 80), action: text("What they did.", 400) }), "What was done about it."),
    unknown: list(
      object({ text: text("What is not known and would matter.", 400), node: orNull(node(["question", "quantity", "claim"], "The node that asks it, where the graph holds one.")) }),
      "What is still open."
    ),
    sources: list(object({ title: text("Its title.", 300), publisher: text("Who published it.", 120), url: uri("Its address.") }), "The primary sources, then the best independent ones."),
  },
  "One incident."
);
