import type { Metadata } from "next";
import Link from "next/link";
import { ModelLines, Unavailable } from "@/components/parts";
import { labs, labsView, models, questions } from "@/lib/tracker";

export const metadata: Metadata = { title: "Labs" };

export default async function Labs() {
  const [root, all, entries, asked] = await Promise.all([labsView(), labs(), models(), questions()]);
  const perModel = asked.questions.filter((q) => q.about === "model").length;
  return (
    <div className="page">
      <h1>Labs</h1>
      {!root.ok ? <Unavailable what="The list of labs" why={root.why} /> : null}
      {all.map(({ lab, view }) => (
        <section className="lab" key={lab.slug}>
          <h2><Link href={`/labs/${lab.slug}`}>{lab.name}</Link></h2>
          {view.ok ? <p className="say">{view.view.data.summary}</p> : <><p>{lab.about}</p><Unavailable what="What is known about this lab" why={view.why} /></>}
          <ModelLines entries={entries.filter((e) => e.lab.slug === lab.slug)} asked={perModel} showLab={false} />
        </section>
      ))}
    </div>
  );
}
