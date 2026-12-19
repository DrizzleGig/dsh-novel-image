/**
 * Compare a persisted work's chapter hashes with a new manuscript.
 * Pure function; no filesystem.
 * @param {{ chapters: any[] }} work
 * @param {any[]} nextChapters
 */
export function planIncremental(work, nextChapters) {
  const before = new Map((work.chapters ?? []).map((chapter) => [chapter.index, chapter]));
  const after = new Map((nextChapters ?? []).map((chapter) => [chapter.index, chapter]));
  const added = [];
  const modified = [];
  const removed = [];
  for (const [index, chapter] of after) {
    const previous = before.get(index);
    if (!previous) added.push({ chapterId: chapter.chapterId, index, hash: chapter.hash });
    else if (previous.hash !== chapter.hash || previous.title !== chapter.title) {
      modified.push({
        chapterId: chapter.chapterId,
        index,
        oldHash: previous.hash,
        newHash: chapter.hash,
      });
    }
  }
  for (const [index, chapter] of before) {
    if (!after.has(index)) removed.push({ chapterId: chapter.chapterId, index, hash: chapter.hash });
  }
  return {
    changed: [...added, ...modified, ...removed],
    added,
    modified,
    removed,
    changedCount: added.length + modified.length + removed.length,
    staleCanon: added.length + modified.length + removed.length > 0,
  };
}
