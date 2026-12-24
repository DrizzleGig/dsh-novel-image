import { fail } from "../core/errors.mjs";
import { newId } from "../core/ids.mjs";
import { readCanon, saveCanon, canonForChapter, anchorLabel } from "./store.mjs";
import { loadChapters } from "../source/import.mjs";
import { withWork } from "../source/transaction.mjs";
import { buildCanonDraft } from "./extract.mjs";
import { mergeCanonDraft } from "./merge.mjs";

export function chapterScenes(view, chapters) {
  const scenes = [...view.scenes];
  const covered = new Set(scenes.map(s => s.chapterIndex));
  // The ranked highlights are capped. A chapter without a highlight can still
  // be illustrated from its opening without borrowing another chapter's text.
  for (const chapter of chapters) {
    if (covered.has(chapter.index)) continue;
    const quote = chapter.text.slice(0, 240);
    const characters = view.characters.filter(c => [c.name, ...c.aliases].some(n => quote.includes(n))).map(c => c.name);
    scenes.push({ sceneId: "opening-" + chapter.chapterId, chapterIndex: chapter.index, chapterId: chapter.chapterId,
      quote, summary: quote.slice(0, 120), characters, fallback: true });
  }
  return scenes.sort((a, b) => a.chapterIndex - b.chapterIndex);
}

const show = a => ({ kind: a.kind, value: a.value, status: a.status, source: a.source,
  variantId: a.variantId, chapter: a.evidence[0]?.chapterIndex, quote: a.evidence[0]?.quote });

export function visualCheck(view, selected, includeDraft = true) {
  const actual = canonForChapter(view, view.maxChapterIndex);
  const ids = new Set(selected ?? actual.characters.map(c => c.characterId));
  return actual.characters.filter(c => ids.has(c.characterId)).map(c => {
    const base = view.characters.find(item => item.characterId === c.characterId);
    const current = c.anchors.filter(a => includeDraft || a.status !== "draft");
    const warnings = [];
    const changes = [];
    const byKind = new Set(current.map(a => a.kind));
    for (const kind of byKind) {
      const items = current.filter(a => a.kind === kind);
      const values = [...new Set(items.map(a => a.value))];
      const label = anchorLabel(items[0]);
      if (values.length > 1 && !["prop", "mark", "action", "other"].includes(kind)) {
        warnings.push(label + "有多种描写，请核对章节和换装范围");
      }
      const variants = c.activeVariants.filter(v => v.anchors.some(a => a.kind === kind));
      if (variants.length > 1) warnings.push(label + "存在重叠变体，后列的变体优先");
      const original = base.anchors.filter(a => a.kind === kind && a.status !== "rejected" &&
        !(a.fromChapter > view.maxChapterIndex || a.toChapter < view.maxChapterIndex) && (includeDraft || a.status !== "draft"));
      if (variants.length && items.some(a => a.variantId)) {
        const from = original.map(a => a.value);
        if (from.join("、") !== values.join("、")) {
          changes.push({ kind, label, from, to: values, variant: variants.at(-1).label });
          if (original.some(a => a.status === "locked" && !values.includes(a.value))) warnings.push(label + "覆盖了基础锁定项，请确认");
        }
      }
    }
    return { characterId: c.characterId, name: c.name, current: current.map(show), changes, warnings,
      timeline: [...base.anchors.filter(a => a.status !== "rejected").map(a => ({ ...show(a), chapter: a.fromChapter ?? a.evidence[0]?.chapterIndex ?? 1, end: a.toChapter })),
        ...base.variants.map(v => ({ chapter: v.fromChapter, end: v.toChapter, value: v.label, variant: true }))]
        .sort((a, b) => a.chapter - b.chapter) };
  });
}

export function decideIdentity(service, input) {
  const { root } = service;
  const { workId, expectedRevision } = input;
  return withWork(root, workId, async () => {
    const stored = await readCanon(root, workId);
    if (stored.revision !== expectedRevision) fail("revision-conflict", "设定已变化，请刷新后重新核对");
    const visible = await service.getCanon(workId);
    const actor = stored.characters.find(c => c.characterId === input.characterId);
    if (input.action !== "ignore" && (!actor || !visible.characters.some(c => c.characterId === actor.characterId))) {
      fail("character-not-found", "请选择当前章节范围内的角色");
    }
    if (input.action === "aliases") {
      const { work, chapters } = await loadChapters(root, workId, stored.maxChapterIndex);
      const other = new Set(stored.characters.flatMap(c => c === actor ? [c.name] : [c.name, ...c.aliases]));
      const seen = name => chapters.some(ch => ch.text.includes(name));
      const aliases = [...new Set(String(input.names ?? "").split(/[，,、\s]+/).filter(Boolean))];
      if (aliases.some(n => n.length > 60 || other.has(n) || !seen(n))) fail("bad-alias", "别名须出现在可见原文中，且不能与已有姓名冲突");
      actor.aliases = [...new Set([...actor.aliases.filter(n => !seen(n)), ...aliases])];
      if (actor.aliases.length > 20) fail("bad-alias", "每个角色最多 20 个别名");
      const fresh = buildCanonDraft({ work, chapters, characterNames: stored.characters.map(c => c.name),
        maxChapterIndex: stored.maxChapterIndex, aliases: new Map(stored.characters.map(c => [c.name, c.aliases])) });
      const merged = mergeCanonDraft(stored, fresh);
      await saveCanon(root, merged, { expectedRevision });
    } else {
      const item = visible.pendingOwnership.find(row => row.key === input.key);
      if (!item) fail("claim-expired", "这条描写已处理或不在可见范围内");
      if (input.action === "assign") {
        const value = String(input.value ?? "").trim();
        if (!item.candidates.includes(actor.characterId) || !value || value.length > 120) fail("bad-owner", "请选择句中角色并填写不超过 120 字的设定");
        if (actor.anchors.length >= 120) fail("anchor-limit", "请先整理已有设定");
        if (actor.anchors.some(a => a.kind === item.kind && a.value === value)) fail("duplicate-anchor", "已有相同设定，请核对原项或忽略该句");
        actor.anchors.push({ anchorId: newId("anc"), kind: item.kind, value, source: "user", status: "confirmed",
          evidence: [{ chapterId: item.chapterId, chapterIndex: item.chapterIndex, quote: item.quote, note: "作者指定归属" }] });
      } else if (input.action !== "ignore") fail("bad-action", "请选择归属或忽略");
      (stored.ownership ??= []).push({ key: item.key, owner: input.action === "assign" ? actor.characterId : "" });
      await saveCanon(root, stored, { expectedRevision });
    }
    return service.getCanon(workId);
  });
}
