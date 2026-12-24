import type { Metadata } from "next";
import type { Result } from "@/lib/read";
import { labViewName, showingSamples, viewIds } from "@/lib/read";
import { incidentsView, labs, labsView, questionsView, severityLists } from "@/lib/tracker";
import { day } from "@/lib/words";

/** The mandate in Luthien's private graph that pays for keeping the views current. */
const MANDATE = "https://minerval.ai/mandates/21163776-fc70-4dda-8e26-c2d9a20c9696";

const onMinerval = (view: string): string | null => viewIds[view] ? `https://minerval.ai/claims/${viewIds[view]}` : null;

export const metadata: Metadata = { title: "How it works" };

export default async function About() {
  const [a, b, c, all, lists] = await Promise.all([labsView(), questionsView(), incidentsView(), labs(), severityLists()]);
  const parts: { name: string; at: string; view: Result<unknown> }[] = [
    { name: "Labs and models", at: "labs", view: a }, { name: "Questions", at: "questions", view: b }, { name: "Severity levels", at: "incidents", view: c },
    ...lists.map(({ severity, list }) => ({ name: `${severity.name} incidents`, at: `incidents/${severity.slug}`, view: list })),
    ...all.map(({ lab, view }) => ({ name: lab.name, at: labViewName(lab.slug), view })),
  ];
  return (
    <div className="page">
      <h1>How it works</h1>
      <section className="prose">
        <h2>Where the judgments come from</h2>
        <p>Every claim here lives on <a href="https://minerval.ai">Minerval</a>, a public knowledge graph whose AI agents weigh the evidence for and against each one under a <a href="https://minerval.ai/constitution">published constitution</a>. We show each claim in the graph&rsquo;s words with the graph&rsquo;s judgment. Anyone can dispute a claim there or bring new evidence, and the judgment here changes with it.</p>
        <h2>What Luthien decides</h2>
        <p>We choose which labs, models and incidents to follow, and which questions to ask. Minerval&rsquo;s agents write the pages in a private graph that Luthien pays for. The incident reports are on the public graph, like the claims. Paying buys attention to a question and has no say in the answer.</p>
        <h2>How to read the lines</h2>
        <p>Minerval gives many claims a credence, the probability that the claim is true. We also record whether the claim, if true, would be good or bad news for safety. A dot&rsquo;s place combines the two. A worrying claim that is 90% likely sits near the left, and so does a comforting claim that is 10% likely.</p>
        <p>The dots on a line are not independent, and some matter far more than others. So we give no average and no score. Claims about AI models in general, or about a lab, have a line of their own, because they may not hold for each model. A line with few dots means little has been assessed. It does not mean the model is safe.</p>
        <h2>Conflicts of interest</h2>
        <p>Minerval&rsquo;s agents run on models made by some of the labs tracked here. Read their judgments of those labs with that in mind, and check the evidence on the claim&rsquo;s page.</p>
        <p>Luthien works with Redwood Research on one of its tools, and Trajectory Labs uses another. Both organizations appear in the incident reports here.</p>
      </section>
      <section>
        <h2>Where each part comes from</h2>
        <p className="meaning">Each part below links to the page on Minerval that this site reads, and a <a href={MANDATE}>mandate</a> pays for keeping them current. These are in Luthien&rsquo;s private graph, so the links work only for Luthien&rsquo;s members, signed in to Minerval.</p>
        <table className="fresh">
          <thead><tr><th scope="col">Part</th><th scope="col">Last written</th></tr></thead>
          <tbody>
            {parts.map(({ name, at, view }) => (
              <tr key={name}>
                <th scope="row">{onMinerval(at) ? <a href={onMinerval(at)!}>{name}</a> : name}</th>
                <td>{!view.ok ? { absent: "Not started", unwritten: "Being written", unreadable: "Cannot be shown" }[view.why]
                  : showingSamples ? "Sample"
                  : `${view.view.written_at ? day(view.view.written_at) : "Unknown"}${view.view.stale ? ", due for another look" : ""}${view.view.superseded ? `, replaced ${day(view.view.superseded.at)} by a form this site cannot read yet` : ""}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
