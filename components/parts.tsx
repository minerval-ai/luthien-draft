import Link from "next/link";
import { lean, names, shown, withEvidence } from "@/lib/evidence";
import { nodeHref } from "@/lib/pages";
import type { Result } from "@/lib/read";
import { hasAnswers, type IncidentEntry, type ModelEntry } from "@/lib/tracker";
import type { Answer, Evidence, GraphNode, Question } from "@/lib/types";
import { COVERAGE, judgment, LEAN, stage, when } from "@/lib/words";
import { Line, LineKey, marks } from "./line";

/** A link to a page of this site or another. With no address, the words alone. */
export function SiteLink({ href, className, children }: { href: string | null; className?: string; children: React.ReactNode }) {
  if (!href) return <span className={className}>{children}</span>;
  return href.startsWith("/") ? <Link className={className} href={href}>{children}</Link> : <a className={className} href={href}>{children}</a>;
}

/** A node in the graph's own words, linked to its page here or on Minerval. */
export async function NodeLink({ node }: { node: GraphNode }) {
  return <SiteLink className="node" href={await nodeHref(node)}>{node.text ?? "A node of the graph"}</SiteLink>;
}

/** Nodes with the graph's judgment of each. */
export function NodeList({ nodes }: { nodes: GraphNode[] }) {
  if (nodes.length === 0) return null;
  return (
    <ul className="evidence">
      {nodes.map((node) => (
        <li key={node.id}>
          <span className={`dot ${node.status ?? node.standing ?? node.estimate ? "plain" : "none"}`} aria-hidden="true" />
          <div><NodeLink node={node} /><p className="judged"><b>{judgment(node)}</b></p></div>
        </li>
      ))}
    </ul>
  );
}

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  if (evidence.length === 0) return null;
  return (
    <ul className="evidence">
      {evidence.map(shown).map((item) => {
        const way = lean(item);
        return (
          <li key={item.node.id}>
            <span className={`dot ${way ?? (item.assessed ? "plain" : "none")}`} aria-hidden="true" />
            <div>
              <NodeLink node={item.node} />
              <p className="judged">
                <b>{judgment(item.node)}</b>
                {way && way !== "unsettled" ? ` · ${LEAN[way]}` : null}
                {item.assessed && item.bearing === "mixed" ? " · Cuts both ways" : null}
                {!item.assessed && item.bearing === "concerning" ? " · Would be a problem if true" : null}
                {!item.assessed && item.bearing === "reassuring" ? " · Would be reassuring if true" : null}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** One question and what is known about it for one lab or model. */
export function AnswerBlock({ id, heading, sub, answer }: { id: string; heading: React.ReactNode; sub?: string; answer: Answer }) {
  return (
    <article className="answer" id={id}>
      <header>
        <h3>{heading}</h3>
        {sub ? <p className="sub">{sub}</p> : null}
        <p className={`coverage ${answer.coverage}`}>{COVERAGE[answer.coverage]}</p>
      </header>
      <div>
        {answer.answer ? <p className="say">{answer.answer}</p> : null}
        <EvidenceList evidence={answer.evidence} />
        {answer.missing ? <p className="missing"><b>Still needed:</b> {answer.missing}</p> : null}
        {!answer.answer && answer.evidence.length === 0 && !answer.missing ? <p className="missing">Nothing here yet.</p> : null}
      </div>
    </article>
  );
}

export function Answers({ rows }: { rows: { area: { slug: string; name: string }; question: Question; answer: Answer }[] }) {
  const areas = [...new Map(rows.map((r) => [r.area.slug, r.area])).values()];
  return areas.map((area) => (
    <section className="area" key={area.slug}>
      <h2>{area.name}</h2>
      {rows.filter((r) => r.area.slug === area.slug).map(({ question, answer }) => (
        <AnswerBlock key={question.slug} id={question.slug} answer={answer} sub={question.question}
          heading={<Link href={`/questions/${question.slug}`}>{question.label}</Link>} />
      ))}
    </section>
  ));
}

/** The things with nothing written yet, in one line rather than a row each. */
export function NothingYet({ items, what }: { items: { name: string; href: string }[]; what: string }) {
  if (items.length === 0) return null;
  return (
    <p className="nothing-yet"><b>{what}</b> {items.map(({ name, href }, i) => <span key={href}>{i > 0 ? ", " : ""}<Link href={href}>{name}</Link></span>)}</p>
  );
}

/**
 * The site's picture: each model a line, each judged claim that names it
 * a dot. What is cited for a model without being about it has one line for them
 * all, so that it is not taken for something known about each.
 */
export function ModelLines({ entries, showLab = true }: { entries: ModelEntry[]; showLab?: boolean }) {
  const known = entries.filter((e) => hasAnswers(e.answers));
  const general = marks(withEvidence(known.flatMap((e) => e.answers), (node) => !entries.some((e) => names(node, e.model))), (q) => `/questions/${q}`);
  return (
    <div className="model-lines">
      {known.length > 0 ? <LineKey /> : null}
      {known.map(({ lab, model, answers }) => {
        const on = marks(withEvidence(answers, (node) => names(node, model)), (q) => `/models/${model.slug}#${q}`);
        return (
          <div className="model-line" key={model.slug}>
            <p className="who">
              <Link href={`/models/${model.slug}`}>{model.name}</Link>
              {showLab ? <span>{lab.name}</span> : null}
            </p>
            {on.length > 0 ? <Line marks={on} label={`Claims about ${model.name}`} /> : <p className="none-own">No judged claim about this model yet</p>}
          </div>
        );
      })}
      {general.length > 0 ? (
        <div className="model-line general">
          <p className="who"><b>Not about one model</b><span>AI models in general, or a lab</span></p>
          <Line marks={general} label="Claims about AI models in general, or a lab" />
        </div>
      ) : null}
      <NothingYet what="Nothing written yet:" items={entries.filter((e) => !hasAnswers(e.answers)).map(({ model }) => ({ name: model.name, href: `/models/${model.slug}` }))} />
    </div>
  );
}

export function IncidentRows({ entries, labNames, showSeverity = true }: { entries: IncidentEntry[]; labNames: Map<string, string>; showSeverity?: boolean }) {
  return (
    <ol className="incidents">
      {entries.map(({ incident, severity }) => (
        <li key={incident.slug}>
          <p className="date">{when(incident.occurred)}</p>
          <div>
            <h3><Link href={`/incidents/${incident.slug}`}>{incident.title}</Link></h3>
            <p>{incident.line}</p>
            <p className="meta">
              {[showSeverity ? severity.name : null, ...incident.labs.map((l) => labNames.get(l) ?? l), incident.report?.url ? null : "No report yet"].filter(Boolean).join(" · ")}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Unavailable({ what, why }: { what: string; why: Exclude<Result<unknown>, { ok: true }>["why"] }) {
  const say = { absent: "has not been started yet", unwritten: "is being written", unreadable: "cannot be shown just now" }[why];
  return <p className="unavailable">{what} {say}.</p>;
}

export function ModelMeta({ entry }: { entry: ModelEntry }) {
  const { lab, model } = entry;
  return (
    <p className="meta">
      <Link href={`/labs/${lab.slug}`}>{lab.name}</Link> · {stage(model)}
      {model.system_card ? <> · <a href={model.system_card}>Developer&rsquo;s safety report</a></> : null}
    </p>
  );
}

