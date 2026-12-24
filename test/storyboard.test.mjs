import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ImageService } from "../lib/service.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";
import { splitChapters } from "../lib/source/import.mjs";

async function setup(t, options = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "image-story-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return new ImageService({ dir, fetchImpl: async () => { throw Error("offline"); }, ...options }).init();
}
const long = "第一章 江畔\n" + "天色暗了。".repeat(640) + "沈砚穿着青色长袍。\n第二章 归途\n沈砚换上红色披风。";
const portrait = (s, workId, chapterIndex, extra = {}) =>
  s.compile({ workId, chapterIndex, task: "portrait", profileId: "natural-zh", includeDraft: true, ...extra });

test("logical chapters keep the entire long tail without revealing the next chapter", async t => {
  const s = await setup(t);
  const { workId } = await s.importText({ text: long, characterNames: ["沈砚"], maxChapterIndex: 1 });
  const work = await s.getWork(workId);
  assert.equal(work.chapterCount, 1);
  assert.equal(work.chapters[0].segments, 2);
  assert.match(await s.readChapter(workId, "c0001"), /青色长袍/);
  assert.doesNotMatch(JSON.stringify(await s.getCanon(workId)), /红色披风/);
  const plan = await s.incrementalPlan({ workId, text: long });
  assert.equal(plan.excludedChapters, 1);
  assert.equal(plan.changedCount, 0);
  await assert.rejects(portrait(s, workId, 2), { code: "spoiler-blocked" });
  await s.applyIncremental({ workId, expectedRevision: 1, maxChapterIndex: 2, text: long, reextract: true });
  assert.match((await portrait(s, workId, 1)).output.positive, /青色长袍/);
  assert.doesNotMatch((await portrait(s, workId, 1)).output.positive, /红色披风/);
  assert.match((await portrait(s, workId, 2)).output.positive, /红色披风/);
  assert.equal(splitChapters("第一章 同名\n甲。\n第一章 同名\n乙。").length, 2);
});

test("legacy merges require a matching preview, preserve evidence and invalidate old packs", async t => {
  const s = await setup(t);
  const { workId } = await s.importText({ text: long, characterNames: ["沈砚"], legacy: true });
  const before = await s.getCanon(workId);
  assert.equal(before.maxChapterIndex, 3);
  const original = await portrait(s, workId, 2);
  const actor = before.characters[0];
  const { canon } = await s.addVariant({ workId, expectedRevision: 1, characterId: actor.characterId, label: "换装", fromChapter: 3 });
  const preview = await s.chapterMap({ workId, join: [2] });
  assert.deepEqual(preview.rows.map(r => r.next), [1, 1, 2]);
  assert.equal((await s.getWork(workId)).chapterCount, 3);
  await assert.rejects(s.chapterMap({ workId, join: [3] }), { code: "bad-map" });
  await assert.rejects(s.chapterMap({ workId, join: [], confirm: preview.token, expectedRevision: canon.revision }), { code: "revision-conflict" });
  const done = await s.chapterMap({ workId, join: [2], confirm: preview.token, expectedRevision: canon.revision });
  assert.equal(done.count, 2);
  const saved = await new ImageService({ dir: s.dir }).getCanon(workId);
  assert.equal(saved.characters[0].variants[0].fromChapter, 2);
  assert.equal(saved.characters[0].anchors.find(a => a.value.includes("青色")).evidence[0].chapterId, "c0001");
  assert.equal(JSON.parse(await fs.readFile(path.join(s.root, "works", workId, "backups", done.backup))).chapters.length, 3);
  await assert.rejects(s.exportPack({ workId, packId: original.packId }), { code: "stale-pack" });
});

const pairText = "第一章 雨夜\n沈砚披着青灰鹤氅。白露穿着白色长裙。沈砚见白露撑着纸伞。沈砚与白露握着短剑。阿砚一头乌黑长发。沈砚与白露在雨夜桥上相遇。\n第二章 山门\n白露换上红色披风。沈砚与白露冒雪到山门外。";
async function pair(t) {
  const s = await setup(t);
  const { workId } = await s.importText({ text: pairText, characterNames: ["沈砚", "白露"] });
  const view = await s.getCanon(workId);
  const [a, b] = view.characters;
  const sceneIds = view.illustrations.map(i => i.sceneId);
  const request = { workId, task: "scene", profileId: "natural-zh", includeDraft: true,
    chapterIndex: 1, sceneId: sceneIds[0], characterIds: [b.characterId, a.characterId], strictCast: true };
  return { s, workId, a, b, sceneIds, view, request };
}

test("ownership, ignore and alias decisions survive re-extraction and do not leak through scene summaries", async t => {
  const { s, workId, a, b, view } = await pair(t);
  const [umbrella, sword] = view.pendingOwnership;
  assert.equal(view.pendingOwnership.length, 2);
  assert.ok(![...a.anchors, ...b.anchors].some(i => i.kind === "prop"));
  const assign = { workId, action: "assign", key: umbrella.key, value: "右手持伞", characterId: b.characterId, expectedRevision: 1 };
  await assert.rejects(s.reviewIdentity({ ...assign, characterId: "missing" }), { code: "character-not-found" });
  await s.reviewIdentity(assign);
  await assert.rejects(s.reviewIdentity(assign), { code: "revision-conflict" });
  await s.reviewIdentity({ workId, action: "ignore", key: sword.key, expectedRevision: 2 });
  const alias = { workId, action: "aliases", expectedRevision: 3, characterId: a.characterId };
  for (const names of ["白露", "后文才有"]) await assert.rejects(s.reviewIdentity({ ...alias, names }), { code: "bad-alias" });
  await s.reviewIdentity({ ...alias, names: "阿砚" });
  const next = await s.extractCanon({ workId, expectedRevision: 4, characterNames: [a.name, b.name] });
  assert.equal(next.pendingOwnership.length, 0);
  assert.deepEqual(next.characters[0].aliases, ["阿砚"]);
  assert.ok(next.characters[0].anchors.some(i => i.kind === "hair"));
  assert.ok(next.characters[1].anchors.some(i => i.value === "右手持伞" && i.status === "confirmed"));
  const pack = await portrait(s, workId, 1, { task: "scene", sceneId: next.illustrations[0].sceneId });
  assert.doesNotMatch(pack.output.positive, /短剑|撑着纸伞/);
  assert.match(pack.output.positive, /右手持伞/);
});

test("exact scene, shot, chapter and ordered cast are enforced", async t => {
  const { s, b, sceneIds, request } = await pair(t);
  const pack = await s.compile({ ...request, shot: "pov" });
  assert.match(pack.output.positive, /第一人称.*白露、沈砚/);
  assert.doesNotMatch(pack.output.positive, /红色披风|短剑/);
  const solo = await s.compile({ ...request, characterIds: [b.characterId] });
  assert.doesNotMatch(solo.output.positive, /沈砚/);
  for (const [params, code] of [
    [{ shot: "typo" }, "bad-shot"], [{ sceneId: sceneIds[1] }, "scene-unavailable"],
    [{ task: "cover" }, "scene-unavailable"], [{ characterIds: ["ghost"] }, "cast-unavailable"],
    [{ expectedRevision: 0 }, "revision-conflict"],
  ]) await assert.rejects(s.compile({ ...request, ...params }), { code });
  await s.updateAnchor({ workId: request.workId, anchorId: b.anchors[0].anchorId, expectedRevision: 1, patch: { status: "rejected" } });
  await assert.rejects(s.compile(request), { code: "scene-rejected" });
});

test("a wardrobe variant reports a locked override, source and overlapping ranges at the right chapter", async t => {
  const { s, workId, a } = await pair(t);
  const anchor = a.anchors.find(v => v.kind === "clothing");
  for (const [revision, status] of [[1, "confirmed"], [2, "locked"]]) {
    await s.updateAnchor({ workId, anchorId: anchor.anchorId, expectedRevision: revision, patch: { status } });
  }
  const v = { workId, characterId: a.characterId, fromChapter: 2 };
  await s.addVariant({ ...v, expectedRevision: 3, label: "夜行" });
  const { variant } = await s.addVariant({ ...v, expectedRevision: 4, label: "夜归" });
  const updated = variant.anchors.find(v => v.kind === "clothing");
  await s.updateAnchor({ workId, anchorId: updated.anchorId, expectedRevision: 5, patch: { unlock: true, value: "藏蓝斗篷", status: "confirmed" } });
  const check = async chapter => (await portrait(s, workId, chapter)).continuity.find(c => c.characterId === a.characterId);
  assert.equal((await check(1)).changes.length, 0);
  const report = await check(2);
  assert.match(report.warnings.join(), /重叠/);
  assert.match(report.warnings.join(), /锁定/);
  assert.deepEqual(report.changes[0].to, ["藏蓝斗篷"]);
  assert.match(report.changes[0].from.join(), /青灰鹤氅/);
});

test("book plan is durable, detects conflicts, deduplicates, edits and never dispatches", async t => {
  const { s, workId, sceneIds } = await pair(t);
  const base = { workId, expectedRevision: 1, sceneIds, price: 0.43, shot: "wide", includeDraft: true };
  const add = { ...base, action: "add", boardRevision: 0 };
  await assert.rejects(s.storyboard({ ...add, price: -1 }), { code: "bad-cost" });
  const board = await s.storyboard(add);
  assert.equal(board.items.length, 2);
  await assert.rejects(s.storyboard(add), { code: "revision-conflict" });
  await assert.rejects(s.storyboard({ ...add, boardRevision: 1 }), { code: "duplicate-item" });
  const itemId = board.items[0].itemId;
  const edit = await s.storyboard({ ...base, action: "replace", boardRevision: 1, price: 0, itemId, sceneIds: [sceneIds[0]], characterIds: [] });
  assert.equal(edit.items[0].price, 0);
  const prepared = await s.storyboard({ ...base, action: "prepareAll", boardRevision: 2 });
  assert.ok(prepared.items.every(i => i.packId));
  const other = new ImageService({ dir: s.dir });
  assert.deepEqual(await other.storyboard({ workId }), prepared);
  const { pack } = await other.openPack({ workId, packId: prepared.items[0].packId });
  assert.deepEqual(pack.input.characterIds, []);
  assert.equal(pack.input.shot, "wide");
  assert.equal((await s.listJobs(workId)).jobs.length, 0);
  await s.extractCanon({ workId, expectedRevision: 1, characterNames: ["沈砚", "白露"] });
  const stale = await other.storyboard({ workId });
  assert.deepEqual(stale.items[0], { itemId, stale: true });
  await assert.rejects(s.openPack({ workId, packId: pack.packId }), { code: "stale-pack" });
  assert.equal((await s.storyboard({ workId, action: "remove", expectedRevision: 2, boardRevision: 3, itemId })).items.length, 1);
});

test("withdrawn or replaced references cannot be revived from a saved illustration", async t => {
  const { s, workId, a, request } = await pair(t);
  const asset = await s.importAsset({ workId, kind: "face", characterId: a.characterId, dataBase64: MOCK_PNG });
  const input = { workId, assetId: asset.assetId };
  await s.setAssetReference({ ...input, reference: true });
  const pack = await s.compile({ ...request, profileId: "comfyui" });
  assert.equal(pack.output.referencePlan.slots.length, 1);
  const open = () => s.openPack({ workId, packId: pack.packId });
  await open();
  await s.setAssetReference({ ...input, reference: false });
  await assert.rejects(open(), { code: "stale-reference" });
  await s.setAssetReference({ ...input, reference: true });
  await assert.rejects(open(), { code: "stale-reference" });
});

test("side by side drafts and local edits survive reopening, refuse wrong packs and changed bytes", async t => {
  const { s, workId, request } = await pair(t);
  const { packId } = await s.compile(request);
  const target = { workId, packId };
  const create = () => s.importDraft({ ...target, dataBase64: MOCK_PNG });
  const first = await create(), second = await create();
  const load = { ...target, draftId: first.draftId, action: "image" };
  const edit = { ...load, action: "edit", region: "左手", fix: "握伞", keep: "脸型", editRevision: 0 };
  await s.versions(edit);
  await assert.rejects(s.versions(edit), { code: "revision-conflict" });
  const reopened = new ImageService({ dir: s.dir });
  const list = await reopened.versions(target);
  assert.equal(list.items.length, 2);
  assert.equal(list.items.filter(i => i.edited).length, 1);
  const image = await reopened.versions(load);
  assert.match(image.dataUrl, /^data:image\/png;base64,/);
  assert.match(image.draft.edit.prompt, /左手.*握伞[\s\S]+脸型/);
  assert.equal((await reopened.versions({ ...load, draftId: second.draftId })).draft.edit, undefined);
  const other = await s.compile(request);
  await assert.rejects(s.versions({ ...load, packId: other.packId }), { code: "draft-pack-mismatch" });
  await fs.appendFile(path.join(s.root, "works", workId, "drafts", first.fileName), "x");
  await assert.rejects(s.versions(load), { code: "draft-changed" });
  await assert.rejects(s.versions({ ...edit, editRevision: 1 }), { code: "draft-changed" });
});

test("batch retains valid scenes when another scene is rejected and can retry only missing items", async t => {
  const { s, workId, sceneIds, b } = await pair(t);
  await s.updateAnchor({ workId, anchorId: b.anchors[0].anchorId, expectedRevision: 1, patch: { status: "rejected" } });
  const base = { workId, expectedRevision: 2 };
  await s.storyboard({ ...base, action: "add", sceneIds, boardRevision: 0 });
  const result = await s.storyboard({ ...base, action: "prepareAll", boardRevision: 1 });
  assert.match(result.items[0].error, /否决/);
  assert.equal(result.items[0].packId, undefined);
  assert.ok(result.items[1].packId);
  const retry = await s.storyboard({ ...base, action: "prepareAll", boardRevision: 2 });
  assert.equal(retry.items[1].packId, result.items[1].packId);
  assert.equal((await s.listJobs(workId)).jobs.length, 0);
});

test("chapter prefixes for a whole book match one-at-a-time compilation, including chapter openings", async t => {
  const s = await setup(t);
  const text = Array.from({ length: 30 }, (_, i) => "第" + (i + 1) + "章 夜行\n" +
    "沈砚身披青色长袍，在河边的风雨里推开了紧闭的窗户。" + (i === 29 ? "白露握着紫色长剑。" : "")).join("\n");
  const { workId } = await s.importText({ text, characterNames: ["沈砚", "白露"] });
  const view = await s.getCanon(workId);
  assert.ok(!view.characters[0].anchors.some(a => a.kind === "body"));
  assert.equal(view.illustrations.length, 30);
  assert.ok(view.illustrations.some(i => i.fallback));
  const base = { workId, expectedRevision: 1, includeDraft: true };
  await s.storyboard({ ...base, action: "add", boardRevision: 0, sceneIds: view.illustrations.map(i => i.sceneId) });
  const board = await s.storyboard({ ...base, action: "prepareAll", boardRevision: 1 });
  assert.equal(board.items.filter(i => i.packId).length, 30);
  for (const index of [0, 24, 29]) {
    const item = board.items[index];
    const { pack } = await s.openPack({ workId, packId: item.packId });
    const single = await s.compile({ ...item, workId, task: "scene", sceneCast: true, strictCast: true });
    assert.equal(pack.output.positive, single.output.positive);
    assert.equal(pack.output.positive.includes("紫色长剑"), index === 29);
  }
});

test("an unconfirmed old-number preview cannot rewrite a narrowed novel", async t => {
  const s = await setup(t);
  const { workId } = await s.importText({ text: long, legacy: true, characterNames: ["沈砚"] });
  const preview = await s.chapterMap({ workId, join: [2] });
  await s.extractCanon({ workId, expectedRevision: 1, maxChapterIndex: 1, characterNames: ["沈砚"] });
  await assert.rejects(s.chapterMap({ workId, join: [2], expectedRevision: preview.revision, confirm: preview.token }), { code: "spoiler-blocked" });
  assert.equal((await s.getWork(workId)).chapterCount, 3);
  assert.doesNotMatch(JSON.stringify(await s.getCanon(workId)), /红色披风/);
});
