import { quoteExists } from "./extract.mjs";

// Reconcile only against text the caller is allowed to read. Retain unresolved
// quotes privately so a later widening or manual review can recover them.
export function reconcileEvidence(canon, chapters, previousChapters = [], partial = false) {
  const previous = new Map(previousChapters.map(c => [c.chapterId, c.hash]));
  const byId = new Map(chapters.map(c => [c.chapterId, c]));
  const matches = new Map();
  for (const character of canon.characters) {
    const anchors = [...character.anchors, ...character.variants.flatMap(v => v.anchors)];
    for (const anchor of anchors) {
      for (const item of anchor.evidence) {
        const original = byId.get(item.chapterId);
        // Never promote a hidden quote just because the same sentence occurs earlier.
        if (item.chapterIndex > chapters.length && (!previous.size || partial)) continue;
        const changed = previous.has(item.chapterId) && previous.get(item.chapterId) !== original?.hash;
        if (original && !changed && !item.unresolved && quoteExists(item.quote, original.text)) {
          item.chapterIndex = original.index;
          continue;
        }
        if (!matches.has(item.quote)) matches.set(item.quote, chapters.filter(c => quoteExists(item.quote, c.text)));
        const found = matches.get(item.quote);
        if (found.length === 1) {
          item.chapterId = found[0].chapterId;
          item.chapterIndex = found[0].index;
          delete item.unresolved;
        } else item.unresolved = true;
      }
    }
  }
  return canon;
}

// Unlike the compiler, the review view keeps rejected and inactive decisions.
// Never persist this projection, as that would discard hidden author edits.
export function reviewCanon(canon, chapters) {
  const limit = canon.maxChapterIndex;
  const seen = name => chapters.some(c => c.text.includes(name));
  let hidden = 0, pending = 0;
  function visible(items) {
    return items.flatMap(anchor => {
      const evidence = anchor.evidence.filter(e => !e.unresolved && e.chapterIndex <= limit);
      if (anchor.evidence.length && !evidence.length) {
        if (anchor.evidence.some(e => e.unresolved)) pending++;
        else hidden++;
        return [];
      }
      return [{ ...anchor, evidence }];
    });
  }
  const characters = canon.characters.flatMap(c => {
    const anchors = visible(c.anchors);
    if (!seen(c.name) && !anchors.length) { hidden++; return []; }
    const variants = c.variants.flatMap(v => {
      if (v.fromChapter > limit) { hidden++; return []; }
      const items = visible(v.anchors);
      return items.length ? [{ ...v, anchors: items }] : [];
    });
    return [{ ...c, aliases: c.aliases.filter(seen), anchors, variants }];
  });
  const scenes = canon.scenes.filter(s => s.chapterIndex <= limit);
  const { ownership, ...publicCanon } = canon;
  return {
    ...publicCanon, characters, scenes, hiddenCount: hidden, reviewCount: pending,
    locations: canon.locations.filter(l => seen(l.name)).map(l => ({ ...l, anchors: visible(l.anchors) })),
    cover: { ...canon.cover, hook: scenes[0]?.summary ?? "" },
  };
}
