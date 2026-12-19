import { fail } from "../core/errors.mjs";
import { sha256 } from "../core/storage.mjs";
import { listAssets, readAssetBytes } from "../assets/store.mjs";
import { getProvider } from "./store.mjs";
import { getWorkflow } from "./workflows.mjs";
import { bindWorkflow, validateWorkflow } from "./workflow.mjs";
import { assertImageBytes } from "./limits.mjs";

export async function submissionTarget(root, id) {
  const provider = await getProvider(root, id);
  const { kind, endpoint, model, workflowId, capabilities, credentialRef } = provider;
  const workflow = kind === "comfyui" ? await getWorkflow(root, workflowId) : null;
  const digest = sha256(JSON.stringify([kind, endpoint, model, workflowId, workflow, capabilities, credentialRef]));
  // Keep keys, URL queries and workflow contents out of the job log.
  let origin = "";
  try { origin = new URL(endpoint).origin; } catch { /* adapter validates the endpoint */ }
  return { provider, workflow, snapshot: { kind, origin, model, workflowId, digest } };
}

function assertBinding(slot, asset) {
  if (!asset?.reference || asset.kind !== slot.role || asset.characterId !== slot.characterId ||
      (asset.referenceRevision ?? 0) !== slot.referenceRevision) {
    fail("stale-reference", "参考图已撤销或绑定已变化，请重新编译");
  }
}

export async function checkReferences(root, workId, slots, capture = false) {
  if (!slots.length) return [];
  const images = [];
  for (const slot of slots) {
    const { asset, buffer } = await readAssetBytes(root, workId, slot.assetId);
    assertBinding(slot, asset);
    const digest = sha256(buffer);
    if (capture) slot.contentHash = digest;
    if (digest !== slot.contentHash) fail("stale-reference", "参考图内容已变化，请重新编译");
    assertImageBytes(buffer, asset.mime);
    images.push({ asset, buffer });
  }
  // Check the latest index after reading bytes, including withdrawal while queued.
  const { assets } = await listAssets(root, workId);
  for (const slot of slots) assertBinding(slot, assets.find(a => a.assetId === slot.assetId));
  return images;
}

export function planBindings(workflow, pack, count) {
  const { positive, negative, parameters: { width, height, seed } } = pack.output;
  const slots = Array.from({ length: count }, (_, i) => i ? "ref_image_" + (i + 1) : "ref_image");
  const bindings = { positive, negative: negative ?? "", width, height, seed: seed ?? 0 };
  for (const slot of slots) bindings[slot] = "pending.png";
  const used = new Set();
  for (const node of Object.values(workflow)) {
    bindWorkflow(node?.inputs ?? {}, bindings, key => used.add(key));
  }
  for (const slot of slots) {
    if (!used.has(slot)) fail("reference-unsupported", "workflow 输入值缺少参考图占位符 {{" + slot + "}}，未上传图片");
  }
  validateWorkflow(bindWorkflow(workflow, bindings));
  return { slots, bindings };
}
