/** Built-in tool profiles. No model version is hard-coded; users can override. */

export const BUILTIN_PROFILES = Object.freeze([
  {
    id: "natural-zh",
    label: "自然语言（中文）",
    dialect: "natural",
    language: "zh",
    capabilities: {
      negative: false,
      referenceImages: 0,
      seed: true,
      aspectRatio: true,
      textRendering: true,
      edit: true,
    },
    defaultAspect: "3:4",
    note: "适合即梦、可灵、通义万相、豆包、Nano Banana、GPT Image 等自然语言工具",
  },
  {
    id: "natural-en",
    label: "Natural language (English)",
    dialect: "natural",
    language: "en",
    capabilities: {
      negative: false,
      referenceImages: 0,
      seed: true,
      aspectRatio: true,
      textRendering: true,
      edit: true,
    },
    defaultAspect: "3:4",
    note: "适合 GPT Image、Gemini/Nano Banana、Flux 等英文自然语言工具",
  },
  {
    id: "sd-tags",
    label: "SD / Danbooru 标签",
    dialect: "tags",
    language: "en",
    capabilities: {
      negative: true,
      referenceImages: 2,
      seed: true,
      aspectRatio: true,
      textRendering: false,
      edit: false,
    },
    defaultAspect: "3:4",
    note: "适合 SD1.5/SDXL/Illustrious/NoobAI、NovelAI、LiblibAI/吐司等标签型工具",
  },
  {
    id: "midjourney",
    label: "Midjourney",
    dialect: "midjourney",
    language: "en",
    capabilities: {
      negative: true,
      referenceImages: 3,
      seed: true,
      aspectRatio: true,
      textRendering: false,
      edit: true,
    },
    defaultAspect: "3:4",
    note: "自然语言 + --ar/--no/--seed；参考图与参数以当前版本为准",
  },
  {
    id: "comfyui",
    label: "ComfyUI 工作流",
    dialect: "comfyui",
    language: "en",
    capabilities: {
      negative: true,
      referenceImages: 4,
      seed: true,
      aspectRatio: true,
      textRendering: false,
      edit: true,
    },
    defaultAspect: "3:4",
    note: "输出 positive/negative/宽高/seed 绑定；0.1 只给 JSON 草稿，不直连",
  },
  {
    id: "generic",
    label: "通用手工包",
    dialect: "generic",
    language: "zh",
    capabilities: {
      negative: true,
      referenceImages: 0,
      seed: true,
      aspectRatio: true,
      textRendering: true,
      edit: false,
    },
    defaultAspect: "3:4",
    note: "不确定用什么工具时，给一份分段说明 + 粘贴块",
  },
]);

/** @param {string} id */
export function getProfile(id) {
  return BUILTIN_PROFILES.find((profile) => profile.id === id) ?? null;
}

export function listProfiles() {
  return BUILTIN_PROFILES.map((profile) => ({ ...profile, capabilities: { ...profile.capabilities } }));
}
