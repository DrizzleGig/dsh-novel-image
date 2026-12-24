import { fail } from "./core/errors.mjs";

export const SCHEMA_VERSION = 1;

export const ANCHOR_KINDS = Object.freeze([
  "face",
  "hair",
  "eyes",
  "body",
  "skin",
  "clothing",
  "prop",
  "mark",
  "action",
  "color",
  "other",
]);

export const ANCHOR_STATUS = Object.freeze(["draft", "confirmed", "locked", "rejected"]);
export const ANCHOR_SOURCES = Object.freeze(["text", "character-card", "user", "reference-image"]);
export const TASKS = Object.freeze(["cover", "portrait", "scene", "sheet"]);
export const DIALECTS = Object.freeze(["natural", "tags", "midjourney", "comfyui", "generic"]);

/** @param {unknown} value */
export function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

/** @param {unknown} value @param {number} fallback */
export function asNumber(value, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** @param {unknown} value @param {number} fallback */
export function clamp01(value, fallback = 0) {
  const number = asNumber(value, fallback);
  return Math.max(0, Math.min(1, number));
}

/** @param {unknown} value */
export function asArray(value) {
  return Array.isArray(value) ? value : [];
}

/**
 * @param {any} raw
 * @param {{ chapterId?: string; chapterIndex?: number; quote?: string }} [fallback]
 */
export function normalizeEvidence(raw, fallback = {}) {
  const quote = asString(raw?.quote, fallback.quote ?? "").trim();
  if (!quote) return null;
  return {
    chapterId: asString(raw?.chapterId, fallback.chapterId ?? ""),
    chapterIndex: Math.max(1, Math.trunc(asNumber(raw?.chapterIndex, fallback.chapterIndex ?? 1))),
    quote: quote.slice(0, 500),
    ...(raw?.unresolved ? { unresolved: true } : {}),
    note: asString(raw?.note, ""),
  };
}

/**
 * @param {any} raw
 * @param {{ anchorId?: string }} [fallback]
 */
export function normalizeAnchor(raw, fallback = {}) {
  const kind = ANCHOR_KINDS.includes(raw?.kind) ? raw.kind : "other";
  const status = ANCHOR_STATUS.includes(raw?.status) ? raw.status : "draft";
  const source = ANCHOR_SOURCES.includes(raw?.source) ? raw.source : "text";
  const value = asString(raw?.value, "").trim();
  if (!value) fail("bad-anchor", "视觉锚点缺少 value");
  const evidence = asArray(raw?.evidence)
    .map((item) => normalizeEvidence(item))
    .filter(Boolean)
    .slice(0, 12);
  return {
    anchorId: asString(raw?.anchorId, fallback.anchorId ?? ""),
    kind,
    value: value.slice(0, 120),
    evidence,
    confidence: clamp01(raw?.confidence, evidence.length ? 0.6 : 0.2),
    status,
    source,
    ...(raw?.fromChapter ? { fromChapter: Math.max(1, Math.trunc(asNumber(raw.fromChapter, 1))) } : {}),
    ...(raw?.toChapter ? { toChapter: Math.max(1, Math.trunc(asNumber(raw.toChapter, 1))) } : {}),
    ...(raw?.note ? { note: asString(raw.note, "").slice(0, 200) } : {}),
  };
}

/**
 * @param {any} raw
 * @param {{ variantId?: string }} [fallback]
 */
export function normalizeVariant(raw, fallback = {}) {
  const label = asString(raw?.label, "").trim();
  if (!label) fail("bad-variant", "变体缺少 label");
  const fromChapter = Math.max(1, Math.trunc(asNumber(raw?.fromChapter, 1)));
  const toChapter = Math.max(1, Math.trunc(asNumber(raw?.toChapter, 9999)));
  if (fromChapter > toChapter) fail("bad-variant", "变体章节范围反向：fromChapter 不能大于 toChapter");
  return {
    variantId: asString(raw?.variantId, fallback.variantId ?? ""),
    label: label.slice(0, 60),
    fromChapter,
    toChapter,
    reason: asString(raw?.reason, "").slice(0, 200),
    inherits: "base",
    anchors: asArray(raw?.anchors).map((item) => normalizeAnchor(item)).slice(0, 80),
  };
}

/**
 * @param {any} raw
 * @param {{ characterId?: string }} [fallback]
 */
export function normalizeCharacter(raw, fallback = {}) {
  const name = asString(raw?.name, "").trim();
  if (!name) fail("bad-character", "角色缺少 name");
  return {
    characterId: asString(raw?.characterId, fallback.characterId ?? ""),
    name: name.slice(0, 60),
    aliases: asArray(raw?.aliases).map((item) => asString(item, "").trim()).filter(Boolean).slice(0, 20),
    role: asString(raw?.role, "supporting"),
    anchors: asArray(raw?.anchors).map((item) => normalizeAnchor(item)).slice(0, 120),
    variants: asArray(raw?.variants).map((item) => normalizeVariant(item)).slice(0, 30),
    confidence: clamp01(raw?.confidence, 0.4),
    locked: raw?.locked === true,
  };
}

/** @param {any} raw */
export function normalizeScene(raw) {
  return {
    sceneId: asString(raw?.sceneId, ""),
    chapterId: asString(raw?.chapterId, ""),
    chapterIndex: Math.max(1, Math.trunc(asNumber(raw?.chapterIndex, 1))),
    quote: asString(raw?.quote, "").slice(0, 500),
    summary: asString(raw?.summary, "").slice(0, 300),
    characters: asArray(raw?.characters).map((item) => asString(item, "")).filter(Boolean).slice(0, 12),
    location: asString(raw?.location, "").slice(0, 80),
    mood: asString(raw?.mood, "").slice(0, 80),
    composition: asString(raw?.composition, "").slice(0, 200),
    spoilerLevel: Math.max(0, Math.min(3, Math.trunc(asNumber(raw?.spoilerLevel, 0)))),
  };
}

/** @param {any} raw @param {{ workId: string }} [fallback] */
export function emptyCanon(raw = {}, fallback = {}) {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    workId: asString(raw.workId, fallback.workId ?? ""),
    revision: Math.max(1, Math.trunc(asNumber(raw.revision, 1))),
    title: asString(raw.title, ""),
    ...(raw.pendingExtraction ? { pendingExtraction: true } : {}),
    maxChapterIndex: Math.max(1, Math.trunc(asNumber(raw.maxChapterIndex, 1))),
    style: {
      genre: asString(raw.style?.genre, "通用"),
      medium: asString(raw.style?.medium, "写实插画"),
      palette: asString(raw.style?.palette, ""),
      lighting: asString(raw.style?.lighting, "自然光"),
      negativeMotifs: asArray(raw.style?.negativeMotifs).map((item) => asString(item, "")).filter(Boolean).slice(0, 30),
      note: asString(raw.style?.note, ""),
    },
    ownership: asArray(raw.ownership).filter(item => typeof item?.key === "string")
      .map(item => ({ key: item.key, owner: String(item.owner ?? "") })),
    characters: asArray(raw.characters).map((item) => normalizeCharacter(item)),
    locations: asArray(raw.locations).map((item) => ({
      locationId: asString(item?.locationId, ""),
      name: asString(item?.name, ""),
      anchors: asArray(item?.anchors).map((anchor) => normalizeAnchor(anchor)),
    })),
    scenes: asArray(raw.scenes).map((item) => normalizeScene(item)),
    cover: {
      title: asString(raw.cover?.title, ""),
      subtitle: asString(raw.cover?.subtitle, ""),
      author: asString(raw.cover?.author, ""),
      hook: asString(raw.cover?.hook, ""),
      spoilerPolicy: ["premise-only", "through-chapter", "full-book"].includes(raw.cover?.spoilerPolicy)
        ? raw.cover.spoilerPolicy
        : "through-chapter",
      titleSafeArea: asString(raw.cover?.titleSafeArea, "top"),
      platforms: asArray(raw.cover?.platforms).map((item) => asString(item, "")).filter(Boolean),
    },
    source: {
      kind: asString(raw.source?.kind, "text"),
      contentHash: asString(raw.source?.contentHash, ""),
      importedAt: asString(raw.source?.importedAt, now),
    },
    createdAt: asString(raw.createdAt, now),
    updatedAt: asString(raw.updatedAt, now),
  };
}

/** @param {any} canon */
export function validateCanon(canon) {
  if (!canon || typeof canon !== "object" || Array.isArray(canon)) fail("bad-canon", "canon 必须是对象");
  if (canon.schemaVersion !== SCHEMA_VERSION) fail("bad-canon", "canon schemaVersion 不匹配");
  if (typeof canon.workId !== "string" || !canon.workId) fail("bad-canon", "canon.workId 不能为空");
  if (!Number.isInteger(canon.revision) || canon.revision < 1) fail("bad-canon", "canon.revision 必须是正整数");
  if (!Array.isArray(canon.characters)) fail("bad-canon", "canon.characters 必须是数组");
  return canon;
}

/** @param {any} value */
export function validatePack(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("bad-pack", "PromptPack 必须是对象");
  if (!TASKS.includes(value.task)) fail("bad-pack", "task 不合法");
  if (!value.output || typeof value.output.positive !== "string") fail("bad-pack", "output.positive 不能为空");
  return value;
}

/** @param {any} value */
export function validateCritique(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("bad-critique", "CritiqueReport 必须是对象");
  if (value.vision === false) fail("vision-unavailable", "模型没有看到图片");
  if (!Array.isArray(value.anchorChecks)) fail("bad-critique", "anchorChecks 必须是数组");
  return value;
}
