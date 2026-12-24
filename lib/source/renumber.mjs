import { readCanon, saveCanon } from "../canon/store.mjs";
import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { resolveInside, sha256, writeJsonAtomic } from "../core/storage.mjs";
import { loadChapters, splitLongBlock } from "./import.mjs";
import { commitIncremental, withWork } from "./transaction.mjs";

// Legacy work.json has only titles and block numbers. Adjacent equal titles
// are candidates, never sufficient evidence to silently change the book.
export async function renumber(root, input) {
  const { workId } = input;
  return withWork(root, workId, async () => {
    const canon = await readCanon(root, workId);
    const { work, chapters } = await loadChapters(root, workId);
    if (work.source.numbering === "chapters") fail("already-mapped", "作品已按原章编号");
    if (canon.maxChapterIndex !== chapters.length) {
      fail("spoiler-blocked", "当前仅查看部分章节。请在完整导入范围内核对旧编号，避免合并隐藏内容。");
    }
    const join = new Set(input.join ?? []);
    const groups = [];
    const map = new Map();
    const rows = chapters.map((c, i) => {
      const candidate = i > 0 && chapters[i - 1].title === c.title;
      if (join.has(c.index) && !candidate) fail("bad-map", "只能合并相邻且同标题的片段");
      if (!join.has(c.index)) groups.push([]);
      groups.at(-1).push(c);
      map.set(c.index, groups.length);
      return { index: c.index, title: c.title, chars: c.chars, candidate, next: groups.length,
        start: c.text.slice(0, 35), end: c.text.slice(-35) };
    });
    if (join.size !== chapters.length - groups.length) fail("bad-map", "合并编号不在作品中");
    const token = sha256(JSON.stringify([workId, work.source.contentHash, canon.revision, rows]));
    if (!input.confirm) return { rows, token, revision: canon.revision, count: groups.length };
    if (input.confirm !== token || input.expectedRevision !== canon.revision) fail("revision-conflict", "预览已过期，请重新核对章节");
    const merged = groups.map((group, i) => {
      const text = group.map(c => c.text).join("\n");
      return { chapterId: "c" + String(i + 1).padStart(4, "0"), index: i + 1, title: group[0].title,
        text, hash: sha256(text), chars: text.length, segments: splitLongBlock(text).length };
    });
    const mapped = index => map.get(index) ?? (index > chapters.length && index !== 9999 ? index - join.size : index);
    const contentHash = sha256(merged.map(c => c.chapterId + ":" + c.hash).join("|"));
    const cap = Object.hasOwn(work.source, "chapterLimit") ? work.source.chapterLimit : work.source.maxChapterIndex;
    const nextWork = { ...work, updatedAt: new Date().toISOString(), source: { ...work.source, numbering: "chapters",
      contentHash, chapterLimit: cap == null ? null : mapped(cap), chapterCount: merged.length, maxChapterIndex: merged.length },
      chapters: merged.map(({ text, ...meta }) => meta) };
    const copy = structuredClone(canon);
    copy.source.contentHash = contentHash;
    copy.maxChapterIndex = merged.length;
    const remap = e => {
      if (!map.has(e.chapterIndex)) return;
      e.chapterIndex = mapped(e.chapterIndex);
      e.chapterId = merged[e.chapterIndex - 1].chapterId;
    };
    function range(item) {
      if (item.fromChapter) item.fromChapter = mapped(item.fromChapter);
      if (item.toChapter) item.toChapter = mapped(item.toChapter);
    }
    for (const c of [...copy.characters, ...copy.locations]) {
      for (const v of c.variants ?? []) range(v);
      for (const a of [...c.anchors, ...(c.variants ?? []).flatMap(v => v.anchors)]) {
        range(a);
        a.evidence.forEach(remap);
      }
    }
    copy.scenes.forEach(remap);
    const backup = newId("numbering") + ".json";
    await writeJsonAtomic(resolveInside(root, "works", workId, "backups", backup), { work, canon, chapters });
    const saved = await commitIncremental(root, work, canon, { work: nextWork, chapters: merged },
      () => saveCanon(root, copy, { expectedRevision: canon.revision }));
    return { count: merged.length, backup, revision: saved.revision };
  });
}
