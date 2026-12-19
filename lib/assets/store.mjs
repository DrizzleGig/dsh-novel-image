import fs from "node:fs/promises";
import path from "node:path";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { ensureDir, readJson, resolveInside, withLock, writeJsonAtomic } from "../core/storage.mjs";

const SCHEMA = 1;
const KINDS = new Set(["face", "full-body", "outfit", "style", "scene", "other"]);

/** @param {string} root @param {string} workId */
function assetsRoot(root, workId) {
  return resolveInside(root, "works", workId, "assets");
}

/** @param {string} root @param {string} workId */
function indexFile(root, workId) {
  return resolveInside(assetsRoot(root, workId), "index.json");
}

/** @param {string} root @param {string} workId */
async function readIndex(root, workId) {
  const index = await readJson(indexFile(root, workId), null);
  if (!index) {
    return { schemaVersion: SCHEMA, workId, revision: 0, assets: [], updatedAt: "" };
  }
  if (!Array.isArray(index.assets)) fail("bad-assets", "assets/index.json 格式不正确");
  return index;
}

/** @param {string} root @param {string} workId @param {any} index */
async function writeIndex(root, workId, index) {
  const next = {
    ...index,
    schemaVersion: SCHEMA,
    workId,
    revision: (index.revision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonAtomic(indexFile(root, workId), next);
  return next;
}

/** @param {string} root @param {string} workId */
export async function listAssets(root, workId) {
  const index = await readIndex(root, workId);
  return { revision: index.revision, assets: [...index.assets].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))) };
}

/** @param {string} root @param {string} workId @param {string} assetId */
export async function getAsset(root, workId, assetId) {
  const index = await readIndex(root, workId);
  const asset = index.assets.find((item) => item.assetId === assetId);
  if (!asset) fail("asset-not-found", `资产不存在：${assetId}`);
  return asset;
}

/** @param {string} root @param {string} workId @param {string} assetId */
export async function readAssetBytes(root, workId, assetId) {
  const asset = await getAsset(root, workId, assetId);
  const file = resolveInside(assetsRoot(root, workId), asset.assetId, asset.fileName);
  return { asset, buffer: await fs.readFile(file) };
}

/**
 * Persist one image asset and index it.
 * @param {string} root
 * @param {string} workId
 * @param {{ buffer: Buffer; mime: string; width?: number; height?: number; hash?: string; source?: string; packId?: string; characterId?: string; kind?: string; license?: string; note?: string }} input
 */
export async function addAsset(root, workId, input) {
  // Job commits hold the per-job lock. Reuse already indexed results after a partial save.
  if (input.outputKey) {
    const saved = (await readIndex(root, workId)).assets.find(a => a.outputKey === input.outputKey);
    if (saved) return saved;
  }
  const assetId = newId("asset");
  const ext = input.mime === "image/png" ? "png" : input.mime === "image/webp" ? "webp" : input.mime === "image/gif" ? "gif" : "jpg";
  const fileName = `${assetId}.${ext}`;
  const dir = resolveInside(assetsRoot(root, workId), assetId);
  await ensureDir(dir);
  await fs.writeFile(resolveInside(dir, fileName), input.buffer);
  const record = {
    schemaVersion: SCHEMA,
    assetId,
    workId,
    ...(input.outputKey ? { outputKey: input.outputKey } : {}),
    fileName,
    mime: input.mime,
    bytes: input.buffer.byteLength,
    width: Number(input.width ?? 0),
    height: Number(input.height ?? 0),
    hash: String(input.hash ?? ""),
    source: ["user", "draft", "external"].includes(input.source) ? input.source : "user",
    packId: String(input.packId ?? ""),
    characterId: String(input.characterId ?? ""),
    kind: KINDS.has(input.kind) ? input.kind : "other",
    reference: false,
    weight: 1,
    license: String(input.license ?? ""),
    note: String(input.note ?? ""),
    createdAt: new Date().toISOString(),
  };
  return withLock(`assets:${workId}`, async () => {
    const index = await readIndex(root, workId);
    index.assets.push(record);
    await writeIndex(root, workId, index);
    return record;
  });
}

/**
 * Bind/unbind one asset as a character reference.
 * @param {string} root @param {string} workId @param {string} assetId
 * @param {{ characterId?: string; kind?: string; reference?: boolean; weight?: number; license?: string; note?: string }} patch
 */
export async function updateAsset(root, workId, assetId, patch = {}) {
  return withLock(`assets:${workId}`, async () => {
    const index = await readIndex(root, workId);
    const asset = index.assets.find((item) => item.assetId === assetId);
    if (!asset) fail("asset-not-found", `资产不存在：${assetId}`);
    const binding = () => JSON.stringify([asset.characterId, asset.reference, asset.kind]);
    const before = binding();
    if (patch.characterId !== undefined) asset.characterId = String(patch.characterId ?? "");
    if (patch.kind !== undefined) {
      if (!KINDS.has(patch.kind)) fail("bad-asset-kind", `资产类型不合法：${patch.kind}`);
      asset.kind = patch.kind;
    }
    if (patch.reference !== undefined) asset.reference = patch.reference === true;
    if (patch.weight !== undefined) asset.weight = Math.max(0, Math.min(1, Number(patch.weight)));
    if (patch.license !== undefined) asset.license = String(patch.license).slice(0, 200);
    if (patch.note !== undefined) asset.note = String(patch.note).slice(0, 200);
    if (before !== binding()) asset.referenceRevision = (asset.referenceRevision ?? 0) + 1;
    await writeIndex(root, workId, index);
    return asset;
  });
}

/**
 * Reference slots for one task, capped by profile capability.
 * @param {any[]} assets
 * @param {string[]} characterIds
 * @param {number} maxRefs
 */
export function referencePlan(assets, characterIds, maxRefs) {
  const ids = new Set(characterIds ?? []);
  const candidates = (assets ?? [])
    .filter((asset) => asset.reference === true)
    .filter((asset) => !ids.size || !asset.characterId || ids.has(asset.characterId))
    .sort((a, b) => Number(b.weight ?? 0) - Number(a.weight ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt)));
  const max = Math.max(0, Number(maxRefs ?? 0));
  const slots = candidates.slice(0, max).map((asset) => ({
    assetId: asset.assetId,
    characterId: asset.characterId,
    role: asset.kind,
    referenceRevision: asset.referenceRevision ?? 0,
    weight: asset.weight,
    note: asset.note || asset.license || "",
  }));
  return {
    maxRefs: max,
    slots,
    dropped: Math.max(0, candidates.length - slots.length),
  };
}

/** @param {any} asset */
export function publicAsset(asset) {
  return {
    assetId: asset.assetId,
    characterId: asset.characterId,
    kind: asset.kind,
    reference: asset.reference,
    weight: asset.weight,
    width: asset.width,
    height: asset.height,
    mime: asset.mime,
    source: asset.source,
    license: asset.license,
    note: asset.note,
    createdAt: asset.createdAt,
    fileName: asset.fileName,
  };
}
