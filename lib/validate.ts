import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { Json, Schema } from "../minerval/schemas.ts";
import { SCHEMAS, type ViewKind } from "../minerval/plan.ts";

/** A place for a node, as it is when the view is read: the node filled in. */
const nodeShape = (kinds: Json): Schema => ({
  type: "object",
  required: ["id", "kind", "text", "state", "url", "status", "credence"],
  properties: {
    id: { type: "string" },
    // A node merged since may be of another kind, or have none left to say.
    kind: { enum: [...(Array.isArray(kinds) ? kinds : ["claim", "question", "quantity", "artifact"]), null] },
    text: { type: ["string", "null"] },
    state: { type: "string" },
    url: { type: "string" },
    status: { type: ["string", "null"] },
    credence: { type: ["number", "null"] },
  },
});

/** The schema a view was proposed with, as the schema of what a read returns. */
export function asRead(schema: Json): Json {
  if (Array.isArray(schema)) return schema.map(asRead);
  if (schema === null || typeof schema !== "object") return schema;
  if ("x-minerval-node" in schema) return nodeShape(schema["x-minerval-node"]!);
  return Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, asRead(v)]));
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats.default(ajv);
const checks = Object.fromEntries(
  Object.entries(SCHEMAS).map(([kind, schema]) => [kind, ajv.compile(asRead(schema) as object)])
) as unknown as Record<ViewKind, ReturnType<typeof ajv.compile>>;

/** What is wrong with a view's content, or nothing. */
export function problems(kind: ViewKind, data: unknown): string[] {
  const check = checks[kind];
  return check(data) ? [] : (check.errors ?? []).slice(0, 8).map((e) => `${e.instancePath || "/"} ${e.message}`);
}
