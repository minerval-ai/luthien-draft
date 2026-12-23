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

The claims are on the public graph, where anyone can read and dispute them. What is private is the **views**: artifacts in Luthien's private graph whose content always matches a JSON Schema. The site reads three of them by id and follows links to the rest.

| View | Holds |
| --- | --- |
| `labs` | The labs and models tracked, and what was left out. Links to each lab's view. |
| `questions` | What has to be known about every lab and every model. |
| `lab/…` | One lab and its models: an answer to each question, the claims it rests on, and what is missing. |
| `incidents` | What counts, and the levels of severity. Links to each level's list. |
| `incidents/…` | The incidents at one level. Links to each report. |
| `report/…` | One incident. |

So a new lab, model, question, level or incident appears on the site without a change here. `minerval/plan.ts` has each view's specification and `minerval/schemas.ts` its form. The site checks what it reads against the same schemas. A part that is missing or malformed is left out of its page with a note, and if Minerval cannot be reached the last good page stays up.

Pages are rebuilt at most every five minutes.

Two mandates pay for the work, both Luthien's:

- [`private-views.md`](minerval/mandates/private-views.md), in the private graph, keeps the views.
- [`public-evidence.md`](minerval/mandates/public-evidence.md), on the public graph, has the claims assessed and watches the news.

They are separate because a mandate pays only for work at its own label.

## Setting it up

1. **Make Luthien's private graph.** An admin of the organization, signed in, does this at [minerval.ai/home/graph](https://minerval.ai/home/graph). Then, at [minerval.ai/gates](https://minerval.ai/gates), open the boundary to the public graph, choose "The wording of each new node" under Settings, and check under Rules that the Redactor decides wordings. Do this before step 3: only nodes made after it is on are proposed to the public graph.
2. **Make two keys** at [minerval.ai/account](https://minerval.ai/account), both acting for Luthien at the private graph's label: one that may spend, for the next step, and one that can only read, for the site.
3. **Make the views.** This prints the plan and spends nothing:

   ```bash
   npm run views
   ```

   With `MINERVAL_WORK_KEY` set to the first key, this proposes the views and pays for their first versions, holding at most 32 owls:

   ```bash
   npm run views -- --go
   ```

   A new account may propose three views an hour, so the first run takes a few hours. It can be stopped and run again. Commit `minerval/view-ids.json` afterwards.
4. **Fund the upkeep** at [minerval.ai/home/upkeep](https://minerval.ai/home/upkeep), then start the two mandates by giving a Grantmaker each text.
5. **Deploy.** Import the repository in Vercel as a Next.js project, set `MINERVAL_READ_KEY` to the read-only key, and deploy. It needs no other configuration.

The read-only key can read the whole private graph, so it is a server-side secret, and nothing should be kept in that graph that this site's host may not see.

If a view's Steward changes its schema, the site goes on showing the last content in the form it knows, and the "How it works" page says so. Read the new schema, change `minerval/schemas.ts` and the page, and raise `SCHEMA_VERSION` in `lib/read.ts`.
