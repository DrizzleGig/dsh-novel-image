/**
 * Deterministic acceptance for dsh-novel-image 0.3a: provider profile, mock
 * job, idempotency, asset result, cancellation on terminal job.
 * No network, no real image model.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ImageService } from "../lib/service.mjs";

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
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-accept-03-"));
  const service = new ImageService({ dir });
  await service.init();
  const work = await service.importText({ title: "0.3a 任务测试", text: TEXT, characterNames: ["沈砚"] });
  const pack = await service.compile({ workId: work.workId, task: "cover", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });

  await check("mock provider 可见", async () => {
    const providers = await service.listProviders();
    assert.equal(providers[0].profileId, "mock");
    return providers.map((provider) => provider.profileId).join(",");
  });

  const submitted = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  await check("提交成功 + 结果入资产库", async () => {
    assert.equal(submitted.job.status, "succeeded");
    assert.equal(submitted.job.result.assetIds.length, 1);
    assert.ok(submitted.asset.assetId);
    return `${submitted.job.jobId} / ${submitted.asset.assetId}`;
  });

  await check("任务事件可追溯", async () => {
    const statuses = submitted.job.events.map((event) => event.status).join("→");
    assert.match(statuses, /submitting→running→succeeded/);
    return statuses;
  });

  const again = await service.submitJob({ workId: work.workId, packId: pack.packId, providerId: "mock" });
  await check("同 pack/provider 幂等，不重复提交", async () => {
    assert.equal(again.duplicate, true);
    assert.equal(again.job.jobId, submitted.job.jobId);
    return again.job.jobId;
  });

  const jobs = await service.listJobs(work.workId);
  await check("任务列表只有一条", async () => {
    assert.equal(jobs.jobs.length, 1);
    return String(jobs.jobs.length);
  });

  const cancelled = await service.cancelJob({ workId: work.workId, jobId: submitted.job.jobId });
  await check("终态任务取消是 no-op", async () => {
    assert.equal(cancelled.status, "succeeded");
    return cancelled.status;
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
