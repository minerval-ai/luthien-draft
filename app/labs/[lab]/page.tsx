import { notFound } from "next/navigation";
import { Answers, IncidentRows, ModelLines, Unavailable } from "@/components/parts";
import { incidents, inOrder, labs, models, questions } from "@/lib/tracker";

type Props = { params: Promise<{ lab: string }> };
export const generateStaticParams = async () => (await labs()).map((e) => ({ lab: e.lab.slug }));
const find = async ({ params }: Props) => { const { lab } = await params; return (await labs()).find((e) => e.lab.slug === lab); };
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.lab.name });

export default async function LabPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const { lab, view } = entry;
  const [asked, entries, events] = await Promise.all([questions(), models(), incidents()]);
  const involved = events.filter((e) => e.incident.labs.includes(lab.slug));
  return (
    <div className="page">
      <h1>{lab.name}</h1>
      <p className="lede">{view.ok ? view.view.data.summary : lab.about}</p>
      {!view.ok ? <Unavailable what="What is known about this lab" why={view.why} /> : null}
      <section>
        <h2>Models</h2>
        <ModelLines entries={entries.filter((e) => e.lab.slug === lab.slug)} asked={asked.questions.filter((q) => q.about === "model").length} showLab={false} />
      </section>
      <Answers rows={inOrder(asked, "lab", view.ok ? view.view.data.answers : [])} />
      {involved.length > 0 ? <section><h2>Incidents</h2><IncidentRows entries={involved} labNames={new Map([[lab.slug, lab.name]])} /></section> : null}
    </div>
  );
}
