import type { Metadata } from "next";
import Link from "next/link";
import { Unavailable } from "@/components/parts";
import { labs, models, questionsView } from "@/lib/tracker";

export const metadata: Metadata = { title: "Questions" };

export default async function Questions() {
  const [root, entries, all] = await Promise.all([questionsView(), models(), labs()]);
  if (!root.ok) return <div className="page"><h1>Questions</h1><Unavailable what="The list of questions" why={root.why} /></div>;
  const { areas, questions } = root.view.data;
  const labAnswers = all.map((e) => (e.view.ok ? e.view.view.data.answers : []));
  return (
    <div className="page">
      <h1>Questions</h1>
      <p className="lede">What has to be known about a model, or the lab that makes it, before anyone outside can judge how safe it is.</p>
      {areas.map((area) => (
        <section className="area" key={area.slug}>
          <h2>{area.name}</h2>
          {questions.filter((q) => q.area === area.slug).map((q) => {
            const sets = q.about === "model" ? entries.map((e) => e.answers) : labAnswers;
            const n = sets.filter((s) => s.some((x) => x.question === q.slug && x.coverage !== "open")).length;
            return (
              <article className="answer" key={q.slug}>
                <header>
                  <h3><Link href={`/questions/${q.slug}`}>{q.question}</Link></h3>
                  <p className="sub">Some answer for {n} of {sets.length} {q.about}s</p>
                </header>
                <div><p className="say">{q.why}</p><p className="missing"><b>What would settle it:</b> {q.good_evidence}</p></div>
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
