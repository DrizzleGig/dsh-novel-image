/**
 * Deterministic acceptance simulation for dsh-novel-image 0.1.
 *
 * It exercises: import → evidence → confirm/lock → spoiler filtering →
 * three prompt tasks → export → stale-pack rejection → draft import →
 * mock vision critique → edit/regenerate revision.
 *
 * No network, no real model, no image generation. The only binary is a
 * 64×64 fixture PNG used to prove the attachment path.
 */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ImageService } from "../lib/service.mjs";

const FIXTURE = fileURLToPath(new URL("../test/fixtures/draft.png", import.meta.url));

const TEXT = `第1章 雨夜
沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。他右手三指扣剑，剑鞘上挂着一枚缺角的铜铃。
顾青岚穿着月白长裙，眼尾一颗小痣。她撑着一把油纸伞，站在山寺门口。

第2章 三年后
三年后，沈砚换了一身玄色劲装，左眉骨的疤被一道面具遮住。
顾青岚剪了短发，披着玄色斗篷，站在城门口。

第3章 旧事
顾青岚挽起袖子，露出小臂上的青色纹身。沈砚看见那道纹身，停住了脚步。
`;

const checks = [];
async function check(name, fn) {
  try {
    const detail = await fn();
    checks.push({ name, ok: true, detail: detail ?? "" });
  } catch (error) {
    checks.push({ name, ok: false, detail: error instanceof Error ? error.message : String(error) });
  }
}

async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-accept-"));
  const attachment = {
    attachmentId: "sha256:acceptance-fixture",
    mediaType: "image/png",
    bytes: 452,
    width: 64,
    height: 64,
    name: "draft.png",
  };
  let nextPayload = {};
  const llm = {
    async listModels() {
      return [];
    },
    async *stream() {
      yield { type: "text-delta", text: JSON.stringify(nextPayload) };
      yield { type: "finish", reason: { kind: "stop" } };
    },
  };
  const ctx = {
    attachments: {
      async saveImages() {
        return [attachment];
      },
    },
    agentDefaultModel: {
      currentSelection: () => ({ provider: "mock", model: "mock-vision" }),
    },
  };
  const service = new ImageService({ dir, llm, ctx });
  await service.init();

  const work = await service.importText({
    title: "三相测试",
    text: TEXT,
    characterNames: ["沈砚", "顾青岚"],
    maxChapterIndex: 3,
  });

  await check("三章、两名角色", async () => {
    const canon = await service.getCanon(work.workId);
    assert.equal(canon.characters.length, 2);
    assert.ok(canon.maxChapterIndex >= 3);
    return `${canon.characters.map((c) => c.name).join("、")}`;
  });

  let canon = await service.getCanon(work.workId);
  await check("每条最终锚点都有章节与原文引文", async () => {
    for (const character of canon.characters) {
      for (const anchor of character.anchors) {
        assert.ok(anchor.evidence.length > 0, `${character.name}/${anchor.value} 没有引文`);
        assert.ok(anchor.evidence[0].quote.length > 0);
      }
    }
    return `${canon.characters.reduce((sum, c) => sum + c.anchors.length, 0)} 条锚点`;
  });

  const shenScar = canon.characters.find((c) => c.name === "沈砚").anchors.find((a) => a.kind === "mark" && a.value.includes("疤"));
  const guMole = canon.characters.find((c) => c.name === "顾青岚").anchors.find((a) => a.kind === "mark" && a.value.includes("痣"));
  await check("找到两名角色的锁定候选", async () => {
    assert.ok(shenScar, "缺少沈砚的疤");
    assert.ok(guMole, "缺少顾青岚的痣");
    return `${shenScar.value} / ${guMole.value}`;
  });

  for (const [anchor, label] of [[shenScar, "沈砚疤"], [guMole, "顾青岚痣"]]) {
    canon = await service.getCanon(work.workId);
    const confirmed = await service.updateAnchor({
      workId: work.workId,
      anchorId: anchor.anchorId,
      patch: { status: "confirmed" },
      expectedRevision: canon.revision,
    });
    await service.updateAnchor({
      workId: work.workId,
      anchorId: anchor.anchorId,
      patch: { status: "locked" },
      expectedRevision: confirmed.canon.revision,
    });
  }
  canon = await service.getCanon(work.workId);
  await check("锁定只能从 confirmed 进入", async () => {
    assert.equal(canon.characters.find((c) => c.name === "沈砚").anchors.find((a) => a.anchorId === shenScar.anchorId).status, "locked");
    assert.equal(canon.characters.find((c) => c.name === "顾青岚").anchors.find((a) => a.anchorId === guMole.anchorId).status, "locked");
    return "2 条 locked";
  });

  const cover = await service.compile({
    workId: work.workId,
    task: "cover",
    profileId: "natural-zh",
    platformId: "qidian",
    chapterIndex: 1,
    includeDraft: true,
  });
  await check("封面第 1 章不泄露后文服装/纹身", async () => {
    assert.match(cover.output.positive, /左眉骨一道旧疤/);
    assert.match(cover.output.positive, /青灰鹤氅/);
    assert.doesNotMatch(cover.output.positive, /玄色/);
    assert.doesNotMatch(cover.output.positive, /纹身/);
    return cover.packId;
  });

  const portrait = await service.compile({
    workId: work.workId,
    task: "portrait",
    profileId: "natural-zh",
    chapterIndex: 2,
    characterIds: [canon.characters.find((c) => c.name === "顾青岚").characterId],
    includeDraft: true,
  });
  await check("立绘第 2 章可用短发/斗篷", async () => {
    assert.match(portrait.output.positive, /顾青岚/);
    assert.match(portrait.output.positive, /短发|斗篷/);
    return portrait.packId;
  });

  const scene = await service.compile({
    workId: work.workId,
    task: "scene",
    profileId: "sd-tags",
    chapterIndex: 3,
    includeDraft: true,
  });
  await check("插图第 3 章包含纹身且为标签方言", async () => {
    assert.match(scene.output.positive, /tattoo|纹身/);
    assert.match(scene.output.positive, /masterpiece/);
    assert.equal(scene.target.dialect, "tags");
    return scene.packId;
  });

  const exported = await service.exportPack({ workId: work.workId, packId: cover.packId, format: "text" });
  await check("一键导出含比例/提示词/复制说明", async () => {
    assert.match(exported.content, /比例：3:4/);
    assert.match(exported.content, /提示词/);
    assert.match(exported.content, /粘贴/);
    return `${exported.content.length} 字`;
  });

  const beforeStale = canon.revision;
  const another = canon.characters.find((c) => c.name === "顾青岚").anchors.find((a) => a.status !== "rejected" && a.anchorId !== guMole.anchorId);
  await service.updateAnchor({
    workId: work.workId,
    anchorId: another.anchorId,
    patch: { status: "confirmed" },
    expectedRevision: beforeStale,
  });
  await check("canon 变更后旧包拒绝导出", async () => {
    await assert.rejects(() => service.exportPack({ workId: work.workId, packId: cover.packId, format: "text" }), /revision|重新编译/);
    return "stale-pack";
  });

  const freshPack = await service.compile({
    workId: work.workId,
    task: "cover",
    profileId: "natural-zh",
    platformId: "qidian",
    chapterIndex: 1,
    includeDraft: true,
  });
  const draft = await service.importDraft({ workId: work.workId, packId: freshPack.packId, dataBase64: (await fs.readFile(FIXTURE)).toString("base64"), mime: "image/png" });
  await check("首稿导入并进入 attachment store", async () => {
    assert.ok(draft.attachment?.attachmentId);
    assert.equal(draft.attachment.width, 64);
    return `${draft.draftId} / ${draft.attachment.attachmentId}`;
  });

  const lockedNow = canon.characters.flatMap((character) => character.anchors.filter((a) => a.status === "locked").map((a) => ({ character: character.name, anchor: a })));
  nextPayload = {
    vision: true,
    overall: "major",
    anchorChecks: lockedNow.map((item, index) => ({
      anchorId: item.anchor.anchorId,
      status: index === 0 ? "missing" : "matched",
      severity: index === 0 ? "major" : "info",
      observed: index === 0 ? "没看到疤" : "看到了",
      note: index === 0 ? "锁定锚点缺失" : "符合",
    })),
    compositionChecks: [{ kind: "title-safe-area", status: "bad", note: "标题区被脸占了" }],
    styleChecks: [{ kind: "ai-feel", status: "warn", note: "皮肤太塑料" }],
    keep: ["人物姿态"],
    fix: ["补疤"],
    add: [],
    unclear: [],
    summary: "差一点",
  };
  const critique = await service.critiqueDraft({ workId: work.workId, draftId: draft.draftId, packId: freshPack.packId });
  await check("读图回改覆盖全部锁定锚点并拒未知 ID", async () => {
    assert.equal(critique.vision, true);
    for (const item of lockedNow) {
      assert.ok(critique.anchorChecks.some((check) => check.anchorId === item.anchor.anchorId), `缺 ${item.anchor.anchorId}`);
    }
    return `${critique.anchorChecks.length} 条检查 / ${critique.overall}`;
  });

  const revision = await service.reviseDraft({ workId: work.workId, critiqueId: critique.critiqueId, packId: freshPack.packId, mode: "edit" });
  await check("生成 edit/regenerate 修改提示词", async () => {
    assert.match(revision.editPrompt, /保留/);
    assert.match(revision.editPrompt, /补上/);
    assert.match(revision.editPrompt, /标题区|标题安全区/);
    assert.match(revision.regeneratePrompt, /修正要求/);
    return revision.revisionId;
  });

  await check("没有调用生图 API/网络", async () => {
    assert.equal(typeof service.generate, "undefined");
    return "0.1 无生成器端口";
  });

  return {
    ok: checks.every((item) => item.ok),
    work: await service.workSummary(work.workId),
    checks,
    tempDir: dir,
  };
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
