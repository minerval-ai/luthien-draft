import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { parts } from "@/lib/document";
import { hrefIn } from "@/lib/links";
import { sitePages } from "@/lib/pages";
import type { Report } from "@/lib/types";
import { SiteLink, NodeList } from "./parts";

/** Figures Minerval draws and this site does not. */
const DRAWN_THERE = /^language-(?:chart|mermaid)/;

/** A document from the public graph, with its links going to this site's pages where it has them. */
export async function Document({ report, url }: { report: Report; url: string | null }) {
  const pages = await sitePages();
  const components: Components = {
    a: ({ href, children }) => <SiteLink href={href ? hrefIn(href, pages, report.nodes) : null}>{children}</SiteLink>,
    pre: ({ node, children }) => {
      const code = node?.children[0];
      if (code?.type !== "element") return <pre>{children}</pre>;
      const language = String([code.properties.className ?? ""].flat()[0] ?? "");
      const [first] = code.children;
      if (language === "language-svg" && first?.type === "text") {
        // As an image, so that nothing in the drawing can run.
        return <img className="figure" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(first.value)}`} alt={(code.data as { meta?: string } | undefined)?.meta ?? "Figure"} />;
      }
      if (DRAWN_THERE.test(language)) return <p className="missing">{url ? <a href={url}>See the figure on Minerval</a> : "A figure is left out here."}</p>;
      return <pre>{children}</pre>;
    },
  };
  return (
    <div className="document">
      {parts(report.body, report.nodes).map((part, i) =>
        "markdown" in part
          ? <Markdown key={i} remarkPlugins={[remarkGfm]} components={components}>{part.markdown}</Markdown>
          : <NodeList key={i} nodes={part.nodes.flatMap((id) => report.nodes.get(id) ?? [])} />
      )}
    </div>
  );
}
