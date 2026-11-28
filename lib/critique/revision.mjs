import { newId } from "../core/ids.mjs";
import { asArray, asString } from "../schema.mjs";

/** @param {string[]} list */
function uniq(list) {
  return [...new Set(list.map((item) => String(item ?? "").trim()).filter(Boolean))];
}

/**
 * Turn a critique into two usable revision prompts: edit (keep composition)
 * and regenerate (re-roll). Pure function.
 * @param {{ critique: any; pack: any; mode?: "edit" | "regenerate" }} input
 */
export function buildRevision(input) {
  const { critique, pack } = input;
  const checks = asArray(critique.anchorChecks);
  const keep = [];
  const fix = [];
  const add = [];
  const lockedKeep = [];
  for (const check of checks) {
    const label = `${check.character}的${check.kind}`;
    if (check.status === "matched") {
      keep.push(`${label}（${check.expected}）保持不变`);
      if (check.locked) lockedKeep.push(`${label}=${check.expected}`);
    } else if (check.status === "missing") {
      add.push(`补上${label}：${check.expected}`);
    } else if (check.status === "wrong") {
      fix.push(`把${label}改成：${check.expected}`);
    } else if (check.status === "partial") {
      fix.push(`修正${label}，向“${check.expected}”靠拢`);
    }
  }
  for (const item of asArray(critique.keep)) keep.push(item);
  for (const item of asArray(critique.fix)) fix.push(item);
  for (const item of asArray(critique.add)) add.push(item);
  const negatives = [];
  for (const check of asArray(critique.styleChecks)) {
    if (check.status === "bad" || check.status === "warn") negatives.push(check.note || check.kind);
  }
  for (const check of asArray(critique.compositionChecks)) {
    if (check.status === "bad" || check.status === "warn") negatives.push(check.note || check.kind);
  }
  if (critique.overall === "unusable") negatives.push("整体不可用，建议换构图或换模型重抽");
  const keepList = uniq(keep);
  const fixList = uniq(fix);
  const addList = uniq(add);
  const negativeAdditions = uniq(negatives);
  const delta = [
    keepList.length ? `保留：${keepList.join("；")}` : "",
    fixList.length ? `修改：${fixList.join("；")}` : "",
    addList.length ? `新增：${addList.join("；")}` : "",
    lockedKeep.length ? `不要动：${lockedKeep.join("；")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const isCover = pack.task === "cover";
  const editPrompt = [
    isCover ? "在保留原构图、主体位置和标题安全区的前提下修改：" : "在保留原构图和人物位置的前提下修改：",
    delta || "只做小幅修正，不要重画整张。",
    negativeAdditions.length ? `避免：${negativeAdditions.join("；")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const regeneratePrompt = [
    pack.output.positive,
    "",
    delta ? `修正要求：\n${delta}` : "",
    negativeAdditions.length ? `避免：${negativeAdditions.join("；")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const warnings = [];
  if (critique.warnings?.length) warnings.push(...critique.warnings);
  if (asArray(critique.unclear).length) warnings.push(`有看不清的项：${asArray(critique.unclear).join("；")}；不要当成确定结论`);
  if (pack.task === "cover" && asArray(critique.compositionChecks).some((check) => check.kind === "title-safe-area" && check.status !== "ok")) {
    warnings.push("封面标题安全区有问题：优先 edit，不要直接 regenerate 把构图换掉");
  }
  return {
    schemaVersion: 1,
    revisionId: newId("rev"),
    critiqueId: critique.critiqueId ?? "",
    packId: pack.packId,
    mode: input.mode === "regenerate" ? "regenerate" : "edit",
    delta,
    editPrompt,
    regeneratePrompt,
    negativeAdditions,
    keep: keepList,
    fix: fixList,
    add: addList,
    target: pack.target,
    warnings,
    createdAt: new Date().toISOString(),
  };
}
