import Link from "next/link";
export default function NotFound() {
  return <div className="page"><h1>Page not found</h1><p className="lede">It may have been renamed. Try <Link href="/models">the models</Link> or <Link href="/incidents">the incidents</Link>.</p></div>;
}
