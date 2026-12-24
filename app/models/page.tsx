import type { Metadata } from "next";
import Link from "next/link";
import { EvidenceList, NothingYet, Unavailable } from "@/components/parts";
import { clearest, names, withEvidence } from "@/lib/evidence";
import { hasAnswers, inOrder, labsView, models, questions } from "@/lib/tracker";
import { stage } from "@/lib/words";

export const metadata: Metadata = { title: "Models" };

export default async function Models() {
  const [root, entries, asked] = await Promise.all([labsView(), models(), questions()]);
  const perModel = inOrder(asked, "model", []).map((r) => r.question);
  const known = entries.filter((e) => hasAnswers(e.answers));
  return (
    <div className="page">
      <h1>Models</h1>
      <p className="lede">What is known about each model, and the clearest findings about it.</p>
      {root.ok ? null : <Unavailable what="The list of models" why={root.why} />}
      {perModel.length > 0 ? (
        <nav className="compare" aria-labelledby="compare">
          <h2 id="compare">Compare them on one question</h2>
          <ul>{perModel.map((q) => <li key={q.slug}><Link href={`/questions/${q.slug}`}>{q.label}</Link></li>)}</ul>
        </nav>
      ) : null}
      <div className="briefs">
        {known.map(({ lab, model, summary, answers }) => {
          const own = clearest(withEvidence(answers, (node) => names(node, model)), 3);
          const open = perModel.filter((q) => !answers.some((a) => a.question === q.slug && a.coverage !== "open")).length;
          return (
            <article className="brief" key={model.slug} id={model.slug}>
              <header>
                <h2><Link href={`/models/${model.slug}`}>{model.name}</Link></h2>
                <p className="sub">{lab.name}<br />{stage(model)}</p>
              </header>
              <div>
                <p className="say">{summary ?? model.why}</p>
                <EvidenceList evidence={own} />
                <p className="more">
                  <Link href={`/models/${model.slug}`}>All answers for {model.name}</Link>
                  {open > 0 ? <span>{open} of {perModel.length} questions still open</span> : null}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      <NothingYet what="Nothing written yet:" items={entries.filter((e) => !hasAnswers(e.answers)).map(({ model }) => ({ name: model.name, href: `/models/${model.slug}` }))} />
      {root.ok && root.view.data.left_out.length > 0 ? (
        <section>
          <h2>Not tracked yet</h2>
          <dl className="plain">{root.view.data.left_out.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.reason}</dd></div>)}</dl>
        </section>
      ) : null}
    </div>
  );
}
