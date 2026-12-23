import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/funnel-display";
import "@fontsource-variable/newsreader";
import "./site.css";
import { samplesTakenAt, showingSamples } from "@/lib/read";
import { day } from "@/lib/words";

export const metadata: Metadata = {
  title: { default: "Luthien AI Safety Tracker", template: "%s | Luthien AI Safety Tracker" },
  description: "What is known about the safety of each frontier AI lab and model, claim by claim, and how sure anyone can be.",
};

/** How long a page is served before it is built again from the views, in seconds. */
export const revalidate = 300;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site">
          <Link className="name" href="/"><img src="/luthien.svg" alt="Luthien" /> AI Safety Tracker</Link>
          <nav aria-label="Site">
            <Link href="/models">Models</Link>
            <Link href="/labs">Labs</Link>
            <Link href="/questions">Questions</Link>
            <Link href="/incidents">Incidents</Link>
            <Link href="/about">How it works</Link>
          </nav>
        </header>
        {showingSamples ? (
          <p className="draft">
            Prototype. The claims and judgments are real, read from Minerval on {day(samplesTakenAt)}. The summaries, the choice of claims and the severity levels are drafts that no one has assessed.
          </p>
        ) : null}
        <main id="main">{children}</main>
        <footer className="site">
          <p>Claims are assessed on <a href="https://minerval.ai">Minerval</a>, a public knowledge graph. Follow any claim there to see its evidence or dispute it.</p>
        </footer>
      </body>
    </html>
  );
}
