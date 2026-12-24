import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { ImageService } from "../lib/service.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";
import { apply } from "../index.js";
import { normalizeCritique } from "../lib/critique/parse.mjs";
import { planCover } from "../lib/cover/plan.mjs";

const first = "第1章 开端\n沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。";
const both = first + "\n第2章 结局\n沈砚披着紫鸢斗篷。";
const actor = { characterNames: ["沈砚"] };
const png = { dataBase64: MOCK_PNG };
const make = async (s, text = first) => (await s.importText({ text, ...actor })).workId;
const compile = (s, workId, options = {}) => s.compile({ workId, profileId: "natural-zh", task: "portrait", includeDraft: true, ...options });
const send = (s, p, providerId = "mock") => s.submitJob({ workId: p.workId, packId: p.packId, providerId });
async function setup(t, opts = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "image-048-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return new ImageService({ dir, fetchImpl: async () => { throw Error("Unexpected fetch"); }, ...opts }).init();
}
function model(log, response = {}, wait) {
  return {
    selection: { provider: "fake", model: "vision" },
    ctx: { attachments: { saveImages: async () => [{ attachmentId: "fake" }] } },
    llm: { async *stream(o) {
      log.push(JSON.stringify(o.messages));
      if (wait) await wait();
      yield { type: "text-delta", text: JSON.stringify(response) };
    } },
  };
}
async function lock(s, workId, keyword = "青灰") {
  const a = (await s.getCanon(workId)).characters[0].anchors.find(x => x.value.includes(keyword));
  for (const status of ["confirmed", "locked"]) await s.updateAnchor({ workId, anchorId: a.anchorId, patch: { status } });
  return a.anchorId;
}

test("narrowing protects direct extraction, reads, author decisions and model input", async t => {
  const calls = [], s = await setup(t, model(calls)), workId = await make(s, both);
  const id = await lock(s, workId, "紫鸢");
  const narrow = await s.extractCanon({ workId, ...actor, expectedRevision: 3, maxChapterIndex: 1 });
  const run = expectedRevision => s.extractCanon({ workId, ...actor, expectedRevision, useLlm: true });
  await assert.rejects(run(3), { code: "revision-conflict" });
  assert.equal(calls.length, 0);
  const next = await run(4);
  assert.equal(next.maxChapterIndex, 1);
  assert.equal(calls.length, 1);
  assert.doesNotMatch(JSON.stringify([narrow, next, await s.getCanon(workId), calls]), /紫鸢/);
  const expanded = await s.extractCanon({ workId, ...actor, maxChapterIndex: 2, expectedRevision: 5 });
  assert.equal(expanded.characters[0].anchors.find(x => x.anchorId === id).status, "locked");
});

test("changing the boundary while awaiting a model response aborts before chapter two", async t => {
  let start, release;
  const began = new Promise(resolve => { start = resolve; });
  const hold = new Promise(resolve => { release = resolve; });
  const calls = [], s = await setup(t, model(calls, {}, () => { start(); return hold; }));
  const workId = await make(s, both);
  const pending = s.extractCanon({ workId, ...actor, expectedRevision: 1, useLlm: true });
  await began;
  await s.extractCanon({ workId, ...actor, expectedRevision: 1, maxChapterIndex: 1 });
  release();
  await assert.rejects(pending, { code: "revision-conflict" });
  assert.equal(calls.length, 1);
});

test("moved evidence retains decisions but changes chapter in prompts and vision", async t => {
  const calls = [], s = await setup(t, model(calls, { vision: true })), workId = await make(s);
  const id = await lock(s, workId);
  const text = "第1章 序\n沈砚回来了。\n" + first.replace("第1章", "第2章");
  await s.applyIncremental({ workId, text, reextract: true });
  const p = await compile(s, workId, { chapterIndex: 1, includeDraft: false });
  const draft = await s.importDraft({ workId, packId: p.packId, ...png });
  await s.critiqueDraft({ workId, draftId: draft.draftId });
  assert.doesNotMatch(JSON.stringify([p, calls]), /青灰/);
  const a = (await s.getCanon(workId)).characters[0].anchors.find(x => x.anchorId === id);
  assert.deepEqual([a.status, a.evidence[0].chapterId], ["locked", "c0002"]);
});

test("same-text repair removes stale drafts, including the old scene fallback", async t => {
  const s = await setup(t), workId = await make(s), text = first.replace("青灰", "绛红");
  await s.applyIncremental({ workId, text });
  assert.doesNotMatch((await compile(s, workId)).output.positive, /青灰/);
  assert.equal((await s.applyIncremental({ workId, text, reextract: true })).applied, true);
  assert.match((await compile(s, workId)).output.positive, /绛红/);
});

test("incremental preview reports global invalidation and title-only changes", async t => {
  const s = await setup(t), workId = await make(s), p = await compile(s, workId);
  const plan = await s.incrementalPlan({ workId, text: both });
  assert.deepEqual(plan.affectedPacks, [p.packId]);
  assert.deepEqual(plan.contentAffectedPacks, []);
  await s.applyIncremental({ workId, text: first.replace("开端", "起点") });
  assert.equal((await s.getWork(workId)).chapters[0].title, "第1章 起点");
});

test("named clauses keep separate outfits and a portrait does not reinsert the other character through a scene", async t => {
  const s = await setup(t);
  const text = "风雨夜里，沈砚披着青灰鹤氅，白露穿着红色长裙。沈砚见白露撑着纸伞。";
  const { workId } = await s.importText({ text, characterNames: ["沈砚", "白露"] });
  const canon = await s.getCanon(workId);
  assert.ok(canon.scenes[0].summary.includes("青灰鹤氅"));
  assert.deepEqual(canon.characters.map(c => c.anchors.map(a => a.value)), [["青灰鹤氅"], ["红色长裙"]]);
  const target = canon.characters[1];
  assert.equal(target.anchors[0].evidence[0].quote, "白露穿着红色长裙。");
  for (const task of ["portrait", "sheet"]) {
    const pack = await compile(s, workId, { task, characterIds: [target.characterId] });
    assert.match(pack.output.positive, /红色长裙/);
    assert.doesNotMatch(pack.output.positive, /沈砚|青灰鹤氅|纸伞/);
  }
  assert.match((await compile(s, workId, { task: "scene" })).output.positive, /风雨夜里/);
});

test("editing a visible variant preserves the base look and respects locked and hidden decisions", async t => {
  const s = await setup(t);
  const workId = await make(s, first + "\n第2章 出门\n沈砚走出客栈。");
  const baseId = await lock(s, workId);
  const before = await s.getCanon(workId);
  const { variant } = await s.addVariant({ workId, characterId: before.characters[0].characterId,
    label: "夜行", fromChapter: 2, expectedRevision: before.revision });
  const anchorId = variant.anchors.find(a => a.kind === "clothing").anchorId;
  const update = async patch => s.updateAnchor({ workId, anchorId, patch, expectedRevision: (await s.getCanon(workId)).revision });
  await assert.rejects(update({ value: "藏蓝斗篷" }), { code: "anchor-locked" });
  await update({ status: "confirmed", unlock: true });
  const { canon, anchor } = await update({ value: "藏蓝斗篷" });
  assert.equal(anchor.value, "藏蓝斗篷");
  assert.equal(canon.characters[0].anchors.find(a => a.anchorId === baseId).status, "locked");
  const early = await compile(s, workId, { chapterIndex: 1 });
  const later = await compile(s, workId, { chapterIndex: 2 });
  assert.match(early.output.positive, /青灰鹤氅/);
  assert.doesNotMatch(early.output.positive, /藏蓝斗篷/);
  assert.match(later.output.positive, /藏蓝斗篷/);
  assert.doesNotMatch(later.output.positive, /青灰鹤氅/);
  await s.extractCanon({ workId, ...actor, maxChapterIndex: 1, expectedRevision: canon.revision });
  await assert.rejects(update({ value: "外套" }), { code: "anchor-not-found" });
});

test("copying a variant preserves drafts and locks, overflow does not bump revision", async t => {
  const s = await setup(t), workId = await make(s);
  await lock(s, workId);
  const char = (await s.getCanon(workId)).characters[0];
  const add = () => s.addVariant({ workId, characterId: char.characterId, label: "雨夜", fromChapter: 1 });
  const one = await add();
  assert.deepEqual(one.variant.anchors.map(a => a.status), char.anchors.map(a => a.status));
  for (let i = 1; i < 30; i++) await add();
  await assert.rejects(add(), { code: "variant-limit" });
  const saved = await s.getCanon(workId);
  assert.equal(saved.revision, 33);
  assert.equal(saved.characters[0].variants.length, 30);
});

test("vision requires substantive data and cannot pass over a missing locked check", async t => {
  const args = { canon: { characters: [{ name: "沈砚", anchors: [{ anchorId: "a", status: "locked" }] }] } };
  const result = normalizeCritique({ vision: true, overall: "pass" }, args);
  assert.equal(result.overall, "major");
  assert.throws(() => normalizeCritique({}, args));
  const s = await setup(t, model([])), workId = await make(s);
  const { assetId } = await s.importAsset({ workId, ...png });
  await assert.rejects(s.analyzeStyle({ workId, assetId }));
  assert.deepEqual((await s.listStyles(workId)).styles, []);
});

test("invalid PNG and wrong media type do not enter assets or drafts", async t => {
  const s = await setup(t), workId = await make(s);
  const dataBase64 = Buffer.from(MOCK_PNG, "base64").subarray(0, 8).toString("base64");
  await assert.rejects(s.importDraft({ workId, dataBase64 }));
  await assert.rejects(s.importAsset({ workId, ...png, mime: "image/jpeg" }));
  assert.deepEqual((await s.listAssets(workId)).assets, []);
});

test("cover rectangles have positive dimensions with a 45% right column", () => {
  for (const layout of ["top", "bottom", "center", "split"]) {
    const { safeArea: r } = planCover({ layout });
    const width = 100 - r.leftPct - r.rightPct;
    assert(width > 0 && r.bottomPct > r.topPct);
    if (layout === "split") assert.deepEqual([r.leftPct, width], [55, 45]);
  }
});

async function comfy(s, inputs = {}, opts = {}) {
  await s.saveWorkflow({ workflowId: "flow", workflow: { "1": { class_type: "LoadImage", inputs } } });
  await s.saveProvider({ profileId: "comfy", kind: "comfyui", endpoint: "http://127.0.0.1:8188",
    workflowId: "flow", capabilities: { referenceImages: 2 }, ...opts });
}
const image = () => new Response(Buffer.from(MOCK_PNG, "base64"), { headers: { "content-type": "image/png" } });
function fake(log, overrides = {}) {
  return async (url, options) => {
    const route = new URL(url).pathname;
    log.push(route);
    if (overrides[route]) return overrides[route](options);
    if (route === "/upload/image") return Response.json({ name: "ref.png" });
    if (route === "/prompt") return Response.json({ prompt_id: "p1" });
    if (route === "/history/p1") return Response.json({ p1: { outputs: { "1": { images: [{ filename: "x.png" }] } } } });
    if (route === "/view") return image();
    if (route.startsWith("/v1/images/")) return Response.json({ data: [{ b64_json: MOCK_PNG }] });
    throw Error(route);
  };
}
async function ref(s, workId) {
  const { assetId } = await s.importAsset({ workId, ...png });
  await s.setAssetReference({ workId, assetId, reference: true });
  return assetId;
}
const referencePack = (s, workId) => compile(s, workId, { profileId: "comfyui" });
const ext = { profileId: "external", kind: "openai-compatible", endpoint: "https://example.invalid",
  credentialRef: "env:IMAGE_SYNTHETIC_048", model: "a", capabilities: { edit: true, referenceImages: 1 } };
test("revoked, rebound and changed reference bytes block both connectors", async t => {
  const log = [], s = await setup(t, { fetchImpl: fake(log) }), workId = await make(s);
  await comfy(s, { image: "{{ref_image}}" });
  await s.saveProvider(ext);
  const assetId = await ref(s, workId);
  const p = await referencePack(s, workId);
  await s.setAssetReference({ workId, assetId, reference: false });
  for (const id of ["comfy", "external"]) await assert.rejects(send(s, p, id), { code: "stale-reference" });
  await s.setAssetReference({ workId, assetId, reference: true, characterId: "another" });
  await assert.rejects(send(s, p, "comfy"), { code: "stale-reference" });
  await s.setAssetReference({ workId, assetId, characterId: "" });
  const next = await referencePack(s, workId);
  const asset = await s.getAsset(workId, assetId);
  await fs.appendFile(path.join(await s.getWorkPath(workId), "assets", assetId, asset.fileName), "changed");
  await assert.rejects(send(s, next, "comfy"), { code: "stale-reference" });
  assert.deepEqual(log, []);
});

test("unrelated assets stay valid, but withdrawal between uploads prevents the next request", async t => {
  const log = [], overrides = {}, s = await setup(t, { fetchImpl: fake(log, overrides) }), workId = await make(s);
  await comfy(s, { image: "{{ref_image}}", second: "{{ref_image_2}}" });
  await ref(s, workId);
  const assetId = await ref(s, workId);
  const p = await referencePack(s, workId);
  await s.importAsset({ workId, ...png });
  overrides["/upload/image"] = async () => {
    await s.setAssetReference({ workId, assetId, reference: false });
    return Response.json({ name: "x.png" });
  };
  assert.equal((await send(s, p, "comfy")).error, "stale-reference");
  assert.deepEqual(log, ["/upload/image"]);
});

test("workflow preflight checks all variable values before uploading", async t => {
  const log = [], s = await setup(t, { fetchImpl: fake(log) }), workId = await make(s);
  await ref(s, workId);
  for (const inputs of [{ image: "{{ref_image}}", x: ["{{unknown}}"] }, { "{{ref_image}}": "value" }]) {
    await comfy(s, inputs);
    const result = await send(s, await referencePack(s, workId), "comfy");
    assert.equal(result.job.status, "failed");
    assert.deepEqual(log, []);
  }
});

test("a 429 retry rechecks reference consent before posting the edit", async t => {
  const calls = [], overrides = {}, s = await setup(t, { fetchImpl: fake(calls, overrides) }), workId = await make(s);
  s.resolveCredential = () => "synthetic";
  await s.saveProvider({ ...ext, maxAttempts: 2, retryDelayMs: 0 });
  const assetId = await ref(s, workId);
  overrides["/v1/images/edits"] = async () => {
    await s.setAssetReference({ workId, assetId, reference: false });
    return new Response(null, { status: 429 });
  };
  const result = await send(s, await referencePack(s, workId), "external");
  assert.equal(result.error, "stale-reference");
  assert.deepEqual(calls, ["/v1/images/edits"]);
});

test("recovering a failed download twice shares the original remote task and one asset", async t => {
  const log = [], overrides = { "/view": () => new Response(null, { status: 503 }) };
  const s = await setup(t, { fetchImpl: fake(log, overrides) }), workId = await make(s);
  await comfy(s);
  const p = await compile(s, workId);
  const { job } = await send(s, p, "comfy");
  assert.equal(job.remoteId, "p1");
  delete overrides["/view"];
  const opts = { workId, jobId: job.jobId };
  const [a, b] = await Promise.all([s.retryJob(opts), s.retryJob(opts)]);
  assert.equal(a.job.status, "succeeded");
  assert.equal(a.job.jobId, b.job.jobId);
  assert.equal((await send(s, p, "comfy")).duplicate, true);
  assert.equal((await s.listAssets(workId)).assets.length, 1);
  assert.equal(log.filter(x => x === "/prompt").length, 1);
});

test("a lost response is not resubmitted until explicit regeneration", async t => {
  const log = [], overrides = { "/prompt": () => { throw Error("lost response"); } };
  const s = await setup(t, { fetchImpl: fake(log, overrides) }), workId = await make(s);
  await comfy(s);
  const p = await compile(s, workId), { job } = await send(s, p, "comfy");
  const opts = { workId, jobId: job.jobId };
  delete overrides["/prompt"];
  await assert.rejects(s.retryJob(opts), { code: "outcome-unknown" });
  assert.equal((await send(s, p, "comfy")).duplicate, true);
  const [a, b] = await Promise.all([s.retryJob({ ...opts, regenerate: true }), s.retryJob({ ...opts, regenerate: true })]);
  assert.equal(a.job.status, "succeeded");
  assert.equal(a.job.jobId, b.job.jobId);
  assert.equal((await send(s, p, "comfy")).job.jobId, a.job.jobId);
  assert.equal(log.filter(x => x === "/prompt").length, 2);
});

test("provider target and workflow edits change dedup, tool cannot overwrite credentialled profiles", async t => {
  const log = [], s = await setup(t, { fetchImpl: fake(log) }), workId = await make(s);
  s.resolveCredential = () => "synthetic";
  const p = await compile(s, workId);
  await s.saveProvider(ext);
  await send(s, p, "external");
  assert.equal((await send(s, p, "external")).duplicate, true);
  await s.saveProvider({ ...ext, model: "b" });
  assert.equal((await send(s, p, "external")).duplicate, false);
  const tools = new Map();
  apply({ effect: f => f(), tools: { register: item => tools.set(item.name, item) } });
  const result = await tools.get("image_save_provider").execute({ dir: s.dir, profileId: ext.profileId,
    kind: ext.kind, model: "c", endpoint: ext.endpoint }, {}, {});
  assert.equal(result.error, "provider-protected");
  const current = (await s.listProviders()).find(x => x.profileId === ext.profileId);
  assert.equal(current.model, "b");
  assert(current.credentialConfigured);
  await comfy(s);
  await send(s, p, "comfy");
  await comfy(s, { positive: "{{positive}}" });
  assert.equal((await send(s, p, "comfy")).duplicate, false);
});

test("a real process exit after /prompt can resume by id without posting again", async t => {
  const { spawnSync } = await import("node:child_process");
  const log = [], s = await setup(t, { fetchImpl: fake(log) }), workId = await make(s);
  await comfy(s);
  const p = await compile(s, workId);
  const worker = [
    'import { ImageService } from ' + JSON.stringify(new URL("../lib/service.mjs", import.meta.url).href),
    'const service = new ImageService({ dir: process.argv[1], fetchImpl: async url => {',
    'if (url.endsWith("/prompt")) return Response.json({ prompt_id: "p1" });',
    'if (url.endsWith("/history/p1")) process.exit(72);',
    'throw Error("Unexpected call"); } })',
    'await service.submitJob({ workId: process.argv[2], packId: process.argv[3], providerId: "comfy" })',
  ].join("\n");
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", worker, s.dir, workId, p.packId],
    { timeout: 30000, windowsHide: true, encoding: "utf8" });
  assert.equal(child.status, 72, child.stderr);
  const [job] = (await s.listJobs(workId)).jobs;
  assert(job.interrupted && job.needsReview);
  const actions = new Map();
  apply({ effect: f => f(), tools: { register: item => actions.set(item.name, item) } });
  assert(actions.get("image_retry_job").parameters.properties.recoverOnly);
  const result = await s.retryJob({ workId, jobId: job.jobId, recoverOnly: true });
  assert.equal(result.job.jobId, job.jobId);
  assert.equal(result.job.status, "succeeded");
  assert.deepEqual(log, ["/history/p1", "/view"]);
  assert.equal((await send(s, p, "comfy")).duplicate, true);
});

test("recovery preserves the original destination and prevents accidental regeneration", async t => {
  const log = [], s = await setup(t, { fetchImpl: fake(log, { "/view": () => new Response(null, { status: 503 }) }) });
  const workId = await make(s);
  await comfy(s);
  const p = await compile(s, workId), { job } = await send(s, p, "comfy");
  const opts = { workId, jobId: job.jobId };
  const before = log.length;
  await assert.rejects(s.retryJob({ ...opts, recoverOnly: true, regenerate: true }), { code: "bad-retry" });
  await comfy(s, {}, { endpoint: "http://127.0.0.1:8888" });
  await assert.rejects(s.retryJob(opts), { code: "provider-changed" });
  await assert.rejects(s.submitJob({ workId, packId: p.packId, providerId: "comfy", expectedTarget: job.target.digest }),
    { code: "provider-changed" });
  assert.equal(log.length, before);
});

test("jobs with truncated provider replies never commit an asset", async t => {
  const broken = Buffer.from(MOCK_PNG, "base64").subarray(0, 8);
  const s = await setup(t, { fetchImpl: fake([], {
    "/view": () => new Response(broken, { headers: { "content-type": "image/png" } }),
    "/v1/images/generations": () => Response.json({ data: [{ b64_json: broken.toString("base64") }] }),
  }) });
  s.resolveCredential = () => "synthetic";
  const workId = await make(s), p = await compile(s, workId);
  await comfy(s);
  await s.saveProvider(ext);
  for (const id of ["external", "comfy"]) {
    const { job } = await send(s, p, id);
    assert.equal(job.status, "failed");
    assert.equal(job.needsReview, true);
  }
  assert.equal((await s.listAssets(workId)).assets.length, 0);
});

test("missing evidence stays archived, not available as a locked or copied attribute", async t => {
  const s = await setup(t), workId = await make(s);
  const id = await lock(s, workId);
  const { characterId } = (await s.getCanon(workId)).characters[0];
  await s.addVariant({ workId, characterId, label: "换装", fromChapter: 1 });
  await s.applyIncremental({ workId, text: "第1章 开端\n沈砚回来了。", reextract: true });
  assert.doesNotMatch(JSON.stringify(await compile(s, workId)), /青灰/);
  assert((await s.getCanon(workId)).reviewCount > 0);
  assert.equal((await s.readCanon(workId)).characters[0].anchors.find(a => a.anchorId === id).status, "locked");
  await s.applyIncremental({ workId, text: first, reextract: true });
  assert.match((await compile(s, workId)).output.positive, /青灰/);
});

test("a rejected look cannot return through a scene summary", async t => {
  const s = await setup(t), workId = await make(s, "第1章 雨夜\n沈砚披着青灰鹤氅，雨夜里，城门口灯火摇晃。他举起了剑，大声说：“这是我们今日最后一次相见！”");
  const c = await s.getCanon(workId);
  assert(c.scenes.length);
  const a = c.characters[0].anchors.find(a => a.value.includes("青灰"));
  await s.updateAnchor({ workId, anchorId: a.anchorId, patch: { status: "rejected" } });
  assert.doesNotMatch((await compile(s, workId, { includeDraft: false })).output.positive, /青灰/);
});

test("draft mismatch fails before vision and a missing comparison is not persistent", async t => {
  const m = [], raw = { vision: true, anchorChecks: [] }, s = await setup(t, model(m, raw));
  const workId = await make(s), anchor = (await s.getCanon(workId)).characters[0].anchors[0];
  await s.updateAnchor({ workId, anchorId: anchor.anchorId, patch: { status: "confirmed" } });
  const p = await compile(s, workId), other = await compile(s, workId);
  const { draftId } = await s.importDraft({ workId, packId: p.packId, ...png });
  await assert.rejects(s.critiqueDraft({ workId, draftId, packId: other.packId }), { code: "draft-pack-mismatch" });
  assert.equal(m.length, 0);
  raw.anchorChecks = [{ anchorId: anchor.anchorId, status: "matched" }];
  const base = await s.critiqueDraft({ workId, draftId });
  raw.anchorChecks = [];
  const next = await s.critiqueDraft({ workId, draftId });
  const diff = await s.compareCritiques({ workId, baseCritiqueId: base.critiqueId, nextCritiqueId: next.critiqueId });
  assert.equal(diff.summary.unchecked, 1);
  assert.equal(diff.summary.persisting, 0);
});

test("a modified source file blocks default compilation and submission", async t => {
  const s = await setup(t), workId = await make(s), p = await compile(s, workId);
  await fs.appendFile(path.join(await s.getWorkPath(workId), "source", "c0001.txt"), "外部变化");
  await assert.rejects(compile(s, workId), { code: "stale-source" });
  await assert.rejects(send(s, p), { code: "stale-source" });
});
