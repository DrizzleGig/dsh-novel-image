import { anchorLabel, canonForChapter } from "../canon/store.mjs";

/**
 * Build the text half of the vision call. The caller appends one image block.
 * @param {{ canon: any; pack: any; task: string; platform?: any }} input
 */
export function buildCritiqueMessages(input) {
  const { pack, task } = input;
  const canon = canonForChapter(input.canon, pack.input.maxChapterIndex);
  const anchors = [];
  for (const character of canon.characters ?? []) {
    if (pack.input.characterIds && !pack.input.characterIds.includes(character.characterId)) continue;
    for (const anchor of character.anchors ?? []) {
      if (anchor.status !== "locked" && anchor.status !== "confirmed") continue;
      anchors.push({
        anchorId: anchor.anchorId,
        character: character.name,
        kind: anchorLabel(anchor),
        value: anchor.value,
        status: anchor.status,
        quote: anchor.evidence?.[0]?.quote?.slice(0, 120) ?? "",
      });
    }
  }
  const system = [
    "你是小说视觉审稿人。你只对照给定的视觉设定审稿，不评价泛泛的“美丑”，不臆造画面里没有的细节。",
    "只输出一个 JSON 对象，不要 Markdown 代码围栏。",
    "如果图片没有真正传给你（例如你只看到占位文本），必须输出 {\"vision\":false}，不要假装看过。",
    "每个 anchorId 只能来自下面给出的列表；看不清就写 unclear，不要猜。",
    "locked 锚点必须逐条给出结论；与锁定值冲突时，severity 至少为 major。",
  ].join("\n");
  const user = [
    `任务：${task}`,
    `剧透边界：第 ${canon.maxChapterIndex} 章`,
    input.platform ? `平台：${input.platform.label}（${input.platform.width}×${input.platform.height}，${input.platform.aspect}）` : "",
    "",
    "视觉设定（只审这些）：",
    ...anchors.map(
      (anchor) =>
        `- anchorId=${anchor.anchorId} | 角色=${anchor.character} | 类型=${anchor.kind} | 期望=${anchor.value} | 状态=${anchor.status}${anchor.quote ? ` | 原文=${anchor.quote}` : ""}`,
    ),
    "",
    "本次提示词包（用于判断构图/风格是否偏离）：",
    `positive: ${pack.output.positive}`,
    pack.output.negative ? `negative: ${pack.output.negative}` : "",
    pack.brief?.composition ? `composition: ${pack.brief.composition}` : "",
    pack.brief?.text ? `画面文字: ${pack.brief.text}` : "",
    "",
    "请输出 JSON：",
    JSON.stringify(
      {
        vision: true,
        overall: "pass | minor | major | unusable",
        anchorChecks: [
          {
            anchorId: "…",
            status: "matched | partial | missing | wrong | unclear",
            severity: "info | minor | major",
            observed: "你在图里看到什么（或看不清）",
            note: "为什么",
          },
        ],
        compositionChecks: [
          { kind: "title-safe-area | text-artifact | thumbnail | multi-character | face | pose", status: "ok | warn | bad | unclear", note: "…" },
        ],
        styleChecks: [{ kind: "medium | palette | lighting | ai-feel", status: "ok | warn | bad | unclear", note: "…" }],
        keep: ["这版对的、下一版别动"],
        fix: ["下一版要改的"],
        add: ["下一版要补的"],
        unclear: ["看不清、不能确定的"],
        summary: "一句话结论",
      },
      null,
      2,
    ),
  ]
    .filter(Boolean)
    .join("\n");
  return { system, user };
}
