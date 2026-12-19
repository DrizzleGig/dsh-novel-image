import fs from "node:fs/promises";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { ensureDir, readJson, resolveInside, withLock, writeJsonAtomic } from "../core/storage.mjs";
import { assertTransition } from "./state.mjs";

/** @param {string} root */
function providersDir(root) {
  return resolveInside(root, "profiles", "providers");
}

/** @param {string} root @param {string} providerId */
function providerFile(root, providerId) {
  return resolveInside(providersDir(root), `${providerId}.json`);
}

/** @param {string} root @param {string} workId */
function jobsDir(root, workId) {
  return resolveInside(root, "works", workId, "jobs");
}

/** @param {string} root @param {string} workId @param {string} jobId */
function jobFile(root, workId, jobId) {
  return resolveInside(jobsDir(root, workId), `${jobId}.json`);
}

/** @param {string} root */
export async function listProviders(root) {
  const dir = providersDir(root);
  let files = [];
  try {
    files = await fs.readdir(dir);
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
  const providers = [];
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    const record = await readJson(resolveInside(dir, name), null);
    if (record) {
      // Old profiles may contain a pasted key. Never expose the field in listings.
      const { credentialRef, ...visible } = record;
      providers.push({ ...visible, credentialConfigured: Boolean(credentialRef),
        invalidCredential: Boolean(credentialRef && !/^env:[A-Za-z_][A-Za-z0-9_]*$/.test(credentialRef)) });
    }
  }
  return providers;
}

/** @param {string} root @param {string} providerId */
export async function getProvider(root, providerId) {
  if (providerId === "mock") {
    return {
      profileId: "mock",
      label: "Mock（0.3a 测试，无网络）",
      kind: "mock",
      endpoint: "",
      model: "mock",
      capabilities: { negative: true, referenceImages: 0, seed: true, widthHeight: true, edit: false },
      maxAttempts: 1,
      retryDelayMs: 0,
      minIntervalMs: 0,
      status: "verified",
      lastVerified: "2026-11-28",
    };
  }
  const record = await readJson(providerFile(root, providerId), null);
  if (!record) fail("provider-not-found", `生图 provider 不存在：${providerId}`);
  return record;
}

/** @param {string} root @param {any} input */
export async function saveProvider(root, input, { fromTool = false } = {}) {
  const providerId = String(input.profileId ?? "").trim() || newId("prov");
  if (!["mock", "comfyui", "openai-compatible", "manual"].includes(input.kind)) fail("bad-provider", "provider kind 不合法");
  const credentialRef = input.credentialRef ?? "";
  if (typeof credentialRef !== "string" || credentialRef.length > 200 ||
      (credentialRef && !/^env:[A-Za-z_][A-Za-z0-9_]*$/.test(credentialRef))) {
    fail("bad-credential-ref", "凭据引用只接受 env:环境变量名，请勿粘贴密钥");
  }
  const record = {
    schemaVersion: 1,
    profileId: providerId,
    label: String(input.label ?? providerId).slice(0, 80),
    kind: input.kind,
    endpoint: String(input.endpoint ?? "").slice(0, 500),
    credentialRef,
    model: String(input.model ?? "").slice(0, 120),
    workflowId: String(input.workflowId ?? "").slice(0, 120),
    capabilities: {
      negative: input.capabilities?.negative !== false,
      referenceImages: Math.max(0, Math.min(8, Number(input.capabilities?.referenceImages ?? 0))),
      seed: input.capabilities?.seed !== false,
      widthHeight: input.capabilities?.widthHeight !== false,
      edit: input.capabilities?.edit === true,
    },
    maxAttempts: Math.max(1, Math.min(5, Number(input.maxAttempts ?? 1))),
    retryDelayMs: Math.max(0, Math.min(30000, Number(input.retryDelayMs ?? 800))),
    minIntervalMs: Math.max(0, Math.min(60000, Number(input.minIntervalMs ?? 0))),
    status: "unverified",
    lastVerified: "",
    createdAt: String(input.createdAt ?? new Date().toISOString()),
  };
  return withLock("providers:" + root, async () => {
    const file = providerFile(root, providerId);
    const current = await readJson(file, null);
    if (fromTool && (current?.credentialRef || input.credentialRef)) {
      fail("provider-protected", "含凭据的配置请在插件界面修改");
    }
    if (current?.credentialRef && input.credentialRef === undefined) {
      if (!/^env:[A-Za-z_][A-Za-z0-9_]*$/.test(current.credentialRef)) fail("bad-credential-ref", "请先清除旧的无效凭据");
      if (current.endpoint !== record.endpoint || current.kind !== record.kind) {
        fail("provider-protected", "目标已变化，请重新确认凭据或显式清除");
      }
      record.credentialRef = current.credentialRef;
    }
    await ensureDir(providersDir(root));
    await writeJsonAtomic(file, record);
    const { credentialRef: ref, ...visible } = record;
    return { ...visible, credentialConfigured: Boolean(ref) };
  });
}

/** @param {string} root @param {string} workId @param {string} packId @param {string} providerId */
export async function findJobByKey(root, workId, idempotencyKey) {
  const jobs = await listJobs(root, workId);
  return jobs.find(
    (job) => job.idempotencyKey === idempotencyKey && (job.needsReview || !["failed", "cancelled", "stopped-local"].includes(job.status)),
  ) ?? null;
}

/** @param {string} root @param {any} job */
export async function createJob(root, job) {
  const dir = jobsDir(root, job.workId);
  await ensureDir(dir);
  const record = {
    schemaVersion: 1,
    jobId: newId("job"),
    status: "queued",
    events: [],
    attempts: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...job,
  };
  await writeJsonAtomic(jobFile(root, job.workId, record.jobId), record);
  return record;
}

/** @param {string} root @param {string} workId @param {string} jobId */
export async function getJob(root, workId, jobId) {
  const record = await readJson(jobFile(root, workId, jobId), null);
  if (!record) fail("job-not-found", `任务不存在：${jobId}`);
  return record;
}

/** @param {string} root @param {string} workId */
export async function listJobs(root, workId) {
  const dir = jobsDir(root, workId);
  let files = [];
  try {
    files = await fs.readdir(dir);
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
  const jobs = [];
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    const record = await readJson(resolveInside(dir, name), null);
    if (record) jobs.push(record);
  }
  return jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** @param {string} root @param {string} workId @param {string} jobId @param {string} status @param {any} patch */
export async function updateJob(root, workId, jobId, status, patch = {}) {
  const current = await getJob(root, workId, jobId);
  assertTransition(current.status, status);
  const now = new Date().toISOString();
  const next = {
    ...current,
    ...patch,
    status,
    updatedAt: now,
    ...(status === "succeeded" || status === "failed" || status === "cancelled" || status === "stopped-local" ? { finishedAt: now } : {}),
    events: [
      ...(current.events ?? []),
      { at: now, status, ...(patch.errorCode ? { errorCode: patch.errorCode } : {}), ...(patch.note ? { note: patch.note } : {}) },
    ],
  };
  await writeJsonAtomic(jobFile(root, workId, jobId), next);
  return next;
}

/** Append an audit event without changing the job status (e.g. retry). */
export async function appendJobEvent(root, workId, jobId, event, patch = {}) {
  const current = await getJob(root, workId, jobId);
  const now = new Date().toISOString();
  const next = {
    ...current,
    ...patch,
    updatedAt: now,
    events: [...(current.events ?? []), { at: now, ...event }],
  };
  await writeJsonAtomic(jobFile(root, workId, jobId), next);
  return next;
}

export { jobFile };
