import type { Metadata } from "next";
import Link from "next/link";
import { ModelLines, NothingYet, Unavailable } from "@/components/parts";
import { labs, labsView, models } from "@/lib/tracker";

export const metadata: Metadata = { title: "Labs" };

export default async function Labs() {
  const [root, all, entries] = await Promise.all([labsView(), labs(), models()]);
  return (
    <div className="page">
      <h1>Labs</h1>
      {!root.ok ? <Unavailable what="The list of labs" why={root.why} /> : null}
      {all.map(({ lab, view }) => view.ok && (
        <section className="lab" key={lab.slug}>
          <h2><Link href={`/labs/${lab.slug}`}>{lab.name}</Link></h2>
          <p className="say">{view.view.data.summary}</p>
          <ModelLines entries={entries.filter((e) => e.lab.slug === lab.slug)} showLab={false} />
        </section>
      ))}
      <NothingYet what="Nothing written yet:" items={all.filter((e) => !e.view.ok).map(({ lab }) => ({ name: lab.name, href: `/labs/${lab.slug}` }))} />
    </div>
  );
}
