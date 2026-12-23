// Puts every page of the running site in one HTML file that needs no server,
// for showing the design to someone.
//
//   npm run build && npm start        in one terminal
//   npm run render -- site.html       in another
import { readFile, writeFile } from "node:fs/promises";

const BASE = process.env.SITE ?? "http://localhost:3000";
const out = process.argv[2] ?? "site.html";

const pageId = (path: string) => (path === "/" ? "home" : path.slice(1).replace(/\//g, "-"));
const place = (path: string, hash: string | undefined) => `#${pageId(path)}${hash ? `--${hash}` : ""}`;

const pages = new Map<string, { title: string; main: string }>();
let header = "", draft = "", footer = "";
const waiting = ["/"];
for (let path; (path = waiting.shift()) !== undefined; ) {
  if (pages.has(path)) continue;
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const html = (await res.text()).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const cut = (re: RegExp) => html.match(re)?.[0] ?? "";
  const from = path;
  const links = (s: string) =>
    s.replace(/href="(\/[^"#]*)?(?:#([^"]*))?"/g, (_, to: string | undefined, hash: string | undefined) => {
      if (to) waiting.push(to);
      return `href="${place(to ?? from, hash)}"`;
    });
  if (path === "/") {
    header = links(cut(/<header class="site">[\s\S]*?<\/header>/));
    draft = cut(/<p class="draft">[\s\S]*?<\/p>/);
    footer = cut(/<footer class="site">[\s\S]*?<\/footer>/);
  }
  const main = cut(/<main[\s\S]*<\/main>/).replace(/^<main[^>]*>|<\/main>$/g, "").replace(/ id="([^"]+)"/g, (_, id) => ` id="${pageId(from)}--${id}"`);
  pages.set(path, { title: cut(/<title>[^<]*/).slice(7), main: links(main) });
}

const font = async (family: string, file: string) =>
  `@font-face{font-family:"${family}";font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,${(await readFile(new URL(`../node_modules/@fontsource-variable/${file}`, import.meta.url))).toString("base64")}) format("woff2")}`;
const logo = `data:image/svg+xml;base64,${(await readFile(new URL("../public/luthien.svg", import.meta.url))).toString("base64")}`;
header = header.replace("/luthien.svg", logo);
const css = [
  await font("Atkinson Hyperlegible Next Variable", "atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2"),
  await font("Funnel Display Variable", "funnel-display/files/funnel-display-latin-wght-normal.woff2"),
  await font("Newsreader Variable", "newsreader/files/newsreader-latin-wght-normal.woff2"),
  await readFile(new URL("../app/site.css", import.meta.url), "utf8"),
  ".js main > div[hidden]{display:none}",
].join("\n");

const router = `
document.documentElement.classList.add("js");
const pages=[...document.querySelectorAll("main > div")];
function show(){
  const hash=decodeURIComponent(location.hash.slice(1)), page=hash.split("--")[0];
  const on=pages.find(p=>p.id===page)||pages[0];
  pages.forEach(p=>{p.hidden=p!==on});
  document.title=on.dataset.title;
  const target=hash.includes("--")&&document.getElementById(hash);
  if(target)target.scrollIntoView();else scrollTo(0,0);
}
addEventListener("hashchange",show);show();`;

await writeFile(out, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Luthien AI Safety Tracker prototype</title>
<meta name="claude:search" content="Every page of a proposed website tracking AI safety claims by lab and model, and AI incidents, with sample content from Minerval">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${css}</style>
</head>
<body>
${header}
${draft}
<main>
${[...pages].map(([path, p]) => `<div id="${pageId(path)}" data-title="${p.title}">${p.main}</div>`).join("\n")}
</main>
${footer}
<script>${router}</script>
</body>
</html>
`);
console.log(`${pages.size} pages in ${out}.`);
