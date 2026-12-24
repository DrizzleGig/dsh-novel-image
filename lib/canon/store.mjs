import { withWork } from "../source/transaction.mjs";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { listDirs, readJson, resolveInside, writeJsonAtomic } from "../core/storage.mjs";
import { ANCHOR_STATUS, emptyCanon, normalizeAnchor, validateCanon } from "../schema.mjs";

/** @param {string} root @param {string} workId */
export function canonFile(root, workId) {
  return resolveInside(root, "works", workId, "canon.json");
}

/** @param {string} root @param {string} workId */
export async function readCanon(root, workId) {
  const canon = await withWork(root, workId, () => readJson(canonFile(root, workId), null));
  if (!canon) fail("canon-not-found", `视觉设定不存在：${workId}`);
  return validateCanon(canon);
}

/**
 * Save a canon and bump revision. Never lets a caller write an older revision.
 * @param {string} root
 * @param {any} canon
 * @param {{ expectedRevision?: number | null }} [options]
 */
export async function saveCanon(root, canon, options = {}) {
  const workId = String(canon?.workId ?? "");
  if (!workId) fail("bad-canon", "canon.workId 不能为空");
  return withWork(root, workId, async () => {
    const current = await readJson(canonFile(root, workId), null);
    if (Number.isInteger(options.expectedRevision) && current && current.revision !== options.expectedRevision) {
      fail("revision-conflict", `视觉设定已被修改：期望 revision ${options.expectedRevision}，实际 ${current.revision}`);
    }
    const next = emptyCanon(
      {
        ...canon,
        revision: (current?.revision ?? 0) + 1,
        createdAt: current?.createdAt ?? canon.createdAt,
        updatedAt: new Date().toISOString(),
      },
      { workId },
    );
    validateCanon(next);
    await writeJsonAtomic(canonFile(root, workId), next);
    return next;
  });
}

/** @param {string} root @param {string} workId */
export async function listCanons(root, workId) {
  const worksDir = resolveInside(root, "works");
  const ids = workId ? [workId] : await listDirs(worksDir);
  const result = [];
  for (const id of ids) {
    const canon = await withWork(root, id, () => readJson(canonFile(root, id), null));
    if (canon) result.push(canon);
  }
  return result;
}

/**
 * Apply one author decision to one anchor. Locked anchors stay locked unless
 * the author explicitly unlocks them; rejected anchors never enter a pack.
 * @param {{ root: string; workId: string; anchorId: string; patch: any; expectedRevision?: number }} input
 */
export async function updateAnchor(input) {
  const { root, workId, anchorId } = input;
  return withWork(root, workId, async () => {
    const canon = await readCanon(root, workId);
    if (Number.isInteger(input.expectedRevision) && canon.revision !== input.expectedRevision) {
      fail("revision-conflict", `视觉设定已被修改：期望 revision ${input.expectedRevision}，实际 ${canon.revision}`);
    }
    let found = null;
    for (const character of canon.characters) {
      const anchor = character.anchors.find(item => item.anchorId === anchorId) ??
        character.variants?.flatMap(v => v.anchors).find(item => item.anchorId === anchorId);
      if (anchor) {
        found = anchor;
        break;
      }
    }
    if (!found) fail("anchor-not-found", `锚点不存在：${anchorId}`);
    const patch = input.patch ?? {};
    if (patch.status !== undefined) {
      if (!ANCHOR_STATUS.includes(patch.status)) fail("bad-status", `status 不合法：${patch.status}`);
      if (found.status === "locked" && patch.status !== "locked" && patch.unlock !== true) {
        fail("anchor-locked", "锚点已锁定；要改状态请显式 unlock");
      }
      if (patch.status === "locked" && found.status !== "confirmed" && found.status !== "locked") {
        fail("invalid-transition", "锁定只能从 confirmed 进入：先确认这条锚点，再锁定");
      }
      if (found.status === "rejected" && patch.status !== "draft" && patch.status !== "rejected" && patch.reopen !== true) {
        fail("invalid-transition", "被否决的锚点要先 reopen 回 draft，再重新确认");
      }
      found.status = patch.status;
    }
    if (patch.value !== undefined) {
      if (found.status === "locked" && patch.force !== true) fail("anchor-locked", "锚点已锁定；要改写请显式 force");
      const value = String(patch.value ?? "").trim();
      if (!value) fail("bad-anchor", "value 不能为空");
      found.value = value.slice(0, 120);
    }
    if (patch.confidence !== undefined) found.confidence = Math.max(0, Math.min(1, Number(patch.confidence)));
    if (patch.fromChapter !== undefined) found.fromChapter = Math.max(1, Math.trunc(Number(patch.fromChapter)));
    if (patch.toChapter !== undefined) found.toChapter = Math.max(1, Math.trunc(Number(patch.toChapter)));
    if (patch.note !== undefined) found.note = String(patch.note).slice(0, 200);
    const next = { ...canon, revision: canon.revision + 1, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(canonFile(root, workId), next);
    return { canon: next, anchor: found };
  });
}

/**
 * Add a character scaffold with no anchors (author fills or extraction runs).
 * @param {string} root @param {string} workId @param {{ name: string; aliases?: string[] }} input
 */
export async function addCharacter(root, workId, input) {
  const name = String(input?.name ?? "").trim();
  if (!name) fail("bad-character", "角色名不能为空");
  const canon = await readCanon(root, workId);
  if (canon.characters.some((character) => character.name === name)) fail("character-exists", `角色已存在：${name}`);
  canon.characters.push({
    characterId: newId("char"),
    name,
    aliases: Array.isArray(input.aliases) ? input.aliases.map(String) : [],
    role: "supporting",
    anchors: [],
    confidence: 0.2,
    locked: false,
  });
  return saveCanon(root, canon, { expectedRevision: canon.revision });
}

/**
 * Filter a canon for one chapter boundary. Variants outside the boundary and
 * rejected anchors are removed; draft anchors are kept but flagged.
 * @param {any} canon
 * @param {number} maxChapterIndex
 */
export function canonForChapter(canon, maxChapterIndex) {
  const limit = Number(maxChapterIndex ?? canon.maxChapterIndex);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > canon.maxChapterIndex) {
    fail("spoiler-blocked", "目标章超出当前视觉设定的剧透边界");
  }
  function visible(anchors = []) {
    return anchors.flatMap((anchor) => {
      if (anchor.status === "rejected" || anchor.fromChapter > limit || anchor.toChapter < limit) return [];
      const evidence = (anchor.evidence ?? []).filter((item) => !item.unresolved && item.chapterIndex <= limit);
      if (anchor.evidence?.length && !evidence.length) return [];
      return [{ ...anchor, evidence }];
    });
  }
  const scenes = canon.scenes.filter((scene) => (scene.chapterIndex ?? 1) <= limit);
  return {
    ...canon,
    maxChapterIndex: limit,
    // A global hook may quote a scene removed by this boundary or a previous import.
    cover: { ...canon.cover, hook: scenes[0]?.summary ?? "" },
    characters: canon.characters.filter(character => {
      const evidence = character.anchors.flatMap(anchor => anchor.evidence ?? []);
      return !evidence.length || evidence.some(item => item.chapterIndex <= limit);
    }).map((character) => {
      let anchors = visible(character.anchors);
      const activeVariants = (character.variants ?? [])
        .filter((variant) => variant.fromChapter <= limit && limit <= (variant.toChapter ?? 9999))
        .map((variant) => ({ ...variant, anchors: visible(variant.anchors) }));
      for (const variant of activeVariants) {
        const kinds = new Set(variant.anchors.map((anchor) => anchor.kind));
        anchors = anchors.filter((anchor) => !kinds.has(anchor.kind));
        anchors.push(...variant.anchors.map((anchor) => ({ ...anchor, variantId: variant.variantId })));
      }
      return { ...character, anchors, variants: activeVariants, activeVariants };
    }),
    scenes,
  };
}

/** @param {any} anchor */
export function anchorLabel(anchor) {
  const labels = {
    face: "脸型",
    hair: "发型",
    eyes: "眼睛",
    body: "体型",
    skin: "肤色",
    clothing: "服装",
    prop: "道具",
    mark: "标志",
    action: "动作",
    color: "颜色",
    other: "其他",
  };
  return labels[anchor?.kind] ?? "其他";
}
