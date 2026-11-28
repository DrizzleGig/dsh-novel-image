/**
 * Vision prompt for "learn a style/layout from one reference image".
 * The model must not claim to see the image if it cannot.
 * @param {{ kind?: "cover" | "character"; asset?: any }} input
 */
export function buildStyleMessages(input = {}) {
  const kind = input.kind === "character" ? "人物设计图" : "封面/海报";
  const system = [
    "你是小说视觉设计的提示词工程师。你只分析给你的这一张参考图，提取可复用的设计风格与布局规律。",
    "不要评价美丑，不要猜测作者身份；不要编造图里没有的元素。",
    "如果图片没有真正传给你，必须输出 {\"vision\":false}。",
    "只输出一个 JSON 对象，不要 Markdown 代码围栏。",
  ].join("\n");
  const user = [
    `参考类型：${kind}`,
    "请提取：",
    "1. medium：媒介/画风（写实、厚涂、国风、二次元、水墨、拼贴等）",
    "2. palette：主色/辅色（可用中文色名或 hex，最多 6 个）",
    "3. composition：构图规律（主体位置、视线、留白、前中后景）",
    "4. titleArea：标题/文字通常放在哪、是否留白、是否被主体压住",
    "5. subjectPlacement：人物/主体在画面中的位置与比例",
    "6. typography：字体气质/排版方式（如无文字写“无”）",
    "7. lighting：光影逻辑",
    "8. rendering：材质/细节程度",
    "9. genreCues：题材线索（仙侠/都市/悬疑/科幻/言情等）",
    "10. promptPrefix：一段可直接放进正向提示词的风格前缀（中文，<=80字）",
    "11. promptNegative：这段风格要避免的东西（中文，<=80字）",
    "12. layoutNotes：给封面排版的布局建议（中文，<=120字）",
    "13. confidence：0–1",
    "JSON 结构示例：",
    JSON.stringify(
      {
        vision: true,
        name: "风格名（你起一个短名）",
        medium: "…",
        palette: ["…"],
        composition: "…",
        titleArea: "…",
        subjectPlacement: "…",
        typography: "…",
        lighting: "…",
        rendering: "…",
        genreCues: ["…"],
        promptPrefix: "…",
        promptNegative: "…",
        layoutNotes: "…",
        confidence: 0.5,
      },
      null,
      2,
    ),
  ].join("\n");
  return { system, user };
}
