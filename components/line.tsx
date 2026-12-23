import { lanes, lean, place, shown, type Shown } from "@/lib/evidence";
import type { Answer } from "@/lib/types";
import { judgment, LEAN } from "@/lib/words";

interface Mark { item: Shown; at: number; href: string }

/** The claims of some answers that the graph puts a number on, each once. */
export function marks(answers: Answer[], href: (question: string) => string): Mark[] {
  const seen = new Set<string>();
  return answers.flatMap(({ question, evidence }) =>
    evidence.map(shown).flatMap((item) => {
      const at = place(item);
      if (at === null || seen.has(item.node.id)) return [];
      seen.add(item.node.id);
      return [{ item, at, href: href(question) }];
    })
  );
}

/** Claims on one line, from those that point to a problem to those that point to safety. */
export function Line({ marks, label, small = false }: { marks: Mark[]; label: string; small?: boolean }) {
  const lane = lanes(marks.map((m) => m.at), small ? 0.13 : 0.036);
  const rows = Math.max(1, ...lane.map((l) => l + 1));
  return (
    <div className={small ? "line small" : "line"} role="group" aria-label={label} style={{ "--rows": rows } as React.CSSProperties}>
      {marks.map(({ item, at, href }, i) => (
        <a
          key={item.node.id}
          href={href}
          className={`mark ${lean(item)}`}
          style={{ left: `${at * 100}%`, "--row": lane[i]! - (rows - 1) / 2 } as React.CSSProperties}
          aria-label={`${LEAN[lean(item)!]}. ${item.node.text} ${judgment(item.node)}.`}
        >
          <span className={`tip ${at < 0.33 ? "from-left" : at > 0.67 ? "from-right" : ""}`} aria-hidden="true">
            <b>{judgment(item.node)}</b> {item.node.text}
          </span>
        </a>
      ))}
    </div>
  );
}

export function LineKey() {
  return (
    <div className="line-key" aria-hidden="true">
      <span>Points to a problem</span><span>Unsettled</span><span>Points to safety</span>
    </div>
  );
}
