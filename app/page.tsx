import Link from "next/link";
import { IncidentRows, ModelLines, Unavailable, answered } from "@/components/parts";
import { incidents, labsView, models, questions } from "@/lib/tracker";

export default async function Home() {
  const [root, entries, asked, events] = await Promise.all([labsView(), models(), questions(), incidents()]);
  if (!root.ok) return <div className="page"><h1>What is known about AI safety</h1><Unavailable what="The list of labs and models" why={root.why} /></div>;
  const perModel = asked.questions.filter((q) => q.about === "model");
  const total = entries.length * perModel.length;
  const done = entries.reduce((sum, e) => sum + answered(e.answers), 0);
  const labNames = new Map(root.view.data.labs.map((l) => [l.slug, l.name]));
  return (
    <>
      <section className="hero">
        <div className="page">
          <h1>How safe are the most capable AI models?</h1>
          <p className="lede">
            We ask the same {perModel.length} questions of every model. So far {done} of {total} have even a partial answer.
            Each dot below is one claim, placed by where the evidence on it points.
          </p>
          <ModelLines entries={entries} asked={perModel.length} />
        </div>
      </section>
      <div className="page">
        <section>
          <div className="head"><h2>Recent incidents</h2><Link href="/incidents">All incidents</Link></div>
          <IncidentRows entries={events.slice(0, 4)} labNames={labNames} />
        </section>
        <section>
          <div className="head"><h2>What we ask of every model</h2><Link href="/questions">All questions</Link></div>
          <ul className="asks">
            {perModel.map((q) => {
              const n = entries.filter((e) => e.answers.some((x) => x.question === q.slug && x.coverage !== "open")).length;
              return (
                <li key={q.slug}>
                  <Link href={`/questions/${q.slug}`}>{q.question}</Link>
                  <span>{n === 0 ? "No answers yet" : `Some answer for ${n} of ${entries.length} models`}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
