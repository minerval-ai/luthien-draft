import Link from "next/link";
import { notFound } from "next/navigation";
import { EvidenceList, NodeLink, Unavailable } from "@/components/parts";
import { incidents, labs, models, report } from "@/lib/tracker";
import { day, judgment, when } from "@/lib/words";

type Props = { params: Promise<{ incident: string }> };
export const generateStaticParams = async () => (await incidents()).map((e) => ({ incident: e.incident.slug }));
const find = async ({ params }: Props) => { const { incident } = await params; return (await incidents()).find((e) => e.incident.slug === incident); };
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.incident.title });

export default async function IncidentPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const { incident, severity } = entry;
  const [found, allLabs, allModels] = await Promise.all([report(incident), labs(), models()]);
  const r = found.ok ? found.view.data : null;
  return (
    <div className="page">
      <h1>{incident.title}</h1>
      <p className="lede">{r?.summary ?? incident.line}</p>
      <dl className="facts">
        <div><dt>When</dt><dd>{when(incident.occurred)}</dd></div>
        {r?.disclosed ? <div><dt>Made public</dt><dd>{day(r.disclosed)}</dd></div> : null}
        <div><dt>Lab</dt><dd>{incident.labs.map((l, i) => <span key={l}>{i > 0 ? ", " : ""}<Link href={`/labs/${l}`}>{allLabs.find((e) => e.lab.slug === l)?.lab.name ?? l}</Link></span>)}</dd></div>
        {incident.models.length > 0 ? <div><dt>Model</dt><dd>{incident.models.map((m, i) => <span key={m}>{i > 0 ? ", " : ""}<Link href={`/models/${m}`}>{allModels.find((e) => e.model.slug === m)?.model.name ?? m}</Link></span>)}</dd></div> : null}
        <div className="long"><dt>Severity</dt><dd><Link href={`/incidents#${severity.slug}`}>{severity.name}</Link>{r ? `. ${r.severity_reason}` : null}</dd></div>
      </dl>
      {r && r.severity !== severity.slug ? <p className="unavailable">The report&rsquo;s own evidence puts this at another level, and the lists have not caught up.</p> : null}
      {!found.ok ? <Unavailable what="The report on this incident" why={found.why} /> : null}
      {r ? (
        <>
          <section className="area">
            <h2>What is known</h2>
            {r.findings.map((f) => (
              <article className="answer" key={f.heading}>
                <header><h3>{f.heading}</h3></header>
                <div><p className="say">{f.text}</p><EvidenceList evidence={f.evidence} /></div>
              </article>
            ))}
          </section>
          <section>
            <h2>Timeline</h2>
            <ol className="timeline">
              {r.timeline.map((t, i) => (
                <li key={i}><p className="date">{day(t.date)}</p><div><p>{t.event}</p>{t.node ? <p className="judged"><NodeLink node={t.node} /> <b>{judgment(t.node)}</b></p> : null}</div></li>
              ))}
            </ol>
          </section>
          {r.unknown.length > 0 ? (
            <section><h2>What is not known</h2><ul className="unknown">{r.unknown.map((u) => <li key={u.text}>{u.text}{u.node ? <p className="judged"><NodeLink node={u.node} /> <b>{judgment(u.node)}</b></p> : null}</li>)}</ul></section>
          ) : null}
          {r.response.length > 0 ? <section><h2>Response</h2><dl className="plain">{r.response.map((x) => <div key={x.who + x.action}><dt>{x.who}</dt><dd>{x.action}</dd></div>)}</dl></section> : null}
          {r.sources.length > 0 ? <section><h2>Sources</h2><ul className="sources">{r.sources.map((s) => <li key={s.url}><a href={s.url}>{s.title}</a> {s.publisher}</li>)}</ul></section> : null}
        </>
      ) : null}
    </div>
  );
}
