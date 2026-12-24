import "server-only";
import { cache } from "react";
import { addPage, hrefOf, type SitePages } from "./links.ts";
import { labViewName, viewIds } from "./read.ts";
import { incidents, incidentsView, labsView } from "./tracker.ts";
import type { GraphNode } from "./types.ts";

/** The page of each Minerval node that has one here: Luthien's views, by their names, and the incident reports, as the severity lists link them. */
export const sitePages = cache(async (): Promise<SitePages> => {
  const [labs, levels, events] = await Promise.all([labsView(), incidentsView(), incidents()]);
  const pages = new Map<string, string>();
  const byName = (name: string, path: string) => { const id = viewIds[name]; if (id) pages.set(id, path); };
  for (const name of ["labs", "questions", "incidents"]) byName(name, `/${name}`);
  for (const { slug, view } of labs.ok ? labs.view.data.labs : []) {
    byName(labViewName(slug), `/labs/${slug}`);
    addPage(pages, view, `/labs/${slug}`);
  }
  for (const { slug, list } of levels.ok ? levels.view.data.severities : []) {
    byName(`incidents/${slug}`, `/incidents#${slug}`);
    addPage(pages, list, `/incidents#${slug}`);
  }
  for (const { incident } of events) addPage(pages, incident.report, `/incidents/${incident.slug}`);
  return pages;
});

/** Where a link to a node goes from this site: its page here, else its page on Minerval, else nowhere. */
export const nodeHref = async (node: GraphNode): Promise<string | null> => hrefOf(await sitePages(), node);
