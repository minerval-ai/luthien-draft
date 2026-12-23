import type { Metadata } from "next";
import { IncidentRows, Unavailable } from "@/components/parts";
import { incidents, incidentsView, labs, severityLists } from "@/lib/tracker";

export const metadata: Metadata = { title: "Incidents" };

export default async function Incidents() {
  const [root, lists, entries, all] = await Promise.all([incidentsView(), severityLists(), incidents(), labs()]);
  if (!root.ok) return <div className="page"><h1>Incidents</h1><Unavailable what="The list of incidents" why={root.why} /></div>;
  const labNames = new Map(all.map(({ lab }) => [lab.slug, lab.name]));
  return (
    <div className="page">
      <h1>Incidents</h1>
      <p className="lede">{root.view.data.counts}</p>
      {lists.map(({ severity, list }) => (
        <section className="area" id={severity.slug} key={severity.slug}>
          <h2>{severity.name}</h2>
          <p className="meaning">{severity.meaning}</p>
          {list.ok
            ? <IncidentRows showSeverity={false} labNames={labNames} entries={entries.filter((e) => e.severity.slug === severity.slug)} />
            : <Unavailable what="This list" why={list.why} />}
        </section>
      ))}
      {root.view.data.left_out.length > 0 ? (
        <section>
          <h2>Not counted</h2>
          <dl className="plain">{root.view.data.left_out.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.reason}</dd></div>)}</dl>
        </section>
      ) : null}
    </div>
  );
}
