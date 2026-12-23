import type { Metadata } from "next";
import Link from "next/link";
import { Line, marks } from "@/components/line";
import { Unavailable } from "@/components/parts";
import { inOrder, labsView, models, questions } from "@/lib/tracker";
import { COVERAGE, stage } from "@/lib/words";

export const metadata: Metadata = { title: "Models" };

export default async function Models() {
  const [root, entries, asked] = await Promise.all([labsView(), models(), questions()]);
  const columns = inOrder(asked, "model", []).map((r) => r.question);
  return (
    <div className="page wide">
      <h1>Models</h1>
      <p className="lede">In each square, claims on the left point to a problem and claims on the right point to safety. An empty square has no judged claim.</p>
      {root.ok ? (
        <div className="scroll" tabIndex={0} role="region" aria-label="Models by question">
          <table className="matrix">
            <thead>
              <tr><th scope="col">Model</th>{columns.map((q) => <th scope="col" key={q.slug}><Link href={`/questions/${q.slug}`}>{q.label}</Link></th>)}</tr>
            </thead>
            <tbody>
              {entries.map(({ lab, model, answers }) => (
                <tr key={model.slug}>
                  <th scope="row"><Link href={`/models/${model.slug}`}>{model.name}</Link><span>{lab.name}. {stage(model)}</span></th>
                  {inOrder(asked, "model", answers).map(({ question, answer }) => {
                    const href = `/models/${model.slug}#${question.slug}`;
                    const on = marks([answer], () => href);
                    return (
                      <td key={question.slug} className={answer.coverage}>
                        {on.length > 0 ? <Line small marks={on} label={`${model.name}, ${question.label}`} /> : null}
                        <a href={href}>{COVERAGE[answer.coverage]}</a>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Unavailable what="The list of models" why={root.why} />}
      {root.ok && root.view.data.left_out.length > 0 ? (
        <section>
          <h2>Not tracked yet</h2>
          <dl className="plain">{root.view.data.left_out.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.reason}</dd></div>)}</dl>
        </section>
      ) : null}
    </div>
  );
}
