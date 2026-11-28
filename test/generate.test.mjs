import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ImageService } from "../lib/service.mjs";
import { assertTransition, canTransition, isTerminal } from "../lib/generate/state.mjs";
import { createJob, updateJob } from "../lib/generate/store.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";

const PNG_BYTES = Uint8Array.from(Buffer.from(MOCK_PNG, "base64")).buffer;

const TEXT = `第1章 雨夜
沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。
`;

async function serviceWithWork() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-job-"));
  const service = new ImageService({ dir });
  await service.init();
  const work = await service.importText({ title: "任务测试", text: TEXT, characterNames: ["沈砚"] });
  return { service, work };
}

test("job state machine allows only declared transitions", () => {
  assert.equal(canTransition("queued", "submitting"), true);
  assert.equal(canTransition("queued", "succeeded"), false);
  assert.equal(canTransition("running", "succeeded"), true);
  assert.equal(canTransition("succeeded", "running"), false);
  assert.equal(assertTransition("queued", "submitting"), "submitting");
  assert.equal(isTerminal("succeeded"), true);
  assert.throws(() => assertTransition("queued", "succeeded"), /非法/);
});

test("mock provider is listed and saved provider is persisted", async () => {
  const { service } = await serviceWithWork();
  const providers = await service.listProviders();
  assert.equal(providers[0].profileId, "mock");
  const saved = await service.saveProvider({ profileId: "comfy-local", label: "本地 ComfyUI", kind: "comfyui", endpoint: "http://127.0.0.1:8188" });
  assert.equal(saved.kind, "comfyui");
  const after = await service.listProviders();
  assert.ok(after.some((provider) => provider.profileId === "comfy-local"));
});

test("submitJob with mock succeeds, saves an asset, and is idempotent", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "cover", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const first = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  assert.equal(first.duplicate, false);
  assert.equal(first.job.status, "succeeded");
  assert.equal(first.job.result.assetIds.length, 1);
  assert.ok(first.asset.assetId);
  const second = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  assert.equal(second.duplicate, true);
  assert.equal(second.job.jobId, first.job.jobId);
  const jobs = await service.listJobs(work.workId);
  assert.equal(jobs.jobs.length, 1);
  const assets = await service.listAssets(work.workId);
  assert.equal(assets.assets.length, 1);
});

test("a failed job does not block a new submission for the same pack", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const key = `${work.workId}:${pack.packId}:${pack.input.canonRevision}:mock`;
  const old = await createJob(service.root, {
    workId: work.workId, packId: pack.packId, packHash: pack.packId, providerProfileId: "mock", idempotencyKey: key, request: {},
  });
  await updateJob(service.root, work.workId, old.jobId, "submitting");
  await updateJob(service.root, work.workId, old.jobId, "failed", { errorCode: "test" });
  const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  assert.equal(result.duplicate, false);
  assert.notEqual(result.job.jobId, old.jobId);
});

test("an old pack is rejected after incremental source update without re-extract", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const canon = await service.getCanon(work.workId);
  await service.applyIncremental({ workId: work.workId, text: `${TEXT}\n第2章 新章\n沈砚出城。\n`, expectedRevision: canon.revision, maxChapterIndex: 2 });
  await assert.rejects(() => service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" }), /stale|重新编译/);
});

test("concurrent submissions for the same pack/provider share one job", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const [left, right] = await Promise.all([
    service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" }),
    service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" }),
  ]);
  assert.equal(left.job.jobId, right.job.jobId);
  assert.equal([left.duplicate, right.duplicate].filter(Boolean).length, 1);
});

test("cancelJob is a no-op on a terminal job", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const submitted = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  const cancelled = await service.cancelJob({ workId: work.workId, jobId: submitted.job.jobId });
  assert.equal(cancelled.status, "succeeded");
});

test("ComfyUI provider submits, polls, downloads, and saves an asset", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-comfy-"));
  const fetchImpl = async (url) => {
    if (url.endsWith("/prompt")) return { ok: true, json: async () => ({ prompt_id: "p1" }) };
    if (url.endsWith("/history/p1")) {
      return { ok: true, json: async () => ({ p1: { outputs: { "9": { images: [{ filename: "a.png", subfolder: "", type: "output" }] } } } }) };
    }
    if (url.includes("/view?")) {
      return { ok: true, headers: { get: () => "image/png" }, arrayBuffer: async () => PNG_BYTES };
    }
    throw new Error(`unexpected ${url}`);
  };
  const service = new ImageService({ dir, fetchImpl });
  await service.init();
  const work = await service.importText({ title: "Comfy 测试", text: TEXT, characterNames: ["沈砚"] });
  await service.saveWorkflow({
    workflowId: "w1",
    workflow: { "1": { class_type: "KSampler", inputs: { positive: "{{positive}}", negative: "{{negative}}", width: "{{width}}", height: "{{height}}", seed: "{{seed}}" } } },
  });
  await service.saveProvider({ profileId: "local-comfy", kind: "comfyui", endpoint: "http://127.0.0.1:8188", workflowId: "w1" });
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "local-comfy" });
  assert.equal(result.job.status, "succeeded");
  assert.equal(result.job.result.assetIds.length, 1);
});

test("ComfyUI reference image is uploaded and bound into the workflow", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-comfy-ref-"));
  const seen = [];
  const fetchImpl = async (url, options = {}) => {
    if (url.endsWith("/upload/image")) return { ok: true, json: async () => ({ name: "ref.png" }) };
    if (url.endsWith("/prompt")) {
      seen.push(String(options.body));
      return { ok: true, json: async () => ({ prompt_id: "p2" }) };
    }
    if (url.endsWith("/history/p2")) return { ok: true, json: async () => ({ p2: { outputs: { "9": { images: [{ filename: "b.png", subfolder: "", type: "output" }] } } } }) };
    if (url.includes("/view?")) return { ok: true, headers: { get: () => "image/png" }, arrayBuffer: async () => PNG_BYTES };
    throw new Error(`unexpected ${url}`);
  };
  const service = new ImageService({ dir, fetchImpl });
  await service.init();
  const work = await service.importText({ title: "Comfy 参考图", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const asset = await service.importAsset({ workId: work.workId, path: path.resolve("test/fixtures/draft.png"), characterId: canon.characters[0].characterId, kind: "face" });
  await service.setAssetReference({ workId: work.workId, assetId: asset.assetId, reference: true });
  await service.saveWorkflow({
    workflowId: "wref",
    workflow: { "1": { class_type: "LoadImage", inputs: { image: "{{ref_image}}" } }, "2": { class_type: "KSampler", inputs: { positive: "{{positive}}", negative: "{{negative}}" } } },
  });
  await service.saveProvider({
    profileId: "comfy-ref", kind: "comfyui", endpoint: "http://127.0.0.1:8188", workflowId: "wref",
    capabilities: { referenceImages: 1 },
  });
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "sd-tags", chapterIndex: 1, includeDraft: true, characterIds: [canon.characters[0].characterId] });
  assert.equal(pack.output.referencePlan.slots.length, 1);
  const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "comfy-ref" });
  assert.equal(result.job.status, "succeeded");
  assert.ok(seen.some((body) => body.includes("ref.png")));
});

test("OpenAI-compatible edit uses /v1/images/edits with the reference asset", async () => {
  process.env.DSH_TEST_IMAGE_KEY = "sk-test";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-openai-edit-"));
  let body = null;
  const fetchImpl = async (url, options = {}) => {
    if (url.endsWith("/v1/images/edits")) {
      body = options.body;
      return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const service = new ImageService({ dir, fetchImpl });
    await service.init();
    const work = await service.importText({ title: "API 编辑", text: TEXT, characterNames: ["沈砚"] });
    const canon = await service.getCanon(work.workId);
    const asset = await service.importAsset({ workId: work.workId, path: path.resolve("test/fixtures/draft.png"), characterId: canon.characters[0].characterId, kind: "face" });
    await service.setAssetReference({ workId: work.workId, assetId: asset.assetId, reference: true });
    await service.saveProvider({
      profileId: "api-edit", kind: "openai-compatible", endpoint: "https://api.example.com",
      model: "image-x", credentialRef: "env:DSH_TEST_IMAGE_KEY",
      capabilities: { referenceImages: 1, edit: true },
    });
    const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "sd-tags", chapterIndex: 1, includeDraft: true, characterIds: [canon.characters[0].characterId] });
    const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "api-edit" });
    assert.equal(result.job.status, "succeeded");
    assert.ok(body instanceof FormData);
    assert.ok(body.get("image"));
  } finally {
    delete process.env.DSH_TEST_IMAGE_KEY;
  }
});

test("retryJob rejects a terminal succeeded job and provider test returns mock OK", async () => {
  const { service, work } = await serviceWithWork();
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const submitted = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  await assert.rejects(() => service.retryJob({ workId: work.workId, jobId: submitted.job.jobId }), /只有失败/);
  const tested = await service.testProvider({ providerId: "mock" });
  assert.equal(tested.ok, true);
});

test("submitJob retries HTTP 429 with provider maxAttempts", async () => {
  process.env.DSH_TEST_IMAGE_KEY = "sk-test";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-retry-"));
  let calls = 0;
  const fetchImpl = async (url) => {
    if (url.endsWith("/v1/images/generations")) {
      calls += 1;
      if (calls === 1) return { ok: false, status: 429, json: async () => ({}) };
      return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const service = new ImageService({ dir, fetchImpl });
    await service.init();
    const work = await service.importText({ title: "重试测试", text: TEXT, characterNames: ["沈砚"] });
    await service.saveProvider({
      profileId: "api-retry", kind: "openai-compatible", endpoint: "https://api.example.com",
      model: "image-x", credentialRef: "env:DSH_TEST_IMAGE_KEY", maxAttempts: 2, retryDelayMs: 0,
    });
    const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
    const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "api-retry" });
    assert.equal(result.job.status, "succeeded");
    assert.equal(result.job.attempts, 2);
    assert.ok(result.job.events.some((event) => event.type === "retry" && event.statusCode === 429));
  } finally {
    delete process.env.DSH_TEST_IMAGE_KEY;
  }
});

test("ComfyUI provider test does not require a workflow file", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-comfy-test-"));
  const fetchImpl = async (url) => {
    if (url.endsWith("/system_stats")) return { ok: true, status: 200 };
    throw new Error(`unexpected ${url}`);
  };
  const service = new ImageService({ dir, fetchImpl });
  await service.init();
  await service.saveProvider({ profileId: "comfy-ping", kind: "comfyui", endpoint: "http://127.0.0.1:8188" });
  const result = await service.testProvider({ providerId: "comfy-ping" });
  assert.equal(result.ok, true);
});

test("OpenAI-compatible provider reads an env credential and saves b64 image", async () => {
  process.env.DSH_TEST_IMAGE_KEY = "sk-test";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-openai-"));
  const fetchImpl = async (url) => {
    if (url.endsWith("/v1/images/generations")) {
      return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const service = new ImageService({ dir, fetchImpl });
    await service.init();
    const work = await service.importText({ title: "API 测试", text: TEXT, characterNames: ["沈砚"] });
    await service.saveProvider({
      profileId: "api-image", kind: "openai-compatible", endpoint: "https://api.example.com",
      model: "image-x", credentialRef: "env:DSH_TEST_IMAGE_KEY",
    });
    const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
    const result = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "api-image" });
    assert.equal(result.job.status, "succeeded");
    assert.equal(result.assets.length, 1);
  } finally {
    delete process.env.DSH_TEST_IMAGE_KEY;
  }
});
