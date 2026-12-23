# Luthien AI Safety Tracker

A prototype website that shows what is known about the safety of each frontier AI lab and model, and the incidents involving them. Its content is written and kept up to date by [Minerval](https://minerval.ai)'s agents. This repository holds the layout, and the form the content has to take.

Until the views below exist, the site shows `samples/filled.json`: real claims with their real judgments from the public graph, arranged under summaries and severity levels drafted for the prototype. Every page says so.

## Running it

Node 22.18 or later.

```bash
npm install
```

```bash
npm run dev
```

`npm test` checks the samples against the schemas, and `npm run typecheck` the code. `npm run samples` reads the samples' claims from the public graph again. `npm run render` puts every page of the running site in one HTML file, to show the design without a server.

## How it works

The claims and the incident reports are on the public graph, where anyone can read and dispute them. What is private is ten **views**: artifacts in Luthien's private graph whose content always matches a JSON Schema.

| View | Holds |
| --- | --- |
| `labs` | The labs and models tracked, and what was left out. |
| `questions` | What has to be known about every lab and every model. |
| `lab/…` | One lab and its models: an answer to each question, the claims it rests on, and what is missing. |
| `incidents` | What counts as an incident, and the levels of severity. |
| `incidents/…` | The incidents at one level: when, which lab and models, and a link to the public report. |

An incident report is an ordinary artifact on the public graph, a document with links to its claims. The site reads it with no key. An incident whose report the public graph does not have still has its page, with what its severity list says of it.

There is no database and nothing to run besides the site. `minerval/plan.ts` has each view's specification, `minerval/schemas.ts` its form, and `minerval/view-ids.json` its id. The site checks what it reads against the same schemas. A part that is missing or malformed is left out of its page with a note, and if Minerval cannot be reached the last good page stays up.

A new model, question or incident appears on the site without a change here. A new lab or severity level is listed at once, and its own view is shown once the view is in `minerval/plan.ts` and `minerval/view-ids.json` and has a key.

**Links.** Every link to a Minerval node, in a view or inside a report, goes through `lib/links.ts`. If the node has a page on this site, the link goes there. Otherwise it goes to the node's page on Minerval. A private node with no page here is shown as plain text. `lib/pages.ts` builds the list of pages from the views, and finds a merged node by its old id or its new one. To give another kind of node a page here, add it to that list.

Pages are rebuilt at most every five minutes.

Two mandates pay for the work, both Luthien's:

- [`private-views.md`](minerval/mandates/private-views.md), in the private graph, keeps the views.
- [`public-evidence.md`](minerval/mandates/public-evidence.md), on the public graph, has the claims assessed and watches the news.

The first mandate's agents can also propose claims and reports on the public graph and pay for work there, once the graph's settings let them (step 1).

## Setting it up

1. **Make Luthien's private graph.** An admin of the organization, signed in, does this at [minerval.ai/home/graph](https://minerval.ai/home/graph). Then, at [minerval.ai/gates](https://minerval.ai/gates), open the boundary to the public graph and, under Settings, let the graph's agents act on the public graph.
2. **Make a key that may spend** at [minerval.ai/account](https://minerval.ai/account), acting for Luthien at the private graph's label. It is for the next step only.
3. **Make the views.** This prints the plan and spends nothing:

   ```bash
   npm run views
   ```

   With `MINERVAL_WORK_KEY` set to the first key, this proposes the views and pays for their first versions, holding at most 20 owls:

   ```bash
   npm run views -- --go
   ```

   A new account may propose three views an hour, so the first run takes a few hours. It can be stopped and run again. It ends with a link to make a key for each view. Commit `minerval/view-ids.json` afterwards.
4. **Fund the upkeep** at [minerval.ai/home/upkeep](https://minerval.ai/home/upkeep), then start the two mandates by giving a Grantmaker each text.
5. **Make a key for each view**, from the links step 3 printed. Each must act for Luthien at the private graph's label. A key made this way reads one view and nothing else in the graph.
6. **Deploy.** Import the repository in Vercel as a Next.js project, set `MINERVAL_VIEW_KEYS` to the keys, one `name=key` on each line as `.env.example` shows, and deploy. It needs no other configuration.

The keys are used only on the server and never reach a visitor's browser. The site shows everything in these views, so nothing belongs in them that the public should not see.

If a view's Steward changes its schema, the site goes on showing the last content in the form it knows, and the "How it works" page says so. Read the new schema, change `minerval/schemas.ts` and the page, and raise `SCHEMA_VERSION` in `lib/read.ts`.
