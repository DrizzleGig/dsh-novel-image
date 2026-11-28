/**
 * 0.3b/c deterministic acceptance: ComfyUI + OpenAI-compatible adapters via
 * injected fetch. No real network, no real image model.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ImageService } from "../lib/service.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";
const PNG_BYTES = Uint8Array.from(Buffer.from(MOCK_PNG, "base64")).buffer;

const TEXT = `第1章 雨夜
沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。
`;

const checks = [];
async function check(name, fn) {
  try {
    checks.push({ name, ok: true, detail: await fn() });
  } catch (error) {
    checks.push({ name, ok: false, detail: error instanceof Error ? error.message : String(error) });
  }
}

async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-accept-03b-"));
  const comfyFetch = async (url) => {
    if (url.endsWith("/prompt")) return { ok: true, json: async () => ({ prompt_id: "p1" }) };
    if (url.endsWith("/history/p1")) return { ok: true, json: async () => ({ p1: { outputs: { "9": { images: [{ filename: "a.png", subfolder: "", type: "output" }] } } } }) };
    if (url.includes("/view?")) return { ok: true, headers: { get: () => "image/png" }, arrayBuffer: async () => PNG_BYTES };
    throw new Error(`unexpected ${url}`);
  };
  const service = new ImageService({ dir, fetchImpl: comfyFetch });
  await service.init();
  const work = await service.importText({ title: "0.3b 测试", text: TEXT, characterNames: ["沈砚"] });
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });

  await check("ComfyUI workflow 保存", async () => {
    const record = await service.saveWorkflow({
      workflowId: "w1",
      workflow: { "1": { class_type: "KSampler", inputs: { positive: "{{positive}}", negative: "{{negative}}", width: "{{width}}", height: "{{height}}", seed: "{{seed}}" } } },
    });
    assert.equal(record.workflowId, "w1");
    return "w1";
  });

  await service.saveProvider({ profileId: "local-comfy", kind: "comfyui", endpoint: "http://127.0.0.1:8188", workflowId: "w1" });
  const comfy = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "local-comfy" });
  await check("ComfyUI 提交/轮询/下载/入资产", async () => {
    assert.equal(comfy.job.status, "succeeded");
    assert.equal(comfy.job.result.assetIds.length, 1);
    return comfy.job.jobId;
  });

  process.env.DSH_TEST_IMAGE_KEY = "sk-test";
  const apiFetch = async (url) => {
    if (url.endsWith("/v1/images/generations")) return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
    throw new Error(`unexpected ${url}`);
  };
  const apiService = new ImageService({ dir, fetchImpl: apiFetch });
  await apiService.init();
  await apiService.saveProvider({
    profileId: "api-image", kind: "openai-compatible", endpoint: "https://api.example.com",
    model: "image-x", credentialRef: "env:DSH_TEST_IMAGE_KEY",
  });
  const apiPack = await apiService.compile({ workId: work.workId, task: "cover", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const api = await apiService.submitJob({ workId: work.workId, packId: apiPack.packId, providerId: "api-image" });
  delete process.env.DSH_TEST_IMAGE_KEY;
  await check("OpenAI 兼容 b64 结果 + env Key", async () => {
    assert.equal(api.job.status, "succeeded");
    assert.equal(api.job.result.assetIds.length, 1);
    return api.job.jobId;
  });

  const text = `${TEXT}
第2章 旧identity
三年后，沈砚换了一身玄色劲装，左眉骨的疤被一道面具遮住。
`;
  const plan = await service.incrementalPlan({ workId: work.workId, text });
  await check("增量计划检测新增章节", async () => {
    assert.equal(plan.added.length, 1);
    return JSON.stringify({ added: plan.added.length, staleCanon: plan.staleCanon });
  });

  return { ok: checks.every((item) => item.ok), checks, tempDir: dir };
}

main()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.ok ? 0 : 1;
  })
  .catch((error) => {
    console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }, null, 2));
    process.exitCode = 1;
  });
