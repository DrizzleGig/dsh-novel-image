import fs from "node:fs/promises";
import { fail } from "../core/errors.mjs";
import { ensureDir, readJson, resolveInside, writeJsonAtomic } from "../core/storage.mjs";

/** @param {string} root */
function workflowsDir(root) {
  return resolveInside(root, "workflows");
}

/** @param {string} root @param {string} workflowId */
function workflowFile(root, workflowId) {
  return resolveInside(workflowsDir(root), `${workflowId}.json`);
}

/** @param {string} root @param {any} input */
export async function saveWorkflow(root, input) {
  const workflowId = String(input.workflowId ?? "").trim();
  if (!workflowId) fail("bad-workflow", "workflowId 不能为空");
  const workflow = input.workflow;
  if (!workflow || typeof workflow !== "object" || Array.isArray(workflow)) fail("bad-workflow", "workflow 必须是节点对象");
  const record = {
    schemaVersion: 1,
    workflowId,
    name: String(input.name ?? workflowId).slice(0, 80),
    note: String(input.note ?? "").slice(0, 300),
    workflow,
    createdAt: String(input.createdAt ?? new Date().toISOString()),
  };
  await ensureDir(workflowsDir(root));
  await writeJsonAtomic(workflowFile(root, workflowId), record);
  return record;
}

/** @param {string} root @param {string} workflowId */
export async function getWorkflow(root, workflowId) {
  if (!workflowId) fail("workflow-missing", "provider 没有配置 workflowId");
  const record = await readJson(workflowFile(root, workflowId), null);
  if (!record) fail("workflow-missing", `workflow 不存在：${workflowId}`);
  return record.workflow;
}

/** @param {string} root */
export async function listWorkflows(root) {
  const dir = workflowsDir(root);
  let files = [];
  try {
    files = await fs.readdir(dir);
  } catch (error) {
    if (error?.code === "ENOENT") return { workflows: [] };
    throw error;
  }
  const workflows = [];
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    const record = await readJson(resolveInside(dir, name), null);
    if (record) workflows.push({ workflowId: record.workflowId, name: record.name, note: record.note, createdAt: record.createdAt });
  }
  return { workflows };
}
