import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs/promises";
import { fail } from "../core/errors.mjs";
import { readJson, resolveInside, withLock, writeJsonAtomic, writeTextAtomic } from "../core/storage.mjs";

// All service instances in one Host share the same per-work lock. Nested
// source/canon operations inside one transaction must not queue behind it.
const active = new AsyncLocalStorage();

function chapterFile(dir, id) {
  if (!/^c[0-9]+$/.test(id)) fail("bad-chapter", "无效章节编号");
  return resolveInside(dir, "source", id + ".txt");
}

async function rollback(dir, file, backup, workId) {
  if (backup.work?.workId !== workId || backup.canon?.workId !== workId ||
      !Array.isArray(backup.work.chapters) || !Array.isArray(backup.chapters)) {
    fail("bad-journal", "增量恢复记录不完整，请保留现场");
  }
  const original = new Set(backup.work.chapters.map(c => c.chapterId));
  for (const [id, text] of backup.chapters) {
    chapterFile(dir, id);
    if (typeof text !== "string" && (text !== null || original.has(id))) {
      fail("bad-journal", "增量恢复记录与章节不符，请保留现场");
    }
  }
  for (const [id, text] of backup.chapters) {
    const target = chapterFile(dir, id);
    if (text === null) await fs.rm(target, { force: true });
    else await writeTextAtomic(target, text);
  }
  await writeJsonAtomic(resolveInside(dir, "work.json"), backup.work);
  await writeJsonAtomic(resolveInside(dir, "canon.json"), backup.canon);
  await fs.unlink(file);
}

export function withWork(root, workId, fn) {
  const dir = resolveInside(root, "works", workId);
  const key = process.platform === "win32" ? dir.toLowerCase() : dir;
  if (active.getStore() === key) return fn();
  return withLock("work:" + key, async () => {
    const file = resolveInside(dir, "incremental.pending.json");
    const backup = await readJson(file, null);
    if (backup?.pid && backup.pid !== process.pid) {
      let running = true;
      try { process.kill(backup.pid, 0); }
      catch (error) {
        if (error.code !== "ESRCH") throw error;
        running = false;
      }
      if (running) fail("work-busy", "另一个进程正在更新作品，请稍后重试");
    }
    if (backup) await rollback(dir, file, backup, workId);
    return active.run(key, fn);
  });
}

// A durable undo record precedes the first change. Removing it commits the
// batch. Recovery is idempotent, including an interruption during rollback.
export async function commitIncremental(root, work, canon, prepared, saveCanon) {
  const dir = resolveInside(root, "works", work.workId);
  const file = resolveInside(dir, "incremental.pending.json");
  const before = new Map(work.chapters.map(c => [c.chapterId, c.hash]));
  const after = new Map(prepared.chapters.map(c => [c.chapterId, c]));
  const changes = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    if (before.get(id) === after.get(id)?.hash) continue;
    const target = chapterFile(dir, id);
    let old = null;
    try { old = await fs.readFile(target, "utf8"); }
    catch (error) { if (error.code !== "ENOENT" || before.has(id)) throw error; }
    changes.push([id, old]);
  }
  const backup = { pid: process.pid, work, canon, chapters: changes };
  await writeJsonAtomic(file, backup);
  try {
    for (const [id] of changes) {
      const target = chapterFile(dir, id);
      if (after.has(id)) await writeTextAtomic(target, after.get(id).text);
      else await fs.unlink(target);
    }
    await writeJsonAtomic(resolveInside(dir, "work.json"), prepared.work);
    const next = await saveCanon();
    await fs.unlink(file);
    return next;
  } catch (error) {
    await rollback(dir, file, backup, work.workId);
    throw error;
  }
}
