/**
 * 0.4 deterministic acceptance: OpenAI-compatible edit, provider test, retry
 * guard. No real network.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ImageService } from "../lib/service.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";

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
  process.env.DSH_TEST_IMAGE_KEY = "sk-test";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-accept-04-"));
  let editBody = null;
  const fetchImpl = async (url, options = {}) => {
    if (url.endsWith("/v1/images/edits")) {
      editBody = options.body;
      return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
    }
    throw new Error(`unexpected ${url}`);
  };
  const service = new ImageService({ dir, fetchImpl });
  await service.init();
  const work = await service.importText({ title: "0.4 测试", text: TEXT, characterNames: ["沈砚"] });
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
  await check("OpenAI 兼容编辑（单参考图）", async () => {
    assert.equal(result.job.status, "succeeded");
    assert.ok(editBody instanceof FormData);
    assert.ok(editBody.get("image"));
    return result.job.jobId;
  });

  const tested = await service.testProvider({ providerId: "mock" });
  await check("provider 连接测试（mock）", async () => {
    assert.equal(tested.ok, true);
    return tested.detail;
  });

  await check("成功任务不可重试", async () => {
    await assert.rejects(() => service.retryJob({ workId: work.workId, jobId: result.job.jobId }), /只有失败/);
    return "rejected";
  });

  delete process.env.DSH_TEST_IMAGE_KEY;
  return { ok: checks.every((item) => item.ok), checks, tempDir: dir };
}

main()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.ok ? 0 : 1;
  })
  .catch((error) => {
    delete process.env.DSH_TEST_IMAGE_KEY;
    console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }, null, 2));
    process.exitCode = 1;
  });
