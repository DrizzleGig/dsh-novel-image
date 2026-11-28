/**
 * Merge a freshly extracted canon into an existing author-reviewed canon.
 * Author decisions win: locked/confirmed anchors keep status and evidence;
 * existing variants survive; characters that disappeared from the fresh draft
 * are kept rather than silently deleted.
 * @param {any} existing
 * @param {any} fresh
 */
export function mergeCanonDraft(existing, fresh) {
  if (!existing) return fresh;
  const merged = structuredClone(fresh);
  merged.cover = {
    ...fresh.cover,
    ...Object.fromEntries(
      ["title", "subtitle", "author", "hook", "titleSafeArea"].filter((key) => existing.cover?.[key]).map((key) => [key, existing.cover[key]]),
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
    const keep = new Map(
      (oldCharacter.anchors ?? [])
        .filter((anchor) => anchor.status === "locked" || anchor.status === "confirmed")
        .map((anchor) => [`${anchor.kind}\u0000${anchor.value}`, anchor]),
    );
    const freshKeys = new Set();
    target.anchors = (target.anchors ?? []).map((anchor) => {
      const key = `${anchor.kind}\u0000${anchor.value}`;
      freshKeys.add(key);
      const old = keep.get(key);
      return old ? { ...anchor, anchorId: old.anchorId, status: old.status, evidence: old.evidence, note: old.note ?? anchor.note } : anchor;
    });
    for (const [key, old] of keep) {
      if (!freshKeys.has(key)) target.anchors.push(structuredClone(old));
    }
    if (oldCharacter.variants?.length) target.variants = structuredClone(oldCharacter.variants);
  }
  return merged;
}
