import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ImageService } from "../lib/service.mjs";
import { splitChapters } from "../lib/source/import.mjs";
import { buildCanonDraft, extractCharacterAnchors, guessCharacterNames, quoteExists } from "../lib/canon/extract.mjs";
import { canonForChapter, readCanon, updateAnchor } from "../lib/canon/store.mjs";
import { resolveInside } from "../lib/core/storage.mjs";
import { compilePack, packMarkdown, pasteBlock } from "../lib/prompt/compile.mjs";
import { normalizeCritique } from "../lib/critique/parse.mjs";
import { buildRevision } from "../lib/critique/revision.mjs";

const TEXT = `第1章 雨夜
沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。他右手三指扣剑，剑鞘上挂着一枚缺角的铜铃。雨落在山寺的瓦上，灯影摇晃。
沈砚说：“走吧。”他没有回头。

第2章 旧identity
三年后，沈砚换了一身玄色劲装，左眉骨的疤被一道面具遮住。他在城门口停下，手指敲了敲剑鞘。
`;

const FIXTURE = fileURLToPath(new URL("./fixtures/draft.png", import.meta.url));

async function tempService() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-"));
  const service = new ImageService({ dir });
  await service.init();
  return { dir, service };
}

test("splitChapters keeps headings and hashes each chapter", () => {
  const chapters = splitChapters(TEXT);
  assert.equal(chapters.length, 2);
  assert.match(chapters[0].title, /第1章/);
  assert.ok(chapters[0].hash.length === 64);
  assert.match(chapters[0].text, /沈砚/);
});

test("importText creates a canon with quoted evidence", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  assert.equal(canon.characters.length, 1);
  assert.ok(canon.characters[0].anchors.length >= 2);
  for (const anchor of canon.characters[0].anchors) {
    assert.ok(anchor.evidence.length > 0, `${anchor.value} missing evidence`);
    assert.ok(anchor.evidence[0].quote.length > 0);
  }
  const locked = canon.characters[0].anchors[0];
  const confirmed = await updateAnchor({
    root: service.root,
    workId: work.workId,
    anchorId: locked.anchorId,
    patch: { status: "confirmed" },
    expectedRevision: canon.revision,
  });
  const updated = await updateAnchor({
    root: service.root,
    workId: work.workId,
    anchorId: locked.anchorId,
    patch: { status: "locked" },
    expectedRevision: confirmed.canon.revision,
  });
  assert.equal(updated.anchor.status, "locked");
  await assert.rejects(
    () => updateAnchor({ root: service.root, workId: work.workId, anchorId: locked.anchorId, patch: { value: "改掉" } }),
    /锁定/,
  );
});

test("extraction is conservative: only sentences containing the name", () => {
  const chapters = splitChapters(TEXT);
  const anchors = extractCharacterAnchors(chapters, "沈砚");
  assert.ok(anchors.length > 0);
  assert.ok(anchors.every((anchor) => anchor.evidence.every((evidence) => evidence.quote.includes("沈砚"))));
  assert.ok(quoteExists("左眉骨一道旧疤", chapters[0].text));
  assert.equal(quoteExists("不存在的疤", chapters[0].text), false);
  const clothing = anchors.find((anchor) => anchor.kind === "clothing");
  assert.equal(clothing.value, "半旧的青灰鹤氅");
  assert.equal(anchors.filter((anchor) => anchor.value === "左眉骨一道旧疤").length, 1);
});

test("guessCharacterNames finds repeated speakers", () => {
  const names = guessCharacterNames(splitChapters(TEXT));
  assert.ok(names.includes("沈砚") || names.length === 0);
});

test("compilePack produces natural, tags, midjourney, comfyui dialects", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const characterId = canon.characters[0].characterId;
  const base = { canon, task: "cover", characterIds: [characterId], chapterIndex: 1, platformId: "qidian", includeDraft: true };

  const natural = compilePack({ ...base, profileId: "natural-zh" });
  assert.match(natural.output.positive, /沈砚/);
  assert.match(natural.output.positive, /标题安全区/);
  assert.doesNotMatch(natural.output.positive, /玄色劲装/);
  assert.match(pasteBlock(natural), /比例：3:4/);

  const tags = compilePack({ ...base, profileId: "sd-tags" });
  assert.match(tags.output.positive, /masterpiece/);
  assert.ok(tags.output.negative.length > 0);

  const mj = compilePack({ ...base, profileId: "midjourney" });
  assert.match(mj.output.positive, /--ar 3:4/);

  const comfy = compilePack({ ...base, profileId: "comfyui" });
  assert.ok(comfy.output.workflowBindings?.positive);
  assert.match(packMarkdown(comfy), /提示词/);
});

test("exportPack refuses a pack compiled before canon changed", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const pack = await service.compile({ workId: work.workId, task: "cover", profileId: "natural-zh", chapterIndex: 1 });
  await service.updateAnchor({
    workId: work.workId,
    anchorId: canon.characters[0].anchors[0].anchorId,
    patch: { status: "confirmed" },
    expectedRevision: canon.revision,
  });
  await assert.rejects(
    () => service.exportPack({ workId: work.workId, packId: pack.packId, format: "text" }),
    /revision|重新编译/,
  );
});

test("rewrite and reject a draft anchor", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const anchor = canon.characters[0].anchors[0];
  const rewritten = await service.updateAnchor({
    workId: work.workId,
    anchorId: anchor.anchorId,
    patch: { value: "改写后的标志" },
    expectedRevision: canon.revision,
  });
  assert.equal(rewritten.anchor.value, "改写后的标志");
  const rejected = await service.updateAnchor({
    workId: work.workId,
    anchorId: anchor.anchorId,
    patch: { status: "rejected" },
    expectedRevision: rewritten.canon.revision,
  });
  assert.equal(rejected.anchor.status, "rejected");
  const pack = await service.compile({
    workId: work.workId,
    task: "portrait",
    profileId: "natural-zh",
    chapterIndex: 1,
    includeDraft: true,
  });
  assert.doesNotMatch(pack.output.positive, /改写后的标志/);
});

test("assets: import, bind reference, compile reference plan", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const characterId = canon.characters[0].characterId;
  const asset = await service.importAsset({
    workId: work.workId,
    path: FIXTURE,
    characterId,
    kind: "face",
    license: "test fixture",
  });
  assert.equal(asset.mime, "image/png");
  assert.equal(asset.kind, "face");
  const listed = await service.listAssets(work.workId);
  assert.equal(listed.assets.length, 1);
  const bound = await service.setAssetReference({ workId: work.workId, assetId: asset.assetId, reference: true });
  assert.equal(bound.reference, true);
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "sd-tags", chapterIndex: 1 });
  assert.equal(pack.output.referencePlan.slots.length, 1);
  assert.equal(pack.output.referencePlan.slots[0].role, "face");
});

test("compareCritiques classifies resolved / persisting / introduced", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const dir = path.join(service.root, "works", work.workId, "critiques");
  await fs.mkdir(dir, { recursive: true });
  const base = {
    critiqueId: "c1",
    packId: "p1",
    createdAt: "2026-01-01T00:00:00.000Z",
    overall: "major",
    anchorChecks: [
      { anchorId: "a1", character: "沈砚", kind: "mark", expected: "疤", status: "missing" },
      { anchorId: "a2", character: "沈砚", kind: "clothing", expected: "氅", status: "missing" },
      { anchorId: "a3", character: "沈砚", kind: "eyes", expected: "眼", status: "matched" },
    ],
  };
  const next = {
    critiqueId: "c2",
    packId: "p1",
    createdAt: "2026-01-02T00:00:00.000Z",
    overall: "minor",
    anchorChecks: [
      { anchorId: "a1", character: "沈砚", kind: "mark", expected: "疤", status: "matched" },
      { anchorId: "a2", character: "沈砚", kind: "clothing", expected: "氅", status: "missing" },
      { anchorId: "a3", character: "沈砚", kind: "eyes", expected: "眼", status: "wrong" },
    ],
  };
  await fs.writeFile(path.join(dir, "c1.json"), JSON.stringify(base));
  await fs.writeFile(path.join(dir, "c2.json"), JSON.stringify(next));
  const cmp = await service.compareCritiques({ workId: work.workId, baseCritiqueId: "c1", nextCritiqueId: "c2" });
  assert.equal(cmp.summary.resolved, 1);
  assert.equal(cmp.summary.persisting, 1);
  assert.equal(cmp.summary.introduced, 1);
});

test("style analysis stores a profile and feeds compile", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-style-"));
  const llm = {
    async listModels() { return []; },
    async *stream() {
      yield { type: "text-delta", text: JSON.stringify({
        vision: true,
        name: "冷调电影封面",
        medium: "冷调写实摄影",
        palette: ["#2b3a42", "#c58a3d"],
        composition: "人物左侧三分之一，右侧留标题区",
        titleArea: "右侧竖排",
        subjectPlacement: "左侧半身",
        typography: "无衬线粗体",
        lighting: "冷色侧光",
        rendering: "胶片颗粒",
        genreCues: ["悬疑", "都市"],
        promptPrefix: "cinematic cold-tone cover, film grain",
        promptNegative: "塑料皮肤, 过度锐化",
        layoutNotes: "标题放右侧，避开人物脸",
        confidence: 0.7,
      }) };
      yield { type: "finish", reason: { kind: "stop" } };
    },
  };
  const service = new ImageService({
    dir,
    llm,
    ctx: {
      attachments: { async saveImages() { return [{ attachmentId: "sha256:style", mediaType: "image/png", bytes: 452, width: 64, height: 64 }]; } },
      agentDefaultModel: { currentSelection: () => ({ provider: "mock", model: "mock-vision" }) },
    },
  });
  await service.init();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const asset = await service.importAsset({ workId: work.workId, dataBase64: (await fs.readFile(FIXTURE)).toString("base64"), mime: "image/png", kind: "cover" });
  const profile = await service.analyzeStyle({ workId: work.workId, assetId: asset.assetId });
  assert.equal(profile.name, "冷调电影封面");
  assert.match(profile.promptPrefix, /film grain/);
  const listed = await service.listStyles(work.workId);
  assert.equal(listed.styles.length, 1);
  const pack = await service.compile({ workId: work.workId, task: "cover", profileId: "natural-zh", chapterIndex: 1, styleId: profile.styleId });
  assert.match(pack.output.positive, /film grain/);
  assert.equal(pack.provenance.styleProfileId, profile.styleId);
});

test("character variant replaces base anchors in its chapter range", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon = await service.getCanon(work.workId);
  const character = canon.characters[0];
  await service.addVariant({
    workId: work.workId,
    characterId: character.characterId,
    label: "换装",
    fromChapter: 2,
    toChapter: 2,
    reason: "三年后",
    anchors: [{ kind: "clothing", value: "玄色劲装", status: "confirmed", evidence: [{ chapterId: "c0002", chapterIndex: 2, quote: "三年后，沈砚换了一身玄色劲装" }] }],
    expectedRevision: canon.revision,
  });
  const ch1 = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  const ch2 = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 2, includeDraft: true });
  assert.doesNotMatch(ch1.output.positive, /玄色劲装/);
  assert.match(ch2.output.positive, /玄色劲装/);
});

test("coverPlan gives safe area and risks", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "一个非常非常长的书名测试封面构图与副标题", text: TEXT, characterNames: ["沈砚"] });
  const plan = await service.coverPlan({ workId: work.workId, platformId: "qidian", layout: "top", title: "一个非常非常长的书名测试封面构图与副标题" });
  assert.equal(plan.platform.width, 600);
  assert.equal(plan.safeArea.titleZone, "top");
  assert.equal(plan.layout, "top");
  assert.ok(plan.risks.some((risk) => risk.includes("书名")));
  assert.ok(plan.checklist.length > 0);
});

test("sheet task compiles a turnaround composition", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const pack = await service.compile({ workId: work.workId, task: "sheet", profileId: "natural-zh", chapterIndex: 1, includeDraft: true });
  assert.equal(pack.task, "sheet");
  assert.match(pack.output.positive, /三视图|正面/);
});

test("re-extract preserves locked anchors via merge", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  let canon = await service.getCanon(work.workId);
  const anchor = canon.characters[0].anchors[0];
  const confirmed = await service.updateAnchor({ workId: work.workId, anchorId: anchor.anchorId, patch: { status: "confirmed" }, expectedRevision: canon.revision });
  canon = confirmed.canon;
  const locked = await service.updateAnchor({ workId: work.workId, anchorId: anchor.anchorId, patch: { status: "locked" }, expectedRevision: canon.revision });
  canon = locked.canon;
  const after = await service.extractCanon({ workId: work.workId, expectedRevision: canon.revision, characterNames: ["沈砚"] });
  const preserved = after.characters[0].anchors.find((item) => item.anchorId === anchor.anchorId);
  assert.ok(preserved);
  assert.equal(preserved.status, "locked");
});

test("applyIncremental updates chapters and re-extracts without losing locks", async () => {
  const { service } = await tempService();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  let canon = await service.getCanon(work.workId);
  const anchor = canon.characters[0].anchors[0];
  const confirmed = await service.updateAnchor({ workId: work.workId, anchorId: anchor.anchorId, patch: { status: "confirmed" }, expectedRevision: canon.revision });
  canon = confirmed.canon;
  const locked = await service.updateAnchor({ workId: work.workId, anchorId: anchor.anchorId, patch: { status: "locked" }, expectedRevision: canon.revision });
  canon = locked.canon;
  const text = `${TEXT}
第3章 新章
沈砚出城，风更冷了。
`;
  const result = await service.applyIncremental({ workId: work.workId, text, reextract: true, maxChapterIndex: 3, expectedRevision: canon.revision });
  assert.equal(result.applied, true);
  assert.equal(result.work.chapterCount, 3);
  assert.equal(result.reextracted, true);
  const next = await service.getCanon(work.workId);
  const preserved = next.characters[0].anchors.find((item) => item.anchorId === anchor.anchorId);
  assert.ok(preserved);
  assert.equal(preserved.status, "locked");
});

test("host tool image paths outside the workspace are rejected", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-path-"));
  const service = new ImageService({ dir, ctx: {} });
  await service.init();
  const work = await service.importText({ title: "路径测试", text: TEXT, characterNames: ["沈砚"] });
  await assert.rejects(() => service.importAsset({ workId: work.workId, path: FIXTURE, kind: "face" }), /工作区/);
});

test("resolveInside rejects symlink components", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-link-"));
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-outside-"));
  const link = path.join(root, "link");
  try {
    await fs.symlink(outside, link, "junction");
  } catch (error) {
    if (["EPERM", "EACCES", "ENOSYS"].includes(error?.code)) {
      t.skip(`symlink unavailable: ${error.code}`);
      return;
    }
    throw error;
  }
  assert.throws(() => resolveInside(root, "link", "x"), /符号链接/);
});

test("canonForChapter filters anchors by chapter note", () => {  const canon = {
    workId: "w",
    maxChapterIndex: 10,
    characters: [
      {
        characterId: "c1",
        name: "沈砚",
        anchors: [
          { anchorId: "a1", kind: "mark", value: "旧疤", status: "confirmed", evidence: [{ chapterIndex: 1, chapterId: "c1", quote: "旧疤" }] },
          { anchorId: "a2", kind: "clothing", value: "面具", status: "confirmed", evidence: [{ chapterIndex: 3, chapterId: "c3", quote: "面具" }], fromChapter: 3 },
          { anchorId: "a3", kind: "clothing", value: "后文才换的衣服", status: "confirmed", evidence: [{ chapterIndex: 3, chapterId: "c3", quote: "后文才换的衣服" }] },
        ],
      },
    ],
    scenes: [
      { sceneId: "s1", chapterIndex: 1 },
      { sceneId: "s2", chapterIndex: 5 },
    ],
  };
  const early = canonForChapter(canon, 2);
  assert.deepEqual(early.characters[0].anchors.map((anchor) => anchor.anchorId), ["a1"]);
  assert.equal(early.scenes.length, 1);
});

test("critique requires every locked anchor and drops invented ids", () => {
  const canon = {
    workId: "w",
    maxChapterIndex: 3,
    characters: [
      {
        characterId: "c1",
        name: "沈砚",
        anchors: [
          { anchorId: "a1", kind: "mark", value: "旧疤", status: "locked", evidence: [] },
          { anchorId: "a2", kind: "clothing", value: "青灰鹤氅", status: "confirmed", evidence: [] },
        ],
      },
    ],
    scenes: [],
  };
  const pack = { output: { positive: "x", negative: "" }, brief: {}, task: "portrait", target: { profileId: "natural-zh" } };
  const report = normalizeCritique(
    {
      vision: true,
      overall: "minor",
      anchorChecks: [{ anchorId: "a2", status: "matched", severity: "info", observed: "青灰", note: "" }],
      compositionChecks: [],
      styleChecks: [],
      keep: ["整体构图"],
      fix: ["衣服再旧一点"],
      add: [],
      unclear: [],
      summary: "基本可用",
    },
    { canon, pack },
  );
  const locked = report.anchorChecks.find((check) => check.anchorId === "a1");
  assert.ok(locked, "missing locked anchor should be backfilled");
  assert.equal(locked.status, "unclear");
  assert.equal(locked.severity, "major");
  assert.ok(report.warnings.some((warning) => warning.includes("锁定锚点")));
});

test("critique rejects a model that did not see the image", () => {
  assert.throws(
    () => normalizeCritique({ vision: false }, { canon: { characters: [] }, pack: {} }),
    /没有看到图片|vision-unavailable/,
  );
});

test("revision produces keep/fix and edit/regenerate prompts", () => {
  const pack = {
    packId: "p1",
    task: "cover",
    target: { profileId: "natural-zh" },
    output: { positive: "古风封面，沈砚", negative: "文字" },
  };
  const critique = {
    critiqueId: "c1",
    overall: "major",
    anchorChecks: [
      { character: "沈砚", kind: "mark", expected: "左眉骨旧疤", status: "missing", severity: "major", locked: true },
      { character: "沈砚", kind: "clothing", expected: "青灰鹤氅", status: "matched", severity: "info", locked: false },
    ],
    styleChecks: [{ kind: "ai-feel", status: "warn", note: "皮肤太塑料" }],
    compositionChecks: [{ kind: "title-safe-area", status: "bad", note: "标题区被脸占了" }],
    keep: [],
    fix: [],
    add: [],
    unclear: [],
    warnings: [],
  };
  const revision = buildRevision({ critique, pack, mode: "edit" });
  assert.match(revision.editPrompt, /保留/);
  assert.match(revision.editPrompt, /补上/);
  assert.match(revision.editPrompt, /标题安全区/);
  assert.match(revision.regeneratePrompt, /修正要求/);
  assert.ok(revision.warnings.some((warning) => warning.includes("标题安全区")));
});

const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=";

test("importDraft → critiqueDraft → reviseDraft works with a mock vision model", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dsh-novel-image-vision-"));
  const llm = {
    async listModels(provider) {
      assert.equal(provider, "p");
      return [];
    },
    async *stream() {
      yield {
        type: "text-delta",
        text: JSON.stringify({
          vision: true,
          overall: "major",
          anchorChecks: [
            { anchorId: "PLACEHOLDER", status: "missing", severity: "major", observed: "没看到疤", note: "疤缺失" },
          ],
          compositionChecks: [{ kind: "title-safe-area", status: "bad", note: "标题区被脸占了" }],
          styleChecks: [{ kind: "ai-feel", status: "warn", note: "皮肤太塑料" }],
          keep: ["人物姿态"],
          fix: ["补疤"],
          add: [],
          unclear: [],
          summary: "差一点",
        }),
      };
      yield { type: "finish", reason: { kind: "stop" } };
    },
  };
  const attachments = {
    async saveImages() {
      return [{ attachmentId: "sha256:test", mediaType: "image/png", bytes: 68, width: 1, height: 1 }];
    },
  };
  const service = new ImageService({
    dir,
    llm,
    ctx: { attachments, agentDefaultModel: { currentSelection: () => ({ provider: "p", model: "m" }) } },
  });
  await service.init();
  const work = await service.importText({ title: "雨夜", text: TEXT, characterNames: ["沈砚"] });
  const canon0 = await service.getCanon(work.workId);
  const lockedAnchor = canon0.characters[0].anchors[0];
  const confirmed = await service.updateAnchor({
    workId: work.workId,
    anchorId: lockedAnchor.anchorId,
    patch: { status: "confirmed" },
    expectedRevision: canon0.revision,
  });
  await service.updateAnchor({
    workId: work.workId,
    anchorId: lockedAnchor.anchorId,
    patch: { status: "locked" },
    expectedRevision: confirmed.canon.revision,
  });
  const pack = await service.compile({ workId: work.workId, task: "portrait", profileId: "natural-zh", chapterIndex: 1 });
  // The mock model cannot know the generated anchor id; replace it with the real one.
  const originalStream = llm.stream.bind(llm);
  llm.stream = async function* () {
    for await (const chunk of originalStream()) {
      if (chunk.type === "text-delta") {
        yield { ...chunk, text: chunk.text.replace("PLACEHOLDER", lockedAnchor.anchorId) };
      } else {
        yield chunk;
      }
    }
  };
  const draft = await service.importDraft({ workId: work.workId, packId: pack.packId, dataBase64: ONE_PIXEL_PNG, mime: "image/png" });
  const critique = await service.critiqueDraft({ workId: work.workId, draftId: draft.draftId, packId: pack.packId });
  assert.equal(critique.vision, true);
  assert.equal(critique.anchorChecks[0].anchorId, lockedAnchor.anchorId);
  assert.equal(critique.anchorChecks[0].status, "missing");
  const revision = await service.reviseDraft({ workId: work.workId, critiqueId: critique.critiqueId, packId: pack.packId, mode: "edit" });
  assert.match(revision.editPrompt, /补上/);
  assert.ok(
    revision.editPrompt.includes("标题区") || revision.warnings.some((warning) => warning.includes("标题安全区")),
  );
});
