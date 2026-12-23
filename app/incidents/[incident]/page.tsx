import Link from "next/link";
import { notFound } from "next/navigation";
import { Document } from "@/components/document";
import { Unavailable } from "@/components/parts";
import { incidents, labs, models, report } from "@/lib/tracker";
import { day, when } from "@/lib/words";

type Props = { params: Promise<{ incident: string }> };
export const generateStaticParams = async () => (await incidents()).map((e) => ({ incident: e.incident.slug }));
const find = async ({ params }: Props) => { const { incident } = await params; return (await incidents()).find((e) => e.incident.slug === incident); };
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.incident.title });

export default async function IncidentPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const { incident, severity } = entry;
  const [found, allLabs, allModels] = await Promise.all([report(incident), labs(), models()]);
  const url = incident.report?.url ?? null;
  return (
    <div className="page">
      <h1>{incident.title}</h1>
      <p className="lede">{incident.line}</p>
      <dl className="facts">
        <div><dt>When</dt><dd>{when(incident.occurred)}</dd></div>
        <div><dt>Lab</dt><dd>{incident.labs.map((l, i) => <span key={l}>{i > 0 ? ", " : ""}<Link href={`/labs/${l}`}>{allLabs.find((e) => e.lab.slug === l)?.lab.name ?? l}</Link></span>)}</dd></div>
        {incident.models.length > 0 ? <div><dt>Model</dt><dd>{incident.models.map((m, i) => <span key={m}>{i > 0 ? ", " : ""}<Link href={`/models/${m}`}>{allModels.find((e) => e.model.slug === m)?.model.name ?? m}</Link></span>)}</dd></div> : null}
        <div><dt>Severity</dt><dd><Link href={`/incidents#${severity.slug}`}>{severity.name}</Link></dd></div>
      </dl>
      {found?.ok ? (
        <>
          <Document report={found.report} url={url} />
          <p className="written">
            Written {day(found.report.written_at)} on <a href={url!}>Minerval</a>, where anyone can check it or dispute it.
            {found.report.fidelity === "incomplete" ? " Minerval judges this report incomplete." : null}
            {found.report.fidelity === "misleading" ? " Minerval judges this report misleading." : null}
          </p>
        </>
      ) : found ? <Unavailable what="The report on this incident" why={found.why} /> : null}
    </div>
  );
}
