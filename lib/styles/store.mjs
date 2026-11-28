import fs from "node:fs/promises";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { listDirs, readJson, resolveInside, writeJsonAtomic } from "../core/storage.mjs";

const SCHEMA = 1;

/** @param {string} root @param {string} workId */
function stylesDir(root, workId) {
  return resolveInside(root, "works", workId, "styles");
}

/** @param {string} root @param {string} workId @param {string} styleId */
function styleFile(root, workId, styleId) {
  return resolveInside(stylesDir(root, workId), `${styleId}.json`);
}

/** @param {any} raw @param {{ workId: string; sourceAssetId?: string }} fallback */
export function normalizeStyleProfile(raw, fallback) {
  const name = String(raw?.name ?? "").trim();
  if (!name) fail("bad-style", "风格档案缺少 name");
  return {
    schemaVersion: SCHEMA,
    styleId: String(raw?.styleId ?? newId("style")),
    workId: String(raw?.workId ?? fallback.workId),
    name: name.slice(0, 80),
    sourceAssetId: String(raw?.sourceAssetId ?? fallback.sourceAssetId ?? ""),
    kind: raw?.kind === "character" ? "character" : "cover",
    medium: String(raw?.medium ?? "").slice(0, 120),
    palette: Array.isArray(raw?.palette) ? raw.palette.map(String).slice(0, 8) : [],
    composition: String(raw?.composition ?? "").slice(0, 300),
    titleArea: String(raw?.titleArea ?? "").slice(0, 200),
    subjectPlacement: String(raw?.subjectPlacement ?? "").slice(0, 200),
    typography: String(raw?.typography ?? "").slice(0, 200),
    lighting: String(raw?.lighting ?? "").slice(0, 160),
    rendering: String(raw?.rendering ?? "").slice(0, 160),
    genreCues: Array.isArray(raw?.genreCues) ? raw.genreCues.map(String).slice(0, 10) : [],
    promptPrefix: String(raw?.promptPrefix ?? "").slice(0, 400),
    promptNegative: String(raw?.promptNegative ?? "").slice(0, 400),
    layoutNotes: String(raw?.layoutNotes ?? "").slice(0, 300),
    confidence: Math.max(0, Math.min(1, Number(raw?.confidence ?? 0.4))),
    model: raw?.model && typeof raw.model === "object" ? { provider: String(raw.model.provider ?? ""), model: String(raw.model.model ?? "") } : null,
    createdAt: String(raw?.createdAt ?? new Date().toISOString()),
  };
}

/** @param {string} root @param {string} workId */
export async function listStyles(root, workId) {
  const dir = stylesDir(root, workId);
  let files = [];
  try {
    files = await fs.readdir(dir);
  } catch (error) {
    if (error?.code === "ENOENT") return { styles: [] };
    throw error;
  }
  const styles = [];
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    const record = await readJson(resolveInside(dir, name), null);
    if (record) styles.push(record);
  }
  styles.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return { styles };
}

/** @param {string} root @param {string} workId @param {string} styleId */
export async function getStyle(root, workId, styleId) {
  const record = await readJson(styleFile(root, workId, styleId), null);
  if (!record) fail("style-not-found", `风格档案不存在：${styleId}`);
  return record;
}

/** @param {string} root @param {string} workId @param {any} profile */
export async function saveStyle(root, workId, profile) {
  const record = normalizeStyleProfile(profile, { workId });
  await writeJsonAtomic(styleFile(root, workId, record.styleId), record);
  return record;
}
