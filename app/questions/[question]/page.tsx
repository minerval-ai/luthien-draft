import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerBlock, NothingYet } from "@/components/parts";
import { labs, models, questions } from "@/lib/tracker";
import type { Answer } from "@/lib/types";

type Props = { params: Promise<{ question: string }> };
export const generateStaticParams = async () => (await questions()).questions.map((q) => ({ question: q.slug }));
const find = async ({ params }: Props) => { const { question } = await params; return (await questions()).questions.find((q) => q.slug === question); };
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.label });

export default async function QuestionPage(props: Props) {
  const q = await find(props);
  if (!q) notFound();
  const subjects = q.about === "model"
    ? (await models()).map((e) => ({ slug: e.model.slug, name: e.model.name, href: `/models/${e.model.slug}`, by: e.lab.name, answers: e.answers }))
    : (await labs()).map((e) => ({ slug: e.lab.slug, name: e.lab.name, href: `/labs/${e.lab.slug}`, by: undefined, answers: e.view.ok ? e.view.view.data.answers : [] }));
  const about = (s: { answers: Answer[] }) => s.answers.find((x) => x.question === q.slug);
  return (
    <div className="page">
      <h1>{q.label}</h1>
      <p className="lede">{q.question}</p>
      <p className="why">{q.why}</p>
      <p className="missing"><b>What would settle it:</b> {q.good_evidence}</p>
      <section className="area">
        {subjects.map((s) => { const answer = about(s); return answer && (
          <AnswerBlock key={s.slug} id={s.slug} sub={s.by} answer={answer}
            heading={<Link href={`${s.href}#${q.slug}`}>{s.name}</Link>} />
        ); })}
        <NothingYet what="Nothing written yet:" items={subjects.filter((s) => !about(s))} />
      </section>
    </div>
  );
}
