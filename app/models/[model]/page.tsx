import { notFound } from "next/navigation";
import { Line, LineKey, marks } from "@/components/line";
import { Answers, IncidentRows, ModelMeta, Unavailable } from "@/components/parts";
import { incidents, inOrder, labs, models, questions } from "@/lib/tracker";

type Props = { params: Promise<{ model: string }> };
export const generateStaticParams = async () => (await models()).map((e) => ({ model: e.model.slug }));
const find = async ({ params }: Props) => { const { model } = await params; return (await models()).find((e) => e.model.slug === model); };
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.model.name });

export default async function ModelPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const { model, answers, summary, view } = entry;
  const [asked, events, all] = await Promise.all([questions(), incidents(), labs()]);
  const on = marks(answers, (q) => `#${q}`);
  const involved = events.filter((e) => e.incident.models.includes(model.slug));
  return (
    <div className="page">
      <h1>{model.name}</h1>
      <ModelMeta entry={entry} />
      <p className="lede">{summary ?? model.why}</p>
      {!view.ok ? <Unavailable what="What is known about this lab's models" why={view.why} /> : null}
      {on.length > 0 ? <div className="own-line"><LineKey /><Line marks={on} label={`Claims about ${model.name}`} /></div> : null}
      {involved.length > 0 ? (
        <section><h2>Incidents</h2><IncidentRows entries={involved} labNames={new Map(all.map(({ lab }) => [lab.slug, lab.name]))} /></section>
      ) : null}
      <Answers rows={inOrder(asked, "model", answers)} />
    </div>
  );
}
