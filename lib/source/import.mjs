import fs from "node:fs/promises";
import path from "node:path";
import { withWork } from "./transaction.mjs";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { ensureDir, readJson, resolveInside, sha256, writeJsonAtomic, writeTextAtomic } from "../core/storage.mjs";

const CHAPTER_HEADING = /^\s*(第[一二三四五六七八九十百千万零〇\d]+[章节卷回篇部]|Chapter\s+\d+|\d+[.、])\s*(.*)$/i;

/** @param {string} text */
export function normalizeText(text) {
  return String(text ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .trim();
}

/** @param {string} text */
export function splitLongBlock(text, size = 3000) {
  const chunks = [];
  let rest = text.trim();
  while (rest.length > size) {
    const window = rest.slice(0, size);
    const cut = Math.max(window.lastIndexOf("。"), window.lastIndexOf("\n"), window.lastIndexOf("！"), window.lastIndexOf("？"));
    const end = cut > size * 0.5 ? cut + 1 : size;
    chunks.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/**
 * Split a manuscript into chapters. Recognizes common Chinese chapter headings;
 * An unheaded passage is one chapter. Processing chunks never set the spoiler boundary.
 * @param {string} text
 */
export function splitChapters(text, { legacy = false } = {}) {
  const normalized = normalizeText(text);
  if (!normalized) fail("empty-text", "正文为空");
  const lines = normalized.split("\n");
  const chapters = [];
  let current = { title: "开篇", lines: [] };
  for (const line of lines) {
    const match = line.match(CHAPTER_HEADING);
    if (match && line.trim().length <= 40) {
      if (current.lines.join("\n").trim()) chapters.push(current);
      current = { title: line.trim(), lines: [] };
      continue;
    }
    current.lines.push(line);
  }
  if (current.lines.join("\n").trim()) chapters.push(current);
  if (chapters.length === 0) chapters.push({ title: "开篇", lines: lines });

  const result = [];
  for (const chapter of chapters) {
    const body = chapter.lines.join("\n").trim();
    if (!body) continue;
    const blocks = splitLongBlock(body);
    if (legacy) {
      for (const block of blocks) result.push({ title: chapter.title, text: block, segments: 1 });
    } else result.push({ title: chapter.title, text: body, segments: blocks.length });
  }
  return result.map((chapter, index) => ({
    chapterId: `c${String(index + 1).padStart(4, "0")}`,
    index: index + 1,
    title: chapter.title.slice(0, 80),
    text: chapter.text,
    hash: sha256(chapter.text),
    chars: chapter.text.length,
    segments: chapter.segments,
  }));
}

/**
 * Prepare an in-memory work record; persistence is saveWork().
 * @param {{ title: string; text: string; maxChapterIndex?: number }} input
 */
export function prepareWork(input) {
  const title = String(input.title ?? "").trim() || "未命名作品";
  const all = splitChapters(input.text, { legacy: input.legacy });
  const maxChapterIndex = input.maxChapterIndex ?? all.length;
  if (!Number.isSafeInteger(maxChapterIndex) || maxChapterIndex < 1) fail("bad-boundary", "章节上限必须是正整数");
  const chapters = all.filter((chapter) => chapter.index <= maxChapterIndex);
  if (chapters.length === 0) fail("empty-text", "在剧透边界内没有可用章节");
  const contentHash = sha256(chapters.map((chapter) => `${chapter.chapterId}:${chapter.hash}`).join("|"));
  const now = new Date().toISOString();
  return {
    work: {
      schemaVersion: 1,
      workId: newId("work"),
      title,
      source: {
        kind: "text",
        numbering: input.legacy ? "blocks" : "chapters",
        contentHash,
        chapterCount: chapters.length,
        chapterLimit: input.maxChapterIndex ?? null,
        maxChapterIndex: chapters[Math.min(maxChapterIndex, chapters.length) - 1]?.index ?? chapters.length,
        importedAt: now,
      },
      chapters: chapters.map(({ chapterId, index, title: chapterTitle, hash, chars, segments }) => ({
        chapterId,
        index,
        title: chapterTitle,
        hash,
        chars,
        segments,
      })),
      createdAt: now,
      updatedAt: now,
    },
    chapters,
  };
}

/**
 * Persist a prepared work under `.dsh-novel-image/works/<workId>/`.
 * @param {string} root
 * @param {{ work: any; chapters: any[] }} prepared
 */
export async function saveWork(root, prepared) {
  const workDir = resolveInside(root, "works", prepared.work.workId);
  await ensureDir(path.join(workDir, "source"));
  await writeJsonAtomic(path.join(workDir, "work.json"), prepared.work);
  for (const chapter of prepared.chapters) {
    await writeTextAtomic(path.join(workDir, "source", `${chapter.chapterId}.txt`), chapter.text);
  }
  return prepared.work;
}

/** @param {string} root @param {string} workId */
export function loadWork(root, workId) {
  return withWork(root, workId, () => loadWorkUnlocked(root, workId));
}

async function loadWorkUnlocked(root, workId) {
  const file = resolveInside(root, "works", workId, "work.json");
  const work = await readJson(file, null);
  if (!work) fail("work-not-found", `作品不存在：${workId}`);
  return work;
}

/** @param {string} root @param {string} workId @param {string} chapterId */
export function readChapterText(root, workId, chapterId) {
  return withWork(root, workId, () => readChapterTextUnlocked(root, workId, chapterId));
}

async function readChapterTextUnlocked(root, workId, chapterId) {
  const file = resolveInside(root, "works", workId, "source", `${chapterId}.txt`);
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") fail("chapter-not-found", `章节不存在：${chapterId}`);
    throw error;
  }
}

/**
 * Load all chapters within the spoiler boundary.
 * @param {string} root @param {string} workId @param {number} [maxChapterIndex]
 */
export function loadChapters(root, workId, maxChapterIndex = undefined) {
  return withWork(root, workId, () => loadChaptersUnlocked(root, workId, maxChapterIndex));
}

async function loadChaptersUnlocked(root, workId, maxChapterIndex = undefined) {
  const work = await loadWork(root, workId);
  const limit = maxChapterIndex ?? work.source?.maxChapterIndex ?? work.chapters.length;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > work.chapters.length) {
    fail("spoiler-blocked", "超出已导入的章节范围，请先增量导入正文");
  }
  const chapters = [];
  for (const meta of work.chapters) {
    if (meta.index > limit) continue;
    const text = await readChapterTextUnlocked(root, workId, meta.chapterId);
    if (sha256(text) !== meta.hash) fail("stale-source", "章节内容与记录不一致，请重新导入");
    chapters.push({ ...meta, text });
  }
  return { work, chapters, maxChapterIndex: limit };
}

/**
 * Accept the CharacterCard export shape (single card, array, or { characters }).
 * @param {any} json
 */
export function readCharacterCardExport(json) {
  const raw = Array.isArray(json) ? json : Array.isArray(json?.characters) ? json.characters : json?.character ? [json.character] : json?.name ? [json] : [];
  const characters = [];
  for (const card of raw) {
    const name = String(card?.name ?? "").trim();
    if (!name) continue;
    const appearance = (Array.isArray(card?.attributes) ? card.attributes : [])
      .filter((attribute) => attribute?.key === "appearance" || attribute?.key === "外貌")
      .map((attribute) => String(attribute?.value ?? "").trim())
      .filter(Boolean)
      .join("；");
    characters.push({
      name,
      aliases: Array.isArray(card?.aliases) ? card.aliases.map(String).filter(Boolean) : [],
      appearance,
      evidence: Array.isArray(card?.attributes)
        ? card.attributes.flatMap((attribute) => (Array.isArray(attribute?.evidence) ? attribute.evidence : []))
        : [],
    });
  }
  if (characters.length === 0) fail("bad-character-export", "没有从 JSON 里读到角色卡（需要 name/attributes）");
  return {
    title: String(json?.title ?? json?.work?.title ?? "").trim(),
    characters,
  };
}
