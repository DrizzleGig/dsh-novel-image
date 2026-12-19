import { fail } from "../core/errors.mjs";
import { asArray, asString } from "../schema.mjs";

const STATUS = new Set(["matched", "partial", "missing", "wrong", "unclear"]);
const SEVERITY = new Set(["info", "minor", "major"]);
const COMPOSITION = new Set(["title-safe-area", "text-artifact", "thumbnail", "multi-character", "face", "pose"]);
const STYLE = new Set(["medium", "palette", "lighting", "ai-feel"]);
const OVERALL = new Set(["pass", "minor", "major", "unusable"]);

/** @param {string} text */
export function extractJsonObject(text) {
  const raw = String(text ?? "").trim();
  if (!raw) fail("model-empty", "模型返回空内容");
  const withoutFence = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start < 0 || end <= start) fail("model-bad-json", "模型没有返回 JSON 对象", { text: raw.slice(0, 400) });
  try {
    return JSON.parse(withoutFence.slice(start, end + 1));
  } catch (error) {
    fail("model-bad-json", `JSON 解析失败：${error.message}`, { text: withoutFence.slice(start, end + 1).slice(0, 400) });
  }
}

/** @param {any} value @param {Set<string>} allowed @param {string} fallback */
function pick(value, allowed, fallback) {
  return allowed.has(value) ? value : fallback;
}

/**
 * Validate a model critique against the canon. The model cannot invent an
 * anchorId; every locked anchor must have a conclusion.
 * @param {any} raw
 * @param {{ canon: any; pack: any }} input
 */
export function normalizeCritique(raw, input) {
  if (raw?.vision === false) fail("vision-unavailable", "当前模型没有看到图片；请换一个支持看图的模型");
  if (raw?.vision !== true) fail("vision-invalid", "模型未确认读取图片，请重新审稿");
  const anchors = new Map();
  for (const character of input.canon.characters ?? []) {
    for (const anchor of character.anchors ?? []) anchors.set(anchor.anchorId, { anchor, character });
  }
  const warnings = [];
  const seen = new Set();
  const checks = [];
  for (const item of asArray(raw?.anchorChecks)) {
    const anchorId = asString(item?.anchorId, "").trim();
    if (!anchorId || !anchors.has(anchorId)) {
      warnings.push(`丢弃未知 anchorId：${anchorId || "(空)"}`);
      continue;
    }
    if (seen.has(anchorId)) {
      warnings.push(`重复 anchorId：${anchorId}`);
      continue;
    }
    seen.add(anchorId);
    const { anchor, character } = anchors.get(anchorId);
    const status = pick(item?.status, STATUS, "unclear");
    let severity = pick(item?.severity, SEVERITY, "info");
    if (anchor.status === "locked" && status !== "matched" && severity !== "major") severity = "major";
    checks.push({
      anchorId,
      character: character.name,
      kind: anchor.kind,
      expected: anchor.value,
      status,
      severity,
      observed: asString(item?.observed, "").slice(0, 300),
      note: asString(item?.note, "").slice(0, 300),
      locked: anchor.status === "locked",
    });
  }
  for (const [anchorId, { anchor, character }] of anchors) {
    if (anchor.status !== "locked" || seen.has(anchorId)) continue;
    checks.push({
      anchorId,
      character: character.name,
      kind: anchor.kind,
      expected: anchor.value,
      status: "unclear",
      severity: "major",
      observed: "",
      note: "模型没有给出锁定锚点的结论，按未确认处理",
      locked: true,
    });
    warnings.push(`锁定锚点缺少结论：${character.name} / ${anchor.value}`);
  }
  const compositionChecks = asArray(raw?.compositionChecks).map((item) => ({
    kind: pick(item?.kind, COMPOSITION, "pose"),
    status: pick(item?.status, new Set(["ok", "warn", "bad", "unclear"]), "unclear"),
    note: asString(item?.note, "").slice(0, 300),
  }));
  const styleChecks = asArray(raw?.styleChecks).map((item) => ({
    kind: pick(item?.kind, STYLE, "medium"),
    status: pick(item?.status, new Set(["ok", "warn", "bad", "unclear"]), "unclear"),
    note: asString(item?.note, "").slice(0, 300),
  }));
  const major = checks.some(check => check.severity === "major");
  const issues = checks.some(check => check.status !== "matched") ||
    [...compositionChecks, ...styleChecks].some(check => check.status !== "ok");
  let overall = pick(raw?.overall, OVERALL, "minor");
  if (major && overall !== "unusable") overall = "major";
  if (overall === "pass" && (issues || !(checks.length + compositionChecks.length + styleChecks.length))) overall = "minor";
  return {
    schemaVersion: 1,
    vision: true,
    overall,
    anchorChecks: checks,
    compositionChecks,
    styleChecks,
    keep: asArray(raw?.keep).map((item) => asString(item, "").trim()).filter(Boolean).slice(0, 30),
    fix: asArray(raw?.fix).map((item) => asString(item, "").trim()).filter(Boolean).slice(0, 30),
    add: asArray(raw?.add).map((item) => asString(item, "").trim()).filter(Boolean).slice(0, 30),
    unclear: asArray(raw?.unclear).map((item) => asString(item, "").trim()).filter(Boolean).slice(0, 30),
    summary: asString(raw?.summary, "").slice(0, 400),
    warnings,
  };
}
