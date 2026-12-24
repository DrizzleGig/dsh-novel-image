/**
 * Typert remote contract for the image sidebar.
 * Mirrored in client.js — keep both copies in sync.
 */

const scalar = (validate) => ({
  parse(value) {
    validate(value);
    return value;
  },
  safeParse(value) {
    try {
      validate(value);
      return { success: true, data: value };
    } catch (error) {
      return { success: false, error };
    }
  },
});

const sessionIdSchema = scalar((value) => {
  if (typeof value !== "string" || value.length === 0) throw new Error("sessionId must be a non-empty string");
});
const jsonObjectSchema = scalar((value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("options must be a JSON object");
});
const resultSchema = scalar((value) => {
  if (value === null || typeof value !== "object") throw new Error("result must be a JSON object");
});

const codec = (typeSymbol, schema) => ({ mode: "strict", typeSymbol, create: () => schema });
const param = (name, schema) => ({ name, wire: name, source: "json", codec: codec(name, schema) });
const invocation = (method, params) => ({
  id: `dsh-novel-image#imagePanel/${method}`,
  namespace: "imagePanel",
  service: "imagePanel",
  method,
  invocation: { kind: "direct" },
  parameters: [param("sessionId", sessionIdSchema), ...params],
  result: codec("ImageResult", resultSchema),
});

export const DESCRIPTORS = [
  invocation("status", []),
  invocation("importText", [param("options", jsonObjectSchema)]),
  invocation("chapterMap", [param("options", jsonObjectSchema)]),
  invocation("reviewIdentity", [param("options", jsonObjectSchema)]),
  invocation("storyboard", [param("options", jsonObjectSchema)]),
  invocation("openPack", [param("options", jsonObjectSchema)]),
  invocation("versions", [param("options", jsonObjectSchema)]),
  invocation("getWork", [param("options", jsonObjectSchema)]),
  invocation("extractCanon", [param("options", jsonObjectSchema)]),
  invocation("getCanon", [param("options", jsonObjectSchema)]),
  invocation("updateAnchor", [param("options", jsonObjectSchema)]),
  invocation("compile", [param("options", jsonObjectSchema)]),
  invocation("exportPack", [param("options", jsonObjectSchema)]),
  invocation("importDraft", [param("options", jsonObjectSchema)]),
  invocation("critiqueDraft", [param("options", jsonObjectSchema)]),
  invocation("reviseDraft", [param("options", jsonObjectSchema)]),
  invocation("listAssets", [param("options", jsonObjectSchema)]),
  invocation("importAsset", [param("options", jsonObjectSchema)]),
  invocation("setAssetReference", [param("options", jsonObjectSchema)]),
  invocation("getAssetImage", [param("options", jsonObjectSchema)]),
  invocation("listCritiques", [param("options", jsonObjectSchema)]),
  invocation("compareCritiques", [param("options", jsonObjectSchema)]),
  invocation("analyzeStyle", [param("options", jsonObjectSchema)]),
  invocation("listStyles", [param("options", jsonObjectSchema)]),
  invocation("searchReferences", [param("options", jsonObjectSchema)]),
  invocation("coverPlan", [param("options", jsonObjectSchema)]),
  invocation("addVariant", [param("options", jsonObjectSchema)]),
  invocation("removeVariant", [param("options", jsonObjectSchema)]),
  invocation("listProviders", []),
  invocation("saveProvider", [param("options", jsonObjectSchema)]),
  invocation("submitJob", [param("options", jsonObjectSchema)]),
  invocation("getJob", [param("options", jsonObjectSchema)]),
  invocation("listJobs", [param("options", jsonObjectSchema)]),
  invocation("cancelJob", [param("options", jsonObjectSchema)]),
  invocation("retryJob", [param("options", jsonObjectSchema)]),
  invocation("testProvider", [param("options", jsonObjectSchema)]),
  invocation("incrementalPlan", [param("options", jsonObjectSchema)]),
  invocation("applyIncremental", [param("options", jsonObjectSchema)]),
  invocation("saveWorkflow", [param("options", jsonObjectSchema)]),
  invocation("listWorkflows", []),
  invocation("listProfiles", []),
  invocation("platformPresets", []),
];
