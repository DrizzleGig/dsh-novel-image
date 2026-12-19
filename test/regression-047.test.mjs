import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { ImageService } from "../lib/service.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";
import { apply } from "../index.js";

const first = "第1章 开端\n沈砚披着半旧的青灰鹤氅，左眉骨一道旧疤。";
const both = first + "\n第2章 结局\n沈砚在雨夜举起了剑，城门口的灯火映出他的白发。他大声说：“终局暗号紫鸢，我终于找到了最后的答案！”";
const actor = { characterNames: ["沈砚"] };
const make = async (s, text = first, extra = {}) => (await s.importText({ text, ...actor, ...extra })).workId;
const compile = (s, workId, extra = {}) => s.compile({ workId, task: "portrait", profileId: "natural-zh", includeDraft: true, ...extra });
const json = async file => JSON.parse(await fs.readFile(file, "utf8"));
const send = (s, pack, providerId = "mock") => s.submitJob({ workId: pack.workId, packId: pack.packId, providerId });
const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};
async function setup(t, options = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "image-047-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return new ImageService({ dir, fetchImpl: async () => { throw Error("Unexpected network"); }, ...options }).init();
}

test("provider rejects plaintext before writes and hides historical values from model tools", async t => {
  const s = await setup(t);
  const options = { kind: "openai-compatible", profileId: "test", endpoint: "https://example.invalid" };
  const file = path.join(s.root, "profiles", "providers", "test.json");
  const marker = "INVALID-DUMMY-DO-NOT-STORE";
  await s.saveProvider({ ...options, credentialRef: "env:IMAGE_MOCK" });
  await assert.rejects(s.saveProvider({ ...options, credentialRef: marker }), { code: "bad-credential-ref" });
  assert.equal((await json(file)).credentialRef, "env:IMAGE_MOCK");
  await fs.writeFile(file, JSON.stringify({ ...options, credentialRef: marker }));
  const tools = new Map();
  apply({ effect: fn => fn(), tools: { register: item => tools.set(item.name, item) } });
  const list = await tools.get("image_list_providers").execute({ dir: s.dir }, {}, {});
  assert.equal(list.providers.find(p => p.profileId === "test").invalidCredential, true);
  assert.ok(!JSON.stringify(list).includes(marker));
});

test("earlier prompt cannot fall back to a future hook, including after truncation", async t => {
  const s = await setup(t);
  const workId = await make(s, both);
  const full = await compile(s, workId);
  assert.match(full.output.positive, /紫鸢/);
  assert.doesNotMatch(JSON.stringify(await compile(s, workId, { chapterIndex: 1 })), /紫鸢/);
  await s.applyIncremental({ workId, text: first, maxChapterIndex: 1, expectedRevision: 1 });
  assert.equal((await s.getCanon(workId)).maxChapterIndex, 1);
  assert.doesNotMatch(JSON.stringify(await compile(s, workId)), /紫鸢/);
  await assert.rejects(compile(s, workId, { chapterIndex: 2 }), { code: "spoiler-blocked" });
  await assert.rejects(send(s, full), { code: "stale-pack" });
});

test("export, submit and vision reject an out-of-range stored pack and obsolete formats", async t => {
  const s = await setup(t);
  const workId = await make(s, both);
  await s.extractCanon({ workId, ...actor, maxChapterIndex: 1, expectedRevision: 1 });
  const pack = await compile(s, workId);
  assert.doesNotMatch(pack.output.positive, /紫鸢/);
  pack.input.maxChapterIndex = 2;
  await s.savePack(workId, pack);
  const input = { workId, packId: pack.packId };
  const draft = await s.importDraft({ ...input, dataBase64: MOCK_PNG });
  for (const action of [() => send(s, pack), () => s.exportPack(input), () => s.critiqueDraft({ ...input, draftId: draft.draftId })]) {
    await assert.rejects(action(), { code: "spoiler-blocked" });
  }
  pack.input.maxChapterIndex = 1;
  delete pack.input.boundaryVersion;
  await s.savePack(workId, pack);
  await assert.rejects(send(s, pack), { code: "stale-pack" });
  assert.deepEqual((await s.listJobs(workId)).jobs, []);
});

test("vision receives only selected chapter evidence and ignores later locked anchors", async t => {
  let messages;
  const s = await setup(t, {
    selection: { provider: "mock", model: "vision" },
    ctx: { attachments: { saveImages: async () => [{ attachmentId: "fake" }] } },
    llm: { async *stream(input) { messages = JSON.stringify(input.messages); yield { type: "text-delta", text: '{"vision":true}' }; } },
  });
  const workId = await make(s, first + "\n第2章 秘密\n沈砚披着紫鸢斗篷。");
  const item = (await s.getCanon(workId)).characters[0].anchors.find(a => a.evidence[0].chapterIndex === 2);
  for (const status of ["confirmed", "locked"]) await s.updateAnchor({ workId, anchorId: item.anchorId, patch: { status } });
  const pack = await compile(s, workId, { chapterIndex: 1 });
  const draft = await s.importDraft({ workId, packId: pack.packId, dataBase64: MOCK_PNG });
  const result = await s.critiqueDraft({ workId, draftId: draft.draftId });
  assert.match(messages, /剧透边界：第 1 章/);
  assert.doesNotMatch(messages, /紫鸢/);
  assert.deepEqual(result.anchorChecks, []);
});

test("incremental append distinguishes implicit, explicit and legacy limits", async t => {
  const s = await setup(t);
  for (const mode of ["implicit", "explicit", "legacy"]) {
    const workId = await make(s, first, mode === "explicit" ? { maxChapterIndex: 1 } : {});
    if (mode === "legacy") {
      const file = path.join(await s.getWorkPath(workId), "work.json");
      const old = await json(file);
      delete old.source.chapterLimit;
      await fs.writeFile(file, JSON.stringify(old));
    }
    const input = { workId, text: both, reextract: true, expectedRevision: 1 };
    const result = await s.applyIncremental(input);
    assert.equal(result.applied, mode === "implicit");
    assert.equal(result.plan.excludedChapters, mode === "implicit" ? 0 : 1);
    if (mode !== "implicit") await s.applyIncremental({ ...input, maxChapterIndex: 2 });
    assert.equal((await s.getWork(workId)).chapterCount, 2);
    assert.equal((await s.incrementalPlan(input)).changedCount, 0);
  }
});

test("author chapter ranges and rejected decisions survive re-extraction", async t => {
  const s = await setup(t);
  const workId = await make(s);
  const [a, b] = (await s.getCanon(workId)).characters[0].anchors;
  await s.updateAnchor({ workId, anchorId: a.anchorId, patch: { status: "confirmed", fromChapter: 3, toChapter: 5 } });
  await s.updateAnchor({ workId, anchorId: a.anchorId, patch: { status: "locked" } });
  await s.updateAnchor({ workId, anchorId: b.anchorId, patch: { status: "rejected" } });
  const next = await s.extractCanon({ workId, ...actor, expectedRevision: 4 });
  const anchors = next.characters[0].anchors;
  const locked = anchors.find(x => x.anchorId === a.anchorId);
  assert.deepEqual([locked.status, locked.fromChapter, locked.toChapter], ["locked", 3, 5]);
  assert.equal(anchors.find(x => x.anchorId === b.anchorId).status, "rejected");
  assert.ok(!(await compile(s, workId)).output.positive.includes(b.value));
});

test("concurrent author decision aborts incremental apply before source writes", async t => {
  const s = await setup(t);
  const workId = await make(s);
  const c = await s.getCanon(workId);
  const other = new ImageService({ dir: s.dir });
  const plan = other.incrementalPlan.bind(other);
  other.incrementalPlan = async input => {
    const result = await plan(input);
    await s.updateAnchor({ workId, anchorId: c.characters[0].anchors[0].anchorId, patch: { status: "confirmed" } });
    return result;
  };
  await assert.rejects(other.applyIncremental({ workId, text: both, expectedRevision: 1 }), { code: "revision-conflict" });
  assert.equal((await s.getWork(workId)).contentHash, c.source.contentHash);
  assert.equal((await s.getCanon(workId)).revision, 2);
  const file = path.join(await s.getWorkPath(workId), "work.json");
  const work = await json(file);
  work.source.contentHash = "inconsistent";
  await fs.writeFile(file, JSON.stringify(work));
  await assert.rejects(compile(s, workId), { code: "stale-source" });
});

test("failed re-extraction rolls back source, metadata and added chapters", async t => {
  const s = await setup(t);
  const workId = await make(s);
  const old = await s.getWork(workId);
  s.extractCanon = async () => { throw Error("simulated failure"); };
  await assert.rejects(s.applyIncremental({ workId, text: both.replace("青灰", "赤红"), reextract: true }), /simulated failure/);
  assert.deepEqual(await s.getWork(workId), old);
  assert.match(await s.readChapter(workId, "c0001"), /青灰/);
  await assert.rejects(s.readChapter(workId, "c0002"), { code: "chapter-not-found" });
  assert.equal((await s.getCanon(workId)).revision, 1);
});

test("first reader after interruption restores unfinished work from the journal", async t => {
  const s = await setup(t);
  const workId = await make(s);
  const dir = await s.getWorkPath(workId);
  const old = await s.readChapter(workId, "c0001");
  const journal = path.join(dir, "incremental.pending.json");
  const work = await json(path.join(dir, "work.json"));
  await fs.writeFile(journal, JSON.stringify({ work, canon: await s.getCanon(workId), chapters: [["c0001", old]] }));
  await fs.writeFile(path.join(dir, "source", "c0001.txt"), "partial");
  const next = new ImageService({ dir: s.dir });
  assert.equal(await next.readChapter(workId, "c0001"), old);
  await assert.rejects(fs.access(journal), { code: "ENOENT" });
});

async function configureComfy(s, images = 0) {
  const inputs = {};
  for (let i = 1; i <= images; i++) inputs[i] = i === 1 ? "{{ref_image}}" : "{{ref_image_" + i + "}}";
  await s.saveWorkflow({ workflowId: "flow", workflow: { "1": { class_type: "LoadImage", inputs } } });
  await s.saveProvider({ profileId: "comfy", kind: "comfyui", endpoint: "http://127.0.0.1:8188",
    workflowId: "flow", capabilities: { referenceImages: 2 } });
}
const prompt = { ok: true, json: async () => ({ prompt_id: "p" }) };
const history = { ok: true, json: async () => ({ p: { outputs: { "1": { images: [{ filename: "out.png" }] } } } }) };
const image = () => new Response(Buffer.from(MOCK_PNG, "base64"), { headers: { "Content-Type": "image/png" } });

for (const phase of ["submitting", "running", "download"]) {
  test("cancel from another service during " + phase + " stops local processing", async t => {
    const started = deferred(), resume = deferred();
    let downloads = 0;
    const s = await setup(t, { fetchImpl: async url => {
      const stage = url.endsWith("/prompt") ? "submitting" : url.includes("/view?") ? "download" : "running";
      if (stage === "download") downloads++;
      if (phase === stage) {
        started.resolve();
        await resume.promise;
      }
      return stage === "submitting" ? prompt : stage === "running" ? history : image();
    } });
    const workId = await make(s);
    await configureComfy(s);
    const pending = send(s, await compile(s, workId), "comfy");
    await Promise.race([started.promise, pending]);
    const [job] = (await s.listJobs(workId)).jobs;
    const second = new ImageService({ dir: s.dir });
    const stopped = await second.cancelJob({ workId, jobId: job.jobId });
    resume.resolve();
    const result = await pending;
    assert.equal(stopped.status, "stopped-local");
    assert.deepEqual(result.job, stopped);
    assert.equal(result.error, undefined);
    assert.deepEqual(await s.getJob(workId, job.jobId), stopped);
    assert.equal(downloads, phase === "download" ? 1 : 0);
    assert.equal((await s.listAssets(workId)).assets.length, 0);
  });
}

test("ComfyUI validates all slots before any upload and binds every reference", async t => {
  let uploads = 0, body;
  const s = await setup(t, { fetchImpl: async (url, options) => {
    if (url.endsWith("/upload/image")) return { ok: true, json: async () => ({ name: ++uploads + ".png" }) };
    if (url.endsWith("/prompt")) { body = JSON.parse(options.body); return prompt; }
    return url.includes("/history/") ? history : image();
  } });
  const workId = await make(s);
  for (let i = 0; i < 2; i++) {
    const asset = await s.importAsset({ workId, dataBase64: MOCK_PNG });
    await s.setAssetReference({ workId, assetId: asset.assetId, reference: true });
  }
  const pack = await compile(s, workId, { profileId: "comfyui" });
  await configureComfy(s, 1);
  assert.equal((await send(s, pack, "comfy")).error, "reference-unsupported");
  assert.equal(uploads, 0);
  await configureComfy(s, 2);
  const result = await send(s, pack, "comfy");
  assert.equal(result.job.status, "succeeded");
  assert.equal(uploads, 2);
  assert.deepEqual(body.prompt["1"].inputs, { 1: "1.png", 2: "2.png" });
});

test("provider spaces simultaneous requests and 429 retries across works", async t => {
  const times = [];
  let now = 0;
  const providerClock = { now: () => now, delay: async ms => { now += ms; } };
  const fetchImpl = async url => {
    if (!url.endsWith("/prompt")) return url.includes("/history/") ? history : image();
    times.push(now);
    return times.length === 1 ? { ok: false, status: 429 } : prompt;
  };
  const s = await setup(t, { fetchImpl, providerClock });
  const second = new ImageService({ dir: s.dir, fetchImpl, providerClock });
  await configureComfy(s);
  await s.saveProvider({ profileId: "comfy", kind: "comfyui", endpoint: "http://127.0.0.1:8188",
    workflowId: "flow", maxAttempts: 2, minIntervalMs: 30000, retryDelayMs: 0 });
  const packs = [await compile(s, await make(s)), await compile(second, await make(second))];
  const results = await Promise.all([send(s, packs[0], "comfy"), send(second, packs[1], "comfy")]);
  assert.ok(results.every(r => r.job.status === "succeeded"));
  assert.deepEqual(times, [0, 30000, 60000]);
});

test("narrower author boundary survives an incremental re-extract with no override", async t => {
  const s = await setup(t);
  const workId = await make(s, both);
  await s.extractCanon({ workId, ...actor, maxChapterIndex: 1, expectedRevision: 1 });
  await s.applyIncremental({ workId, text: both.replace("青灰", "赤红"), expectedRevision: 2, reextract: true });
  assert.equal((await s.getCanon(workId)).maxChapterIndex, 1);
  await assert.rejects(compile(s, workId, { chapterIndex: 2 }), { code: "spoiler-blocked" });
  assert.doesNotMatch(JSON.stringify(await compile(s, workId)), /紫鸢/);
});
