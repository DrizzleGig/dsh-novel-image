/**
 * Deterministic acceptance simulation for dsh-novel-image 0.2 (asset/reference
 * and critique comparison). No network, no real model, no image generation.
 */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ImageService } from "../lib/service.mjs";

const FIXTURE = fileURLToPath(new URL("../test/fixtures/draft.png", import.meta.url));
const TEXT = `第1章 雨夜
沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。
顾青岚穿着月白长裙，眼尾一颗小痣。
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
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-accept-02-"));
  const service = new ImageService({ dir });
  await service.init();
  const work = await service.importText({ title: "0.2 资产测试", text: TEXT, characterNames: ["沈砚", "顾青岚"] });
  const canon = await service.getCanon(work.workId);
  const shen = canon.characters.find((character) => character.name === "沈砚");

  const first = await service.importAsset({
    workId: work.workId, path: FIXTURE, characterId: shen.characterId, kind: "face", license: "fixture",
  });
  const second = await service.importAsset({
    workId: work.workId, path: FIXTURE, characterId: shen.characterId, kind: "outfit", license: "fixture",
  });
  await service.setAssetReference({ workId: work.workId, assetId: first.assetId, reference: true });
  await service.setAssetReference({ workId: work.workId, assetId: second.assetId, reference: true });

  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "sd-tags", chapterIndex: 1, characterIds: [shen.characterId] });
  await check("资产导入 + 参考图槽位（SD 上限 2）", async () => {
    assert.equal(pack.output.referencePlan.maxRefs, 2);
    assert.equal(pack.output.referencePlan.slots.length, 2);
    assert.equal(pack.output.referencePlan.slots[0].role, "face");
    return pack.output.referencePlan.slots.map((slot) => slot.role).join(",");
  });

  const over = await service.importAsset({ workId: work.workId, path: FIXTURE, characterId: shen.characterId, kind: "style", license: "fixture" });
  await service.setAssetReference({ workId: work.workId, assetId: over.assetId, reference: true });
  const capped = await service.compile({ workId: work.workId, task: "portrait", profileId: "sd-tags", chapterIndex: 1, characterIds: [shen.characterId] });
  await check("参考图超限被丢弃并告警", async () => {
    assert.equal(capped.output.referencePlan.slots.length, 2);
    assert.ok(capped.output.referencePlan.dropped >= 1);
    assert.ok(capped.warnings.some((warning) => warning.includes("参考图")));
    return `dropped=${capped.output.referencePlan.dropped}`;
  });

  const critiqueDir = path.join(service.root, "works", work.workId, "critiques");
  await fs.mkdir(critiqueDir, { recursive: true });
  const base = {
    critiqueId: "base",
    packId: pack.packId,
    createdAt: "2026-01-01T00:00:00.000Z",
    overall: "major",
    anchorChecks: [
      { anchorId: "a1", character: "沈砚", kind: "mark", expected: "疤", status: "missing" },
      { anchorId: "a2", character: "沈砚", kind: "clothing", expected: "氅", status: "missing" },
    ],
  };
  const next = {
    critiqueId: "next",
    packId: pack.packId,
    createdAt: "2026-01-02T00:00:00.000Z",
    overall: "minor",
    anchorChecks: [
      { anchorId: "a1", character: "沈砚", kind: "mark", expected: "疤", status: "matched" },
      { anchorId: "a2", character: "沈砚", kind: "clothing", expected: "氅", status: "missing" },
    ],
  };
  await fs.writeFile(path.join(critiqueDir, "base.json"), JSON.stringify(base));
  await fs.writeFile(path.join(critiqueDir, "next.json"), JSON.stringify(next));

  const listed = await service.listCritiques({ workId: work.workId, packId: pack.packId });
  await check("审稿历史可列出", async () => {
    assert.equal(listed.critiques.length, 2);
    return listed.critiques.map((item) => item.critiqueId).join(",");
  });

  const comparison = await service.compareCritiques({ workId: work.workId, baseCritiqueId: "base", nextCritiqueId: "next" });
  await check("v1→v2 分类 resolved/persisting", async () => {
    assert.equal(comparison.summary.resolved, 1);
    assert.equal(comparison.summary.persisting, 1);
    assert.equal(comparison.summary.introduced, 0);
    return JSON.stringify(comparison.summary);
  });

  await check("资产绑定角色且参考标记可查", async () => {
    const assets = await service.listAssets(work.workId);
    assert.equal(assets.assets.filter((asset) => asset.reference).length, 3);
    assert.ok(assets.assets.every((asset) => asset.characterId === shen.characterId));
    return `${assets.assets.length} 资产 / 3 参考`;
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
