import fs from "node:fs/promises";
import { fail } from "./core/errors.mjs";
import { newId } from "./core/ids.mjs";
import { readJson, resolveInside, writeJsonAtomic, sha256 } from "./core/storage.mjs";
import { withWork } from "./source/transaction.mjs";
import { readCanon } from "./canon/store.mjs";
import { assertImageBytes } from "./generate/limits.mjs";
import { checkReferences } from "./generate/preflight.mjs";
import { pasteBlock } from "./prompt/compile.mjs";
import { getProfile } from "./prompt/profiles.mjs";

function checkId(id, prefix) {
  if (typeof id !== "string" || !new RegExp("^" + prefix + "_[a-zA-Z0-9-]+$").test(id)) {
    fail("bad-id", "请重新选择当前作品中的记录");
  }
}

export async function openPack(service, { workId, packId }) {
  checkId(packId, "pack");
  const pack = await service.getPack(workId, packId);
  await service.checkedCanon(workId, pack);
  await checkReferences(service.root, workId, pack.output.referencePlan.slots);
  return { pack, content: pasteBlock(pack) };
}

function castFor(view, scene) {
  return view.characters.filter(c => [c.name, ...c.aliases].some(n =>
    scene.characters?.includes(n) || scene.quote?.includes(n))).map(c => c.characterId);
}

// Planning is local. No operation in this module can create or dispatch a job.
export function storyboard(service, input) {
  const { workId, action = "list", itemId } = input;
  return withWork(service.root, workId, async () => {
    const file = resolveInside(service.root, "works", workId, "storyboard.json");
    const board = await readJson(file, { workId, revision: 0, items: [] });
    if (board.workId !== workId || !Array.isArray(board.items)) fail("bad-board", "插图计划损坏，请保留原文件");
    const canon = await readCanon(service.root, workId);
    const project = () => ({ revision: board.revision, items: board.items.map(item => {
      if (item.canonRevision !== canon.revision || item.chapterIndex > canon.maxChapterIndex) {
        return { itemId: item.itemId, stale: true };
      }
      return item;
    }) });
    if (action === "list") return project();
    if (input.boardRevision !== board.revision || input.expectedRevision !== canon.revision) {
      fail("revision-conflict", "作品或计划已变化，请先刷新");
    }
    const item = action === "add" ? undefined : board.items.find(i => i.itemId === itemId);
    if (action === "remove") {
      if (!item) fail("missing-item", "找不到该草稿");
      board.items = board.items.filter(i => i !== item);
    } else if (action === "add" || action === "replace") {
      if (action === "replace" && !item) fail("missing-item", "草稿已被移除");
      const view = await service.getCanon(workId);
      const scenes = new Map(view.illustrations.map(s => [s.sceneId, s]));
      const ids = [...new Set(input.sceneIds ?? [])];
      if (!ids.length || (action === "replace" && ids.length !== 1)) fail("bad-selection", "请选择要画的场景");
      const shot = input.shot || "auto";
      const profileId = input.profileId || "natural-zh";
      if (!["auto", "wide", "medium", "close", "pov"].includes(shot) || !getProfile(profileId)) fail("bad-plan", "请检查镜头与工具");
      const price = input.price == null || input.price === "" ? null : Number(input.price);
      if (price != null && (!Number.isFinite(price) || price < 0 || price > 1000000)) fail("bad-cost", "单价必须是有效的非负数");
      let added = 0;
      for (const sceneId of ids) {
        const scene = scenes.get(sceneId);
        if (!scene) fail("scene-unavailable", "候选场景已变化，请刷新");
        const characterIds = Array.isArray(input.characterIds) ? [...new Set(input.characterIds)] : castFor(view, scene);
        if (!characterIds.every(id => view.characters.some(c => c.characterId === id))) fail("cast-unavailable", "当前没有该角色");
        const options = { sceneId, chapterIndex: scene.chapterIndex, characterIds, shot, profileId,
          includeDraft: input.includeDraft === true, styleId: input.styleId || "", canonRevision: canon.revision };
        const key = sha256(JSON.stringify(options));
        if (board.items.some(i => i.key === key && i !== item)) continue;
        const next = { ...options, key, itemId: item?.itemId ?? newId("plan"), price,
          title: scene.summary.slice(0, 90), createdAt: new Date().toISOString() };
        if (item) board.items[board.items.indexOf(item)] = next;
        else board.items.push(next);
        added++;
      }
      if (!added) fail("duplicate-item", "相同的场景和选项已经在计划里");
    } else if (action === "prepare" || action === "prepareAll") {
      const targets = action === "prepareAll"
        ? board.items.filter(i => !i.packId && i.canonRevision === canon.revision) : [item];
      if (!targets.length) fail("empty-plan", "没有需要编译的草稿");
      await service.prepareScenes(workId, targets, canon, action === "prepareAll");
    } else fail("bad-action", "未知计划操作");
    board.revision++;
    await writeJsonAtomic(file, board);
    return project();
  });
}

async function draftRecords(service, workId) {
  const dir = resolveInside(service.root, "works", workId, "drafts");
  const names = await fs.readdir(dir).catch(e => { if (e.code === "ENOENT") return []; throw e; });
  const drafts = [];
  for (const file of names.filter(name => /^draft_[a-zA-Z0-9-]+\.json$/.test(name))) {
    const record = await readJson(resolveInside(dir, file), null);
    if (!record || record.workId !== workId || record.draftId + ".json" !== file || !record.packId) continue;
    drafts.push(record);
  }
  return drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function versions(service, input) {
  const { workId, packId, draftId, action = "list" } = input;
  return withWork(service.root, workId, async () => {
    if (action === "list") {
      const canon = await readCanon(service.root, workId);
      const drafts = await draftRecords(service, workId);
      const allowed = new Map();
      const items = [];
      for (const d of drafts) {
        if (packId && d.packId !== packId) continue;
        if (!allowed.has(d.packId)) {
          checkId(d.packId, "pack");
          const p = await service.getPack(workId, d.packId).catch(e => {
            if (e.code === "pack-not-found") return null;
            throw e;
          });
          allowed.set(d.packId, p?.workId === workId && p.input.canonRevision === canon.revision &&
            p.input.boundaryVersion === 2 && p.input.contentHash === canon.source.contentHash &&
            p.input.maxChapterIndex <= canon.maxChapterIndex ? p : null);
        }
        const p = allowed.get(d.packId);
        if (p) items.push({ draftId: d.draftId, packId: p.packId, task: p.task,
          canonRevision: p.input.canonRevision, chapterIndex: p.input.maxChapterIndex, createdAt: d.createdAt, edited: !!d.edit });
      }
      return { items };
    }
    checkId(draftId, "draft");
    const { pack } = await openPack(service, input);
    const draft = await service.getDraft(workId, draftId);
    if (draft.workId !== workId || draft.draftId !== draftId || draft.packId !== pack.packId) {
      fail("draft-pack-mismatch", "只能比较同一作品、同一提示词包的版本");
    }
    const dir = resolveInside(service.root, "works", workId, "drafts");
    if (action !== "image" && action !== "edit") fail("bad-action", "未知版本操作");
    if (!["jpg", "jpeg", "webp", "gif", "png"].some(ext => draft.fileName === draftId + "." + ext)) fail("bad-file", "首稿文件名不匹配");
    const bytes = await fs.readFile(resolveInside(dir, draft.fileName));
    if (bytes.length !== draft.bytes) fail("draft-changed", "图片大小有变化，请重新导入");
    assertImageBytes(bytes, draft.mime);
    const data = bytes.toString("base64");
    if (draft.hash !== sha256(data)) fail("draft-changed", "图片已变化，请重新导入");
    if (action === "image") {
      const { critiques } = await service.listCritiques({ workId, draftId, packId, limit: 1 });
      const critique = critiques.length ? await service.getCritique(workId, critiques[0].critiqueId) : null;
      const { attachment, ...meta } = draft;
      return { draft: meta, dataUrl: "data:" + draft.mime + ";base64," + data, critique };
    }
    if ((draft.edit?.revision ?? 0) !== input.editRevision) fail("revision-conflict", "本版修改意见已变化，请重新打开");
    const region = String(input.region ?? "").trim();
    const fix = String(input.fix ?? "").trim();
    const keep = String(input.keep ?? "").trim();
    if (!region || !fix || region.length > 100 || fix.length > 600 || keep.length > 600) fail("bad-edit", "请填写局部位置和修改要求");
    const prompt = ["只修改「" + region + "」：" + fix, "保持画面构图、人物身份和未指定区域不变。",
      keep ? "保留：" + keep : ""].filter(Boolean).join("\n");
    draft.edit = { region, fix, keep, prompt, revision: input.editRevision + 1 };
    await writeJsonAtomic(resolveInside(dir, draftId + ".json"), draft);
    return { edit: draft.edit };
  });
}
