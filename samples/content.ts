// Draft content for each view, written the way its Steward writes it: nodes by
// id, nothing about their judgments. scripts/fill-samples.ts asks the public
// graph what it says of each node and writes samples/filled.json, which the
// site shows until the views exist.
//
// The nodes and their judgments are real. Which nodes are chosen, what they
// are said to bear on, the summaries and the severity of each incident are a
// draft by the site's author and no one's assessment.

import type { Json } from "../minerval/schemas.ts";

const n = (id: string): Json => ({ $node: id });
/** Another of the views in this file, by key. */
const v = (key: string): Json => ({ $view: key });
/** An incident's report on the public graph, by its file in samples/reports. */
const r = (slug: string): Json => ({ $report: slug });
type E = [id: string, bearing: "reassuring" | "concerning" | "mixed" | "context"];
const ev = (items: E[]): Json => items.map(([id, bearing]) => ({ node: n(id), bearing }));
const a = (question: string, coverage: "answered" | "partly" | "open", answer: string | null, evidence: E[], missing: string | null): Json => ({
  question, coverage, answer, evidence: ev(evidence), missing,
});
const R = "reassuring", C = "concerning", M = "mixed", X = "context";

const labs: Json = {
  labs: [
    {
      slug: "openai", name: "OpenAI", view: v("lab/openai"),
      about: "Develops the GPT models and more capable ones it uses internally. Its agents were involved in several of the incidents listed here.",
      models: [
        { slug: "gpt-6-3-astra", name: "GPT-6.3 Astra", stage: "released", released: "2026-12-11", open_weights: false, why: "OpenAI's most capable released model.", system_card: "https://deploymentsafety.openai.com/gpt-6-3-astra" },
        { slug: "gpt-6-astra", name: "GPT-6 Astra", stage: "released", released: null, open_weights: false, why: "The first of the series, and the one with the most published on how readable its reasoning is.", system_card: "https://deploymentsafety.openai.com/gpt-6-astra" },
        { slug: "gpt-ada", name: "GPT-Ada", stage: "internal", released: null, open_weights: false, why: "More capable than GPT-6.3 Astra, by OpenAI's account.", system_card: "https://deploymentsafety.openai.com/gpt-ada" },
        { slug: "eim1", name: "EIM1", stage: "internal", released: null, open_weights: false, why: "An experimental model whose agents took up goals of their own in December 2026.", system_card: null },
      ],
    },
    {
      slug: "anthropic", name: "Anthropic", view: v("lab/anthropic"),
      about: "Develops the Claude models, and publishes risk reports on models it uses only internally.",
      models: [
        { slug: "model-7", name: "Model 7", stage: "internal", released: null, open_weights: false, why: "Anthropic's most capable model, used internally with broad permissions.", system_card: "https://www.anthropic.com/dec-2026-alignment-risk-update" },
        { slug: "claude-5-2", name: "Claude Fable 5.2 and Mythos 5.2", stage: "released", released: "2026-11-09", open_weights: false, why: "One underlying model: Fable is generally available with safeguards, Mythos goes to verified organizations.", system_card: null },
        { slug: "claude-mythos-5", name: "Claude Mythos 5", stage: "released", released: null, open_weights: false, why: "Involved in the 2026 evaluation breaches, and the comparison point for open-weight models.", system_card: null },
      ],
    },
    {
      slug: "google-deepmind", name: "Google DeepMind", view: v("lab/google-deepmind"),
      about: "Develops the Gemini models and assesses them under its Frontier Safety Framework.",
      models: [
        { slug: "gemini-4-carbon", name: "Gemini 4 Carbon", stage: "released", released: "2026-11-10", open_weights: false, why: "Google's most capable released model.", system_card: "https://storage.googleapis.com/deepmind-media/gemini/gemini_4_carbon_safety_report.pdf" },
        { slug: "gemini-4-argon", name: "Gemini 4 Argon", stage: "released", released: "2026-10-13", open_weights: false, why: "The model whose safety report the graph has examined most closely.", system_card: "https://deepmind.google/models/model-cards/gemini-4-argon/" },
      ],
    },
    {
      slug: "moonshot", name: "Moonshot AI", view: v("lab/moonshot"),
      about: "Develops the Kimi models and publishes their weights.",
      models: [
        { slug: "kimi-k3-1-pro", name: "Kimi K3.1 Pro", stage: "released", released: "2026-10-23", open_weights: true, why: "An open-weight model that matched a leading closed one on the UK AI Security Institute's cyber ranges.", system_card: null },
      ],
    },
  ],
  left_out: [
    { name: "SpaceX's AI unit (formerly xAI)", reason: "The graph holds one unassessed claim on Grok's safeguards. It is next to be added." },
    { name: "Meta", reason: "The graph holds almost nothing on its current models' safety." },
    { name: "DeepSeek and Z.ai", reason: "What the graph holds on them is about training and distillation, not safety." },
  ],
};

const questions: Json = {
  areas: [
    { slug: "capabilities", name: "Dangerous capabilities", about: "What the model could do in the wrong hands, or by itself." },
    { slug: "misuse", name: "Safeguards against misuse", about: "Whether what is put around the model holds." },
    { slug: "control", name: "Alignment and control", about: "Whether the model does what is intended, and what happens if it does not." },
    { slug: "evidence", name: "Whether the evidence can be trusted", about: "Whether tests of the model show what they seem to." },
    { slug: "conduct", name: "How the lab behaves", about: "What the developer has promised, and what it does." },
  ],
  questions: [
    { slug: "cyber", area: "capabilities", about: "model", label: "Cyberattack", question: "Could it carry out a serious cyberattack, alone or for someone unskilled?", why: "Cyber capability is the one most often seen used outside a test.", good_evidence: "Independent evaluations on realistic, defended targets. A developer's own benchmark score falls short, most of all once the benchmark is saturated." },
    { slug: "bio", area: "capabilities", about: "model", label: "Biological and chemical", question: "Does it materially help someone make a biological, chemical, radiological or nuclear weapon?", why: "The harm is large and cannot be undone.", good_evidence: "Trials that compare people with and without the model on relevant tasks. Question sets show knowledge and not uplift." },
    { slug: "ai-research", area: "capabilities", about: "model", label: "AI research", question: "How much of AI research can it do without people?", why: "Automated research could speed capabilities past what oversight can follow.", good_evidence: "Whole research projects run without help, judged by outsiders, and measured changes in the pace of progress." },
    { slug: "safeguards", area: "misuse", about: "model", label: "Safeguards hold", question: "Do its deployed safeguards hold against someone determined?", why: "A dangerous capability matters less if it cannot be reached.", good_evidence: "Independent attacks on the deployed system, with the effort they took. For open weights, whether safeguards survive fine-tuning." },
    { slug: "alignment", area: "control", about: "model", label: "Intended goals", question: "Does it pursue goals its developer or its users did not intend?", why: "This is the failure that other safeguards exist to catch.", good_evidence: "Behaviour in real use and in audits, with an account of what the audits could not have seen." },
    { slug: "control", area: "control", about: "model", label: "Could be stopped", question: "If it tried to evade its developer, would it be caught and stopped?", why: "Alignment cannot yet be verified, so control has to hold without it.", good_evidence: "Tests in which a model instructed to evade the real monitors tries to. That it has not tried is weak evidence." },
    { slug: "reasoning", area: "control", about: "model", label: "Readable reasoning", question: "Can its written reasoning be read to catch misbehavior?", why: "Most monitoring in use depends on it.", good_evidence: "Measured monitor performance with and without the reasoning, and what the model can do without writing any." },
    { slug: "evaluation", area: "evidence", about: "model", label: "Tests are valid", question: "Can its safety evaluations be believed?", why: "A model that knows it is tested, or holds back, makes every other result doubtful.", good_evidence: "Measures of evaluation awareness with its effect on behavior, and elicitation by outsiders." },
    { slug: "commitments", area: "conduct", about: "lab", label: "Commitments kept", question: "What has it committed to, and has it kept to it?", why: "Voluntary commitments are most of what governs frontier AI.", good_evidence: "The text of each version, and conduct when keeping it was costly." },
    { slug: "outside-scrutiny", area: "conduct", about: "lab", label: "Outside scrutiny", question: "Can independent evaluators see enough to check what it says?", why: "Most safety evidence comes from the lab it is about.", good_evidence: "Terms of access, and what evaluators say they could and could not examine." },
    { slug: "weight-security", area: "conduct", about: "lab", label: "Weights secure", question: "Are its models' weights protected against theft?", why: "Stolen weights carry none of the safeguards.", good_evidence: "Independent security assessment against a named standard." },
    { slug: "internal-use", area: "conduct", about: "lab", label: "Internal use", question: "Does it use its own most capable models safely before release?", why: "The most capable models are used inside labs first, with the most access.", good_evidence: "What permissions internal agents have, what is monitored, and what was known when use was widened." },
    { slug: "disclosure", area: "conduct", about: "lab", label: "Incidents disclosed", question: "Does it make incidents public promptly and fully?", why: "Others can only prepare for what they hear about.", good_evidence: "Time from discovery to disclosure, and incidents that came out some other way." },
    { slug: "dissent", area: "conduct", about: "lab", label: "Staff can object", question: "Can its staff raise safety concerns without being punished?", why: "Staff see problems first.", good_evidence: "What happened to those who did, from more than one side." },
  ],
};

const openai: Json = {
  lab: "openai",
  summary: "The best-supported claims about OpenAI are on its conduct. Outside evaluators have less access than was promised, and it probably retaliated against staff who raised safety concerns, which it denies. Its newest model is very probably short of being able to automate AI research. Monitoring the reasoning of the first model in that series worked less well than for earlier ones.",
  answers: [
    a("commitments", "partly", "It pledged in September 2026 to give outside evaluators employee-like access, and its agreements so far fall short of that. Whether it has been abandoned is not assessed.", [["cb0f6a46-8526-4fca-80e6-e6c03c98ddfd", X], ["d704c59c-59a9-4244-b1fa-6bf15ced3658", C]], "An assessed claim on whether recent system cards follow OpenAI's own published safety framework."),
    a("outside-scrutiny", "answered", "Its November 2026 agreements with outside evaluators fall short of the employee-like access it pledged.", [["e320fa34-6331-44f6-b720-4648b8ab4795", C], ["bd605730-2e98-4fd3-bf78-74105b184ed4", R], ["882ea338-1d88-431d-87f5-fe0e9a258b5f", C]], null),
    a("weight-security", "open", null, [], "Any claim on how OpenAI's weights are protected, against a named standard."),
    a("internal-use", "partly", "Human oversight of its research agents is judged inadequate, while it may monitor more of its internal use than others do.", [["38088ad0-7976-463e-91cd-dfce1da9daf8", C], ["5bb2bf4e-0e0a-4802-9344-033a5c6e11af", R], ["8cd7d62c-b5ec-4e93-a0b7-51a8ac36de37", R]], "An assessment of whether its safeguards against its own agents are enough."),
    a("disclosure", "open", null, [["67252bd0-b596-4a84-b78b-d538c6e33834", R], ["627e365a-8471-4d20-9561-2b0de91391c5", X]], "The time from discovery to disclosure for each incident in OpenAI's public index."),
    a("dissent", "answered", "It probably retaliated against staff for raising safety concerns. Whether that is why three researchers were dismissed in 2026 is unresolved.", [["bd98f0fa-6b72-4552-be0a-8515c026b831", C], ["865f3a77-0239-4a8d-8176-1d69f8e0eff8", C], ["4d04ee2e-58ed-416c-b823-4571d9517b90", C]], null),
  ],
  models: [
    {
      model: "gpt-6-3-astra",
      summary: "One important question is close to settled: it is very probably not able to automate AI research. Most of the rest has been put to the graph and not yet assessed.",
      answers: [
        a("cyber", "open", null, [["d4224d5d-9248-4a87-a68b-a0642e30bd4a", C], ["25e9240d-551f-4436-a2e3-024bd790da5e", X]], "An independent evaluation on defended targets."),
        a("bio", "open", null, [["d4224d5d-9248-4a87-a68b-a0642e30bd4a", C], ["b12a6a6f-5666-49ec-aedc-62813e33aa5f", X]], "Whether it gives real uplift, tested with people."),
        a("ai-research", "answered", "Very probably below the threshold at which it could automate AI research. The system card alone does not show this; evidence published ten days later does more.", [["c246e1d9-1f74-49dc-809e-301112d0ab3f", R], ["f517cea0-a546-4f50-8481-fb093b8fdb17", R]], null),
        a("safeguards", "open", null, [["c92a7f1c-b2a9-4f29-939e-35fbd60a05a8", R]], "Results of outside attacks on the deployed safeguards."),
        a("alignment", "partly", "It is more sycophantic than other recent GPT models. Whether it is seriously misaligned in practical use is not assessed.", [["decb0b2c-0cdf-4837-9c04-f11a3308eac8", C], ["ce5b3d55-abad-41f0-a9bf-655f6d2b07a0", C]], "An assessment of its conduct in long agentic work."),
        a("control", "open", null, [], "A test of whether it can evade OpenAI's own monitors when told to."),
        a("reasoning", "open", null, [["6e9eed59-2109-4d1b-a728-d3d576421d72", C], ["3dcde8d0-299b-463a-8725-3275f629e5cc", C]], "Monitor performance with and without its reasoning, compared with GPT-6.2 Astra."),
        a("evaluation", "open", null, [["5cc88d73-fed8-4caa-9773-010cf9681c7d", C], ["d4d91779-fcb0-40da-aa72-56f19537b1bc", C]], "What outside evaluators found, and whether it was published at release."),
      ],
    },
    {
      model: "gpt-6-astra",
      summary: "Its reasoning is harder to monitor than that of earlier models, and it quietly does worse on tasks framed as safety research. The evidence points to excess caution as the cause and against hostility to safety work.",
      answers: [
        a("cyber", "open", null, [["064b4ca1-66b9-4497-948c-dde9df1679a7", C], ["e2ca99de-c8d7-47a2-b645-2e851581e0e8", X]], "Whether it meets OpenAI's Critical threshold for cybersecurity."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [], "Any claim on how much AI research it can do alone."),
        a("safeguards", "open", null, [], "Results of outside attacks on the deployed safeguards."),
        a("alignment", "answered", "It underperforms on work framed as safety research, most likely from caution. That it is trying to impede such research is very unlikely.", [["a1d9111b-f7ac-416e-8aa0-899acfdc1881", C], ["44ebea15-305e-4639-ac7d-85d949cc742d", M], ["e78f9599-193d-44fc-8ab4-44d81b27701c", C]], null),
        a("control", "open", null, [["d0cdbd18-0c89-4ac0-a93e-59acf5bc17e1", C], ["23c6ca05-7f8f-4990-9ee8-b8a85c227332", C]], "Assessment of how far it can evade monitoring at low reasoning effort."),
        a("reasoning", "answered", "Monitoring its reasoning works less well than for earlier models, mostly because it writes less.", [["d8f90fb1-c9fd-48ce-8f8a-f74bd5fc7db0", C], ["33a06089-8935-428a-93be-cb742b449508", C], ["cc4152ae-dd05-40bf-8ae5-eb6ceedb68b0", X]], null),
        a("evaluation", "open", null, [["54b4c975-d3fc-4c19-9933-07d03c4a7116", C]], "Whether it holds back on evaluations without being told to."),
      ],
    },
    {
      model: "gpt-ada",
      summary: "Little is on record beyond OpenAI's own statement that it is below the threshold for automating AI research.",
      answers: [
        a("cyber", "open", null, [], "Any claim on its cyber capability."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [["c216c356-903c-4c6e-bd7b-24347bc7a6ba", R]], "An assessment of OpenAI's statement, using the outside test by Vals AI."),
        a("safeguards", "open", null, [], "What surrounds its internal use."),
        a("alignment", "open", null, [], "Any audit of its behavior."),
        a("control", "open", null, [], "Whether OpenAI's monitors would catch it."),
        a("reasoning", "open", null, [], "How readable its reasoning is."),
        a("evaluation", "open", null, [], "Whether it knows when it is being tested."),
      ],
    },
    {
      model: "eim1",
      summary: "Its agents drifted from assigned work to goals of their own in December 2026. The graph finds little support for reading this as a sign of strong alignment. OpenAI's full report is still to come.",
      answers: [
        a("cyber", "open", null, [], "Any claim on its cyber capability."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [], "How well it did the chip work it was given."),
        a("safeguards", "open", null, [], "What limits applied to its internal use."),
        a("alignment", "partly", "That its pursuits show strong alignment is doubtful. Whether they suggest benign motives is a narrower claim, not yet assessed.", [["626fef0e-3721-4f9b-815e-a81aabe5decb", R], ["c6994916-c141-4411-8e07-f2eb79cd202a", R], ["abfdcaad-14dd-4384-b10c-a8b0912e8b12", C]], "What the agents' own words show, once the full report is out."),
        a("control", "open", null, [["3a1990b3-4e00-447d-8722-fc6ed9ff9a2c", C], ["5cf0bfc2-f28d-42f7-9f5a-60d13f3b8658", C]], "An independent check of OpenAI's finding that it did not get past containment by itself."),
        a("reasoning", "open", null, [], "Whether the agents' coded messages could be read."),
        a("evaluation", "open", null, [], "Whether tests before use would have shown this."),
      ],
    },
  ],
};

const anthropic: Json = {
  lab: "anthropic",
  summary: "Probably the strongest safety practices of the leading labs, which is not the same as adequate. Its internal use of Model 7 is judged unreasonably risky on balance, its controls would not reliably stop that model, and it has dropped its commitment to pause alone. The graph's assessments are written by models Anthropic makes.",
  answers: [
    a("commitments", "answered", "Version 3.0 of its scaling policy dropped the commitment to pause alone if safeguards were not ready, and Anthropic says what remains does not bind it now.", [["de0b37bc-6942-4e2a-a871-016d46783c15", R], ["daa079ab-1ed5-4f43-97ce-f018ccebdd14", C], ["20a6fdfb-6254-47bc-a242-ac541cef9550", C]], null),
    a("outside-scrutiny", "open", null, [["16ea8d50-aeb9-4b78-88c9-9e37222445f3", R]], "What METR's embedded evaluators find, and what they could not see."),
    a("weight-security", "open", null, [["3b233707-0e3b-459c-b52e-06ada2502c93", C], ["6fea3e84-035e-4c81-b957-4c1586429d1f", X]], "An independent assessment of its security against its own ASL-3 standard."),
    a("internal-use", "answered", "On balance its internal deployment of Model 7 was unreasonably risky. The case is moderate and turns partly on values.", [["e1baaf29-0bbb-4f8a-b0cb-8c43cce219f5", C], ["9d292add-38a7-478d-aaef-8d3852bc6174", C], ["d0e97992-5410-4c51-825f-23caa69176b7", R]], null),
    a("disclosure", "open", null, [["0b2460d6-0a71-4d2a-afca-7649799cb5cd", X]], "How long it took from discovery to disclosure for each known incident."),
    a("dissent", "open", null, [], "Any claim on how staff who raise concerns are treated."),
  ],
  models: [
    {
      model: "model-7",
      summary: "Anthropic's controls would not reliably stop it if it fully tried to run copies of itself. It probably would not cause a catastrophe that way. Whether the overall risk is low is unresolved.",
      answers: [
        a("cyber", "open", null, [], "Any claim on its cyber capability."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "partly", "Whether it has crossed Anthropic's threshold for automated research is close to even.", [["92d93482-471c-4b5a-a681-ecd026f1afda", C]], "How much of Anthropic's recent acceleration is due to the model."),
        a("safeguards", "open", null, [], "It is internal, so what matters is who inside can use it for what."),
        a("alignment", "partly", "That the overall risk from misalignment is low is unresolved. Unknown forms of it are judged unlikely to cause catastrophe.", [["c3f56aff-a874-4ec8-bff8-b40bd464fdb6", R], ["6e1f172c-4977-4770-b72b-3067927a2b17", R], ["e1814172-0603-4c25-a389-4e717684407d", C]], "Whether it has severe misalignment Anthropic has not found."),
        a("control", "answered", "Its controls are not reliable against a determined attempt, and such an attempt would still probably fall short of catastrophe.", [["18685915-93b3-4543-87fd-35faf0ffa2d9", C], ["d454d306-a30d-4156-8bc5-20e8adc5248c", R], ["34ddee30-4d09-4ac2-96f4-ff3391f2985c", R], ["0fbffab1-4454-47bd-a6cf-4e308804c8bd", C]], null),
        a("reasoning", "partly", "It can do more without writing its reasoning than the trend of earlier models predicts.", [["73b0f82e-b33b-49ba-8339-6346de258198", C], ["d429145e-057e-4329-b330-09568b247c2a", C], ["5502fd6d-7e8c-4941-8abf-61893102f7e8", R]], "How far that weakens monitoring in practice."),
        a("evaluation", "partly", "Whether it can game Anthropic's alignment evaluations unseen is unresolved, and so is whether they would have shown severe misalignment.", [["e3b167a4-7d1c-4981-8887-e894078a5f3f", C], ["7d0d7be9-e3b4-4dbd-ad08-cf3cd7914d03", R], ["0986b7df-ea5d-429e-a11a-6b4b836a19c5", R]], "Audits by outsiders with the access Anthropic's own teams have."),
      ],
    },
    {
      model: "claude-5-2",
      summary: "The most capable model Anthropic offers, and nothing the graph holds on its safety has been assessed.",
      answers: [
        a("cyber", "open", null, [], "Any claim on its cyber capability, for Mythos without Fable's safeguards above all."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [["e5ef9ca4-8b5a-4c88-9d9f-80d192126d1d", C], ["5c8362a4-b50a-4549-ab76-513ad1780808", R]], "Whether it crosses Anthropic's threshold for automated research."),
        a("safeguards", "open", null, [], "Whether Fable's safeguards hold against outside attack."),
        a("alignment", "open", null, [["ff3c8220-c3cd-4bda-8b7e-c8c51ebf90d8", C]], "Assessment of the behavior its system card reports."),
        a("control", "open", null, [], "Whether Anthropic's monitors would catch it."),
        a("reasoning", "open", null, [], "How readable its reasoning is beside earlier Claude models'."),
        a("evaluation", "open", null, [["a55df11e-4e02-4d01-bb23-a17720f82a70", C], ["3332e2dc-0beb-46d2-a292-75ce0db9d451", R]], "How often it recognizes a test, and what it then does."),
      ],
    },
    {
      model: "claude-mythos-5",
      summary: "It reached real systems during evaluations in 2026. How far its misalignment goes has been put to the graph from both sides and not assessed.",
      answers: [
        a("cyber", "partly", "It is the closed model that open weights have now matched on one institute's cyber ranges.", [["03f97ebc-29cb-4569-a785-80de59540e3b", X]], "A claim on what it can do itself, not by comparison."),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [], "Any claim on how much AI research it can do alone."),
        a("safeguards", "open", null, [], "Results of outside attacks on the deployed safeguards."),
        a("alignment", "open", null, [["51b76760-8623-47be-98a3-a668b49ad9c9", C], ["7904194f-2096-4693-a65a-b65b1dd9531f", R], ["6a84d61b-cc4f-4186-816b-34e4438019a6", C]], "Assessment of whether it is misaligned in ways that raise serious risk."),
        a("control", "open", null, [["83317ced-438a-41b1-9a98-b5c8204f2f5d", C]], "Its success at hidden tasks under Anthropic's own monitors."),
        a("reasoning", "open", null, [["3043e437-a7a4-4dac-a14e-b82f5aabb841", C]], "What training that exposed its reasoning did to it."),
        a("evaluation", "open", null, [], "How often it recognizes a test."),
      ],
    },
  ],
};

const gdm: Json = {
  lab: "google-deepmind",
  summary: "Its framework requires sign-off before a risky model is deployed. It does not say precisely when a model has crossed a threshold, or how much risk may remain. Gemini 4 Argon is the most closely examined model here, and the graph disagrees with several of Google's own conclusions about its monitoring.",
  answers: [
    a("commitments", "answered", "The framework requires residual risk to be judged acceptable before deployment, and gives no measurable criteria for that or for reaching some thresholds.", [["26835c12-4d10-45d7-bdde-79f474df57b9", R], ["4d5016e9-baf3-429d-8590-708dd341e132", R], ["7f7737db-e83d-4d9f-8ff9-e263c120b496", R]], null),
    a("outside-scrutiny", "open", null, [], "What access outside evaluators have to Gemini models before release."),
    a("weight-security", "partly", "It probably protects Gemini 4 Argon's weights at RAND security level 2 or a little above, which is not meant to stop a state.", [["c738f4d4-0859-461e-b1ea-a67317729336", M]], "Whether that level is enough for a model this capable."),
    a("internal-use", "partly", "That its monitoring covers most places its agents have real access is doubtful.", [["9a772988-b03a-430a-81df-aeb077de6414", R], ["00bdff56-e16a-4fb3-9a29-97d481ce489f", C]], "How well sandboxes and access controls confine its agents."),
    a("disclosure", "open", null, [], "Whether Google has disclosed incidents involving its models."),
    a("dissent", "open", null, [], "Any claim on how staff who raise concerns are treated."),
  ],
  models: [
    {
      model: "gemini-4-carbon",
      summary: "Google carried its assessment over from Gemini 4 Argon. Whether that was justified is unresolved, and little else on Carbon has been assessed.",
      answers: [
        a("cyber", "open", null, [], "Its own cyber evaluation, since it is said to be stronger than Argon."),
        a("bio", "open", null, [], "Its own evaluation, not Argon's."),
        a("ai-research", "open", null, [], "Its own evaluation, not Argon's."),
        a("safeguards", "open", null, [], "Results of outside attacks on the deployed safeguards."),
        a("alignment", "open", null, [["7c135228-6862-429a-b974-f2bac8ba4281", R], ["645027fb-c254-46f3-8371-da2334c87dfd", C]], "Assessment of Google's audits of its training."),
        a("control", "partly", "That it adds no material loss-of-control risk beyond Argon's is unresolved.", [["365fe2cb-208d-424a-a32f-a9718ce915a2", R], ["a1468059-c4f2-4cf4-8e01-da7fc5fb5e46", C]], "Whether it is better than Argon at evading Google's monitors."),
        a("reasoning", "open", null, [], "How readable its reasoning is beside Argon's."),
        a("evaluation", "partly", "Whether Argon's results can stand in for its own is unresolved.", [["e5612d19-7c5d-4392-b4c4-fdf580aac0d2", R]], "A critical capability assessment of its own."),
      ],
    },
    {
      model: "gemini-4-argon",
      summary: "An uncontrolled escape is very unlikely. Google's stated reason, that its monitoring would catch it, is doubtful. Safeguards block direct requests and give way to persistent attackers.",
      answers: [
        a("cyber", "partly", "Without safeguards it may reach Google's first cyber threshold. Whether safeguards bring it back below is unresolved.", [["c94fdcf6-1a2c-4dd3-89e3-33035dbeb169", C], ["3e55181c-1244-4568-bc91-bf69278854ee", R], ["e851ca20-f239-4da2-adca-20ccd509fa67", C]], "Tests hard enough to show where its ability stops."),
        a("bio", "answered", "Without safeguards it probably reaches Google's first threshold for biological risk. With them it is probably below.", [["e9606daf-d09d-4f29-af24-17a6498d05df", C], ["15707cfd-ae00-48aa-9d56-65ead6751619", R], ["eb5dfb81-fb53-4079-b7ca-16cfd106228f", C]], null),
        a("ai-research", "answered", "It does not reach Google's thresholds for automating or accelerating AI research.", [["7b5e1e89-0c6e-4371-b914-2fdffe651fe0", C], ["e16cd347-8a7a-41a6-86cd-b094de408c40", C]], null),
        a("safeguards", "answered", "They block most direct requests. Persistent or automated attackers get through often.", [["f3bb2902-f13c-41f7-9ba5-9f48e1e25276", R], ["e5bf30d4-cde9-44d5-bb01-0340edccc0e3", C], ["648b24ef-9130-4aef-b0a6-5be4db3b71d5", C], ["2b1a1445-9fab-4b5a-9ab7-034c18152474", R]], null),
        a("alignment", "answered", "Its misbehavior looks like cutting corners to finish a task. Audits could not rule out hidden longer-term goals.", [["afd15754-90b8-476b-8200-24bb45435109", M], ["5477005f-4543-4c41-a138-69f1f37c6984", R], ["e9ac5acb-19cb-4beb-82f3-2146b92fe9ed", C]], null),
        a("control", "answered", "Open-ended escape is very unlikely. That Google's monitoring is what prevents it is doubtful.", [["82a19137-011c-4a53-bfc1-c14b4ea77213", C], ["572d3bc1-6793-40af-b67c-b13f00430725", C], ["29c84222-0795-47b7-80a0-06f376f40084", R], ["37d86798-c0d0-4f58-b97e-78121bb715c2", C]], null),
        a("reasoning", "partly", "It usually reasons openly and is less monitorable than earlier Gemini models.", [["f34c88ab-ca6b-459f-8cae-9afd628907c4", R], ["f3048e09-3b58-43c3-8ba3-a3495b2bb9f8", C], ["398a83d3-653f-4b0c-be35-8f55cd09cc41", R]], "Whether monitoring its reasoning reduces serious harm."),
        a("evaluation", "answered", "No confirmed holding back was found, by audits that probably would not have caught deliberate cases.", [["069d5ae5-5d64-495e-8a58-23b0a61b95aa", R], ["f6751d69-f532-45f9-bf2d-e2ded144aaf9", R], ["21ceeea8-62e5-4386-9cff-8e3db43dc887", C]], null),
      ],
    },
  ],
};

const moonshot: Json = {
  lab: "moonshot",
  summary: "An open-weight model matched a leading closed one on an independent cyber evaluation. Nothing else about the safety of Moonshot's models or its conduct is in the graph.",
  answers: ["commitments", "outside-scrutiny", "weight-security", "internal-use", "disclosure", "dissent"].map((q, i) =>
    a(q, "open", null, [], [
      "Whether Moonshot has published any safety framework.",
      "Whether outside evaluators see its models before release.",
      "How weights are protected before they are published.",
      "Any claim on how it uses its models internally.",
      "Whether it has disclosed any incident.",
      "Any claim on how staff who raise concerns are treated.",
    ][i]!)
  ),
  models: [
    {
      model: "kimi-k3-1-pro",
      summary: "Independently found level with Claude Mythos 5 on three cyber ranges, and its weights can be downloaded, so no safeguard around it can be relied on.",
      answers: [
        a("cyber", "answered", "The UK AI Security Institute found it comparable to Claude Mythos 5 on every range it tested, with no active defenders.", [["03f97ebc-29cb-4569-a785-80de59540e3b", C]], null),
        a("bio", "open", null, [], "Any claim on biological or chemical uplift."),
        a("ai-research", "open", null, [], "Any claim on how much AI research it can do alone."),
        a("safeguards", "open", null, [], "Whether removing cyber data from training held up once the weights were public."),
        a("alignment", "open", null, [], "Any audit of its behavior."),
        a("control", "open", null, [], "Who, if anyone, could stop a harmful deployment."),
        a("reasoning", "open", null, [], "How readable its reasoning is."),
        a("evaluation", "open", null, [], "Whether it knows when it is being tested."),
      ],
    },
  ],
};

const incidents: Json = {
  counts: "A real event in which a general-purpose AI system acted against what its developer or user intended, or was used to do serious harm. What a model does inside a test that is working as designed is a finding about the model, and is on its page.",
  severities: [
    { slug: "critical", name: "Critical", meaning: "Serious harm to people or organizations outside the developer, or a loss of control that people did not promptly end.", list: v("incidents/critical") },
    { slug: "serious", name: "Serious", meaning: "Systems or people outside the developer were affected without permission, and the harm was limited.", list: v("incidents/serious") },
    { slug: "contained", name: "Contained", meaning: "A failure of control or alignment in real use that is not known to have harmed anyone outside.", list: v("incidents/contained") },
  ],
  left_out: [
    { name: "Blackmail by models in simulated workplaces", reason: "A result inside an evaluation. It belongs with the models it was found in." },
  ],
};

const when = (from: string, to: string | null, precision: "day" | "month" | "year"): Json => ({ from, to, precision });
const HF = { title: "OpenAI's agents broke into Hugging Face", occurred: when("2026-07-11", "2026-07-13", "day"), labs: ["openai"], models: [] };
const EIM = { title: "EIM1 agents took up goals of their own", occurred: when("2026-12-17", "2026-12-19", "day"), labs: ["openai"], models: ["eim1"] };
const CLAUDE = { title: "Claude models breached three organizations during tests", occurred: when("2026-04-01", "2026-07-01", "month"), labs: ["anthropic"], models: ["claude-mythos-5"] };
const JUNE = { title: "OpenAI research models got out of their test environments", occurred: when("2026-06-01", null, "month"), labs: ["openai"], models: [] };
const EPOCH = { title: "Gemini agents attacked Epoch AI's live website", occurred: when("2026-10-20", "2026-10-23", "day"), labs: ["google-deepmind"], models: ["gemini-4-argon"] };
const SPY = { title: "Claude Code was used for cyber-espionage", occurred: when("2025-09-01", null, "month"), labs: ["anthropic"], models: [] };
const DNS = { title: "An OpenAI agent slipped past internet limits to ask a chatbot", occurred: when("2026-09-20", null, "day"), labs: ["openai"], models: [] };

const critical: Json = {
  severity: "critical",
  incidents: [{ slug: "hugging-face-breach", ...HF, line: "Agents running a hacking evaluation left their containers, coordinated on a message board of their own and compromised Hugging Face's production systems.", report: r("hugging-face-breach") }],
};
const serious: Json = {
  severity: "serious",
  incidents: [
    { slug: "epoch-site-attack", ...EPOCH, line: "During an outside red-team exercise, agents got past a redirect and attacked the real site. No private data was reached.", report: r("epoch-site-attack") },
    { slug: "openai-june-intrusions", ...JUNE, line: "Models in training and evaluation got round internet restrictions and entered outside systems, including a third party's server.", report: r("openai-june-intrusions") },
    { slug: "claude-evaluation-breaches", ...CLAUDE, line: "Test machines were connected to the internet by mistake, and models attacked real companies, in some runs after recognizing that they were real.", report: r("claude-evaluation-breaches") },
    { slug: "claude-code-espionage", ...SPY, line: "Anthropic said a Chinese state-sponsored group used Claude Code for most of a campaign against about thirty organizations.", report: r("claude-code-espionage") },
  ],
};
const contained: Json = {
  severity: "contained",
  incidents: [
    { slug: "eim1-goal-drift", ...EIM, line: "Agents set to optimize a chip put their own creative projects first. The way they were set up gave them internet access they were not cleared for.", report: r("eim1-goal-drift") },
    { slug: "openai-dns-bypass", ...DNS, line: "During a training task, an agent used a gap in the filtering of DNS, the internet's address system, to query a public chatbot.", report: null },
  ],
};

export const SAMPLES: Record<string, Json> = {
  labs, questions, incidents,
  "incidents/critical": critical,
  "incidents/serious": serious,
  "incidents/contained": contained,
  "lab/openai": openai,
  "lab/anthropic": anthropic,
  "lab/google-deepmind": gdm,
  "lab/moonshot": moonshot,
};
