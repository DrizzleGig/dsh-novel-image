/**
 * Cover composition plan. This is deterministic layout guidance; no image
 * composition happens here.
 */

const LAYOUTS = new Set(["top", "bottom", "center", "split"]);

/**
 * @param {{ canon: any; platform: any; layout?: string; title?: string; author?: string }} input
 */
export function planCover(input) {
  const platform = input.platform;
  const layout = LAYOUTS.has(input.layout) ? input.layout : "top";
  const characters = input.canon?.characters ?? [];
  const title = String(input.title ?? input.canon?.cover?.title ?? "").trim();
  const author = String(input.author ?? input.canon?.cover?.author ?? "").trim();
  const safeArea =
    layout === "top"
      ? { topPct: 0, bottomPct: 30, leftPct: 6, rightPct: 6, titleZone: "top" }
      : layout === "bottom"
        ? { topPct: 72, bottomPct: 100, leftPct: 6, rightPct: 6, titleZone: "bottom" }
        : layout === "center"
          ? { topPct: 36, bottomPct: 64, leftPct: 8, rightPct: 8, titleZone: "center" }
          : { topPct: 0, bottomPct: 100, leftPct: 55, rightPct: 100, titleZone: "right" };
  const composition =
    layout === "top"
      ? "主体放在下三分之二，顶部 30% 为标题安全区；大色块、单一焦点"
      : layout === "bottom"
        ? "主体放在上三分之二，底部 28% 为标题安全区；主体脚部不要压字"
        : layout === "center"
          ? "中部横带放标题；主体上下分置或留出中带低纹理区"
          : "左侧 55% 放主视觉，右侧 45% 为标题/文案竖带；左右分栏";
  const risks = [];
  if (characters.length > 2) risks.push(`出镜角色 ${characters.length} 人，封面建议 ≤2 人；多人同框易糊/串脸`);
  if (title.length > 16) risks.push(`书名 ${title.length} 字偏长，缩略图可能读不清；建议 8–12 字或分主副标题`);
  if (!title) risks.push("还没有书名；导出前会留空标题区");
  if (platform?.status === "unverified") risks.push(`${platform.label} 的尺寸/审核规则未核实，发布前查官方`);
  const checklist = [
    "120px 宽缩略图下，主体轮廓与标题区仍能分辨",
    "标题区低纹理/低对比，避免高光、复杂花纹、人物脸部",
    "主体不要顶到标题区；人物眼睛至少离标题带 5% 画幅",
    "平台要求：书名/作者名/角标齐全（按平台）",
    "导出前按平台格式/大小/像素复核",
  ];
  return {
    schemaVersion: 1,
    workId: input.canon?.workId ?? "",
    platform: platform
      ? { id: platform.id, label: platform.label, aspect: platform.aspect, width: platform.width, height: platform.height, status: platform.status }
      : null,
    layout,
    title,
    author,
    safeArea,
    composition,
    subjectPlacement: layout === "split" ? "主体在左栏，右栏留给标题" : "单主体居中或略偏；避免多人正脸",
    titlePlacement: layout === "top" ? "顶部居中/竖排" : layout === "bottom" ? "底部居中/横排" : layout === "center" ? "中部横带" : "右侧竖排",
    thumbnailCheck: "导出后缩到 120px 宽检查：主体是否糊、标题区是否干净",
    checklist,
    risks,
  };
}

export { LAYOUTS };
