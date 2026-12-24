/**
 * Merge a freshly extracted canon into an existing author-reviewed canon.
 * Locked, confirmed and rejected anchors retain their evidence and ranges.
 * existing variants survive; characters that disappeared from the fresh draft
 * are kept rather than silently deleted.
 * @param {any} existing
 * @param {any} fresh
 */
export function mergeCanonDraft(existing, fresh) {
  if (!existing) return fresh;
  const merged = structuredClone(fresh);
  merged.ownership = existing.ownership ?? [];
  merged.cover = {
    ...fresh.cover,
    ...Object.fromEntries(
      ["title", "subtitle", "author", "titleSafeArea"].filter((key) => existing.cover?.[key]).map((key) => [key, existing.cover[key]]),
    ),
  };
  const freshByName = new Map((merged.characters ?? []).map((character) => [character.name, character]));
  for (const oldCharacter of existing.characters ?? []) {
    const target = freshByName.get(oldCharacter.name);
    if (!target) {
      merged.characters.push(structuredClone(oldCharacter));
      continue;
    }
    target.characterId = oldCharacter.characterId;
    target.aliases = oldCharacter.aliases ?? [];
    const keep = new Map(
      (oldCharacter.anchors ?? [])
        .filter((anchor) => ["locked", "confirmed", "rejected"].includes(anchor.status))
        .map((anchor) => [`${anchor.kind}\u0000${anchor.value}`, anchor]),
    );
    const freshKeys = new Set();
    target.anchors = (target.anchors ?? []).map((anchor) => {
      const key = `${anchor.kind}\u0000${anchor.value}`;
      freshKeys.add(key);
      const old = keep.get(key);
      return old ? structuredClone(old) : anchor;
    });
    for (const [key, old] of keep) {
      if (!freshKeys.has(key)) target.anchors.push(structuredClone(old));
    }
    // Never let schema limits evict an author decision behind fresh drafts.
    if (target.anchors.length > 120) target.anchors.sort((a, b) => Number(a.status === "draft") - Number(b.status === "draft"));
    if (oldCharacter.variants?.length) target.variants = structuredClone(oldCharacter.variants);
  }
  return merged;
}
