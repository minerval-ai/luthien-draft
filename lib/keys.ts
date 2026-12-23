/** The keys in MINERVAL_VIEW_KEYS, by the name each view has in minerval/view-ids.json. A name with nothing after it has no key yet. */
export function viewKeys(setting: string | undefined): Map<string, string> {
  return new Map(
    (setting ?? "").split(/[\s,]+/).filter(Boolean).map((entry) => {
      const at = entry.indexOf("=");
      // The entry may be a bare key, so it is not repeated here.
      if (at < 1) throw new Error("MINERVAL_VIEW_KEYS takes entries of the form name=key, such as labs=…, one for each view.");
      return [entry.slice(0, at), entry.slice(at + 1)] as const;
    }).filter(([, key]) => key !== "")
  );
}
