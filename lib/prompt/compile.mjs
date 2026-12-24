import { newId } from "../core/ids.mjs";
import { fail } from "../core/errors.mjs";
import { cleanSceneText } from "../canon/extract.mjs";
import { visualCheck } from "../canon/continuity.mjs";
import { anchorLabel, canonForChapter } from "../canon/store.mjs";
import { getPlatform, PLATFORM_PRESETS } from "./platforms.mjs";
import { getProfile } from "./profiles.mjs";
import { referencePlan as buildReferencePlan } from "../assets/store.mjs";

const TASKS = {
  cover: "封面",
  portrait: "角色立绘",
  scene: "关键章插图",
  sheet: "角色设定图",
};

const TAG_LEXICON = new Map(
  Object.entries({
    乌黑: "black hair",
    墨黑: "ink-black hair",
    银白: "silver-white hair",
    雪白: "snow-white hair",
    长发: "long hair",
    短发: "short hair",
    马尾: "ponytail",
    发髻: "hair bun",
    刘海: "bangs",
    鬓角: "sideburns",
    白发: "white hair",
    青丝: "black hair",
    琥珀色: "amber eyes",
    金色: "golden eyes",
    银色: "silver eyes",
    碧色: "emerald eyes",
    蓝色: "blue eyes",
    灰色: "grey eyes",
    黑色: "black eyes",
    红色: "red eyes",
    异色: "heterochromia",
    狭长: "narrow eyes",
    桃花眼: "peach-blossom eyes",
    丹凤眼: "phoenix eyes",
    疤: "scar",
    伤疤: "scar",
    疤痕: "scar",
    痣: "mole",
    胎记: "birthmark",
    纹身: "tattoo",
    刺青: "tattoo",
    断指: "missing finger",
    义肢: "prosthetic limb",
    耳钉: "ear stud",
    耳坠: "earring",
    面具: "mask",
    衣: "clothing",
    袍: "robe",
    衫: "shirt",
    裙: "skirt",
    甲: "armor",
    靴: "boots",
    披风: "cape",
    氅: "cloak",
    斗篷: "cloak",
    长衫: "long robe",
    劲装: "martial outfit",
    剑: "sword",
    刀: "blade",
    伞: "umbrella",
    笛: "flute",
    簪: "hairpin",
    铃: "bell",
    玉佩: "jade pendant",
    扇: "fan",
    鞭: "whip",
    弓: "bow",
    枪: "spear",
    冷白皮: "pale skin",
    小麦色: "tan skin",
    苍白: "pale skin",
    瘦高: "tall and slim",
    肩宽: "broad shoulders",
    指节分明: "defined knuckles",
    雨: "rain",
    雪: "snow",
    夜: "night",
    山: "mountain",
    寺: "temple",
    城: "city",
    灯: "lantern",
    火: "fire",
    血: "blood",
    青灰: "grey-green",
    冷蓝: "cold blue",
    低饱和: "low saturation",
    侧逆光: "side backlight",
    自然光: "natural light",
  }),
);

/** @param {string} value */
function translateTerm(value) {
  const direct = TAG_LEXICON.get(value);
  if (direct) return direct;
  const hits = [];
  for (const [zh, en] of TAG_LEXICON) {
    if (value.includes(zh) && !hits.includes(en)) hits.push(en);
  }
  return hits.length ? hits.join(", ") : value;
}

/** @param {string} ratio */
function aspectSize(ratio, task) {
  const sizes = {
    "3:4": [768, 1024],
    "5:7": [720, 1008],
    "1:1": [1024, 1024],
    "4:3": [1024, 768],
    "16:9": [1024, 576],
    "1:1.6": [1600, 2560],
    "2:3": [1024, 1536],
  };
  const [width, height] = sizes[ratio] ?? (task === "scene" ? sizes["16:9"] : sizes["3:4"]);
  return { width, height };
}

/** @param {any} character @param {number} chapterIndex @param {boolean} includeDraft */
function anchorsFor(character, chapterIndex, includeDraft = false) {
  const list = [];
  for (const anchor of character.anchors ?? []) {
    if (anchor.status === "rejected") continue;
    if (anchor.fromChapter && chapterIndex < anchor.fromChapter) continue;
    if (anchor.toChapter && chapterIndex > anchor.toChapter) continue;
    if (anchor.status === "locked" || anchor.status === "confirmed") list.push(anchor);
    else if (includeDraft && anchor.status === "draft") list.push(anchor);
  }
  return list;
}

/** @param {any} canon @param {string[]} characterIds @param {number} chapterIndex @param {boolean} includeDraft */
function selectCharacters(canon, characterIds, chapterIndex, includeDraft) {
  const ids = new Set((characterIds ?? []).filter(Boolean));
  const characters = (canon.characters ?? []).filter((character) => ids.size === 0 || ids.has(character.characterId) || ids.has(character.name));
  if (ids.size) {
    const order = c => characterIds.indexOf(ids.has(c.characterId) ? c.characterId : c.name);
    characters.sort((a, b) => order(a) - order(b));
  }
  return characters.map((character) => ({
    ...character,
    anchors: anchorsFor(character, chapterIndex, includeDraft),
  }));
}

/** @param {{ characters: any[]; canon: any; task: string; chapterIndex: number; sceneId?: string }} input */
function buildBrief(input) {
  const { characters, canon, task, chapterIndex } = input;
  const scene =
    (input.sceneId ? canon.scenes.find((item) => item.sceneId === input.sceneId) : null) ??
    canon.scenes.find((item) => item.chapterIndex === chapterIndex) ??
    canon.scenes[0] ??
    null;
  const style = canon.style ?? {};
  const subjectLines = characters.map((character) => {
    const values = character.anchors.map((anchor) => `${anchorLabel(anchor)}：${anchor.value}`);
    return `${character.name}${values.length ? `（${values.join("；")}）` : ""}`;
  });
  const composition =
    task === "cover"
      ? "单人主视觉优先；主体在下三分之二，上方留标题安全区；大色块、单一焦点、缩略图可读"
      : task === "sheet"
        ? "角色设定图：同一角色的正面/侧面/背面三视图 + 2–3 个表情小图；同一套服装与配色；纯色/浅纹理背景；不要文字与边框"
        : task === "portrait"
          ? "半身/全身立绘，微侧，主体完整，背景简洁"
          : "电影感宽画幅，人物与场景关系清楚，动作有张力";
  return {
    style: `${style.medium ?? "写实插画"}，${style.genre ?? "通用"}${style.palette ? `，${style.palette}` : ""}`,
    subjects: subjectLines.length ? subjectLines.join("；") : "（未选角色）",
    setting: scene?.location || (scene?.summary ? scene.summary.slice(0, 80) : canon.cover?.hook?.slice(0, 80) || "与正文一致的场景"),
    action: scene?.summary ? "从这一幕提炼一个具体的动作瞬间，不要平均用力" : "按正文当前阶段安排动作",
    composition,
    lighting: style.lighting ?? "自然光，侧逆光",
    mood: scene?.mood || "克制、有故事感",
    text: task === "cover" ? [canon.cover?.title, canon.cover?.author].filter(Boolean).join(" / ") : "",
    scene,
  };
}

/** @param {any} brief @param {string} language */
function naturalText(brief, language) {
  if (language === "en") {
    return [
      `Style: ${brief.style}`,
      `Subject: ${brief.subjects}`,
      `Setting: ${brief.setting}`,
      `Action: ${brief.action}`,
      `Composition: ${brief.composition}`,
      `Lighting: ${brief.lighting}`,
      `Mood: ${brief.mood}`,
      brief.text ? `Text: "${brief.text}"` : "",
    ].filter(Boolean).join("\n");
  }
  return [
    `风格：${brief.style}`,
    `主体：${brief.subjects}`,
    `场景：${brief.setting}`,
    `动作：${brief.action}`,
    `构图：${brief.composition}`,
    `光影：${brief.lighting}`,
    `情绪：${brief.mood}`,
    brief.text ? `画面文字：「${brief.text}」（也可留空，后期叠字）` : "",
  ].filter(Boolean).join("\n");
}

/** @param {any} brief @param {string[]} negativeMotifs */
function tagText(brief, negativeMotifs) {
  const values = [brief.style, brief.subjects, brief.setting, brief.action, brief.composition, brief.lighting, brief.mood]
    .join("，")
    .split(/[，,；;]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map(translateTerm);
  const tags = ["masterpiece", "best quality", "illustration", ...values];
  const negative = ["lowres", "bad anatomy", "text", "watermark", "logo", "extra fingers", "plastic skin", ...negativeMotifs.map(translateTerm)];
  return {
    positive: [...new Set(tags)].join(", "),
    negative: [...new Set(negative)].join(", "),
  };
}

/** @param {any} brief @param {string} negative @param {any} params */
function midjourneyText(brief, negative, params) {
  const base = naturalText(brief, "en");
  const args = [`--ar ${params.aspectRatio}`, "--style raw"];
  if (negative) args.push(`--no ${negative}`);
  if (Number.isInteger(params.seed)) args.push(`--seed ${params.seed}`);
  return `${base} ${args.join(" ")}`;
}

/** @param {any} packInput */
function defaultNegative(profile, canon) {
  const base = ["文字", "水印", "logo", "多余手指", "塑料皮肤", "过度锐化", "无意义炫光"];
  const motifs = canon.style?.negativeMotifs ?? [];
  return [...new Set([...base, ...motifs])].join("，");
}

/**
 * Compile one PromptPack. Pure function: no network, no LLM, no file I/O.
 * @param {{ canon: any; task: string; profileId: string; characterIds?: string[]; chapterIndex?: number; platformId?: string; includeDraft?: boolean }} input
 */
export function compilePack(input) {
  const profile = getProfile(input.profileId);
  if (!profile) fail("profile-not-found", `工具 profile 不存在：${input.profileId}`);
  if (!TASKS[input.task]) fail("bad-task", `任务不合法：${input.task}`);
  const chapterIndex = Number(input.chapterIndex ?? input.canon.maxChapterIndex);
  const canon = canonForChapter(input.canon, chapterIndex);
  if (input.sceneId) {
    const selected = (input.canon.illustrations ?? canon.scenes).find(s => s.sceneId === input.sceneId);
    if (!selected || input.task !== "scene" || selected.chapterIndex !== chapterIndex) {
      fail("scene-unavailable", "所选场景已变化或不在目标章，请重新选择");
    }
    canon.scenes = [selected];
    canon.cover.hook = selected.summary;
  }
  // A verbatim scene summary can otherwise reintroduce a rejected attribute.
  const rejected = input.canon.characters.flatMap(c => c.anchors.filter(a => a.status === "rejected").map(a => a.value));
  if (rejected.length) {
    canon.scenes = canon.scenes.filter(scene => !rejected.some(value =>
      [scene.summary, scene.quote, scene.location, scene.mood].some(text => text?.includes(value))));
    canon.cover.hook = canon.scenes[0]?.summary ?? "";
  }
  if (input.sceneId && !canon.scenes.length) fail("scene-rejected", "该场景含已否决的设定，请更换场景或核对设定");
  canon.scenes = canon.scenes.map(s => ({ ...s, quote: cleanSceneText(s.quote, canon.characters),
    summary: cleanSceneText(s.summary, canon.characters), location: cleanSceneText(s.location, canon.characters) }));
  canon.cover.hook = canon.scenes[0]?.summary ?? "";
  const platform = input.platformId ? getPlatform(input.platformId) : null;
  const aspectRatio = platform?.aspect ?? profile.defaultAspect ?? (input.task === "scene" ? "16:9" : "3:4");
  const characters = input.sceneCast && input.characterIds?.length === 0 ? [] : selectCharacters(canon, input.characterIds ?? [], chapterIndex, input.includeDraft === true);
  // A single-character design should not bring the rest of the cast back
  // through a verbatim scene excerpt or the fallback cover hook.
  if (characters.length === 1 && (input.task === "portrait" || input.task === "sheet")) {
    const excluded = canon.characters.filter(c => c.characterId !== characters[0].characterId)
      .flatMap(c => [c.name, ...(c.aliases ?? [])]).filter(Boolean);
    canon.scenes = canon.scenes.filter(scene => !excluded.some(name =>
      scene.characters?.includes(name) || [scene.summary, scene.location, scene.mood].some(text => text?.includes(name))));
    canon.cover.hook = canon.scenes[0]?.summary ?? "";
  }
  if (input.strictCast && input.characterIds?.some(id => !characters.some(c => c.characterId === id))) {
    fail("cast-unavailable", "所选角色在这一章还没有可用设定，请调整角色或章节");
  }
  const assets = input.referenceAssets ?? [];
  const reference = buildReferencePlan(characters.length ? assets : assets.filter(asset => !asset.characterId),
    characters.map(character => character.characterId), profile.capabilities.referenceImages);
  const brief = buildBrief({ canon, characters, task: input.task, chapterIndex, sceneId: input.sceneId });
  const shot = String(input.shot || "auto");
  const shots = { auto: "", wide: "远景，交代环境与人物距离", medium: "中景，突出人物关系与动作", close: "特写，聚焦表情与关键道具", pov: "第一人称视角，呈现眼前所见" };
  if (!Object.hasOwn(shots, shot)) fail("bad-shot", "未知镜头");
  if (input.task === "scene") {
    if (shots[shot]) brief.composition = shots[shot] + "，" + brief.composition;
    if (brief.scene) {
      brief.setting = brief.scene.summary || brief.scene.quote || "以当前章环境为背景";
      const others = canon.characters.filter(c => !characters.some(x => x.characterId === c.characterId));
      if (others.some(c => [c.name, ...(c.aliases ?? [])].some(name => brief.setting.includes(name)))) {
        brief.setting = characters.length ? "保留该章场景氛围，仅绘制指定角色" : "只绘制环境，无人物";
        brief.scene = { ...brief.scene, characters: characters.map(c => c.name), quote: "", summary: brief.setting };
      }
    }
    if (characters.length > 1) {
      brief.composition += "，从左到右依次为" + characters.map(c => c.name).join("、") + "，保持各自的服饰和道具";
    }
  }
  if (input.styleProfile) {
    const learned = input.styleProfile;
    if (learned.medium) brief.style = `${learned.medium}${learned.genreCues?.length ? `，${learned.genreCues.join("/")}` : ""}`;
    if (learned.lighting) brief.lighting = learned.lighting;
    if (learned.composition) brief.composition = `${brief.composition}；参考风格：${learned.composition}`;
    if (learned.layoutNotes) brief.composition = `${brief.composition}；${learned.layoutNotes}`;
  }
  const continuity = visualCheck({ ...input.canon, maxChapterIndex: chapterIndex },
    characters.map(c => c.characterId), input.includeDraft === true);
  const warnings = continuity.flatMap(c => c.warnings.map(w => c.name + " · " + w));
  if (characters.length === 0) warnings.push("没有选中角色：当前包只含场景/风格");
  for (const character of characters) {
    if (character.anchors.length === 0) warnings.push(`${character.name} 没有已确认/锁定的视觉锚点，先补充或确认`);
  }
  if (reference.dropped > 0) warnings.push(`参考图超过 ${profile.label} 上限，已丢弃 ${reference.dropped} 张；请换工具或减少参考图`);
  const negative = defaultNegative(profile, canon);
  const { width, height } = aspectSize(aspectRatio, input.task);
  const params = { aspectRatio, width, height };
  if (profile.dialect === "tags") {
    params.steps = 28;
    params.cfg = 6;
  }
  if (profile.dialect === "midjourney") params.styleStrength = "raw";

  let positive;
  let negativeOut = profile.capabilities.negative ? negative : "";
  if (profile.dialect === "natural") positive = naturalText(brief, profile.language);
  else if (profile.dialect === "tags") {
    const tags = tagText(brief, canon.style?.negativeMotifs ?? []);
    positive = tags.positive;
    negativeOut = tags.negative;
  } else if (profile.dialect === "midjourney") {
    positive = midjourneyText(brief, negative, params);
    negativeOut = "";
  } else if (profile.dialect === "comfyui") {
    const tags = tagText(brief, canon.style?.negativeMotifs ?? []);
    positive = tags.positive;
    negativeOut = tags.negative;
  } else {
    positive = naturalText(brief, profile.language);
  }

  if (input.styleProfile?.promptPrefix) {
    positive = `${input.styleProfile.promptPrefix}\n${positive}`;
  }
  if (input.styleProfile?.promptNegative) {
    negativeOut = [negativeOut, input.styleProfile.promptNegative].filter(Boolean).join("，");
  }

  const anchorIds = [...new Set(characters.flatMap((character) => character.anchors.map((anchor) => anchor.anchorId)))];
  const evidenceIds = [
    ...new Set(
      characters.flatMap((character) =>
        character.anchors.flatMap((anchor) => (anchor.evidence ?? []).map((item) => `${item.chapterId}:${item.quote.slice(0, 24)}`)),
      ),
    ),
  ];
  const pack = {
    schemaVersion: 1,
    packId: newId("pack"),
    workId: canon.workId,
    task: input.task,
    target: { profileId: profile.id, dialect: profile.dialect, language: profile.language },
    input: {
      boundaryVersion: 2,
      canonRevision: canon.revision,
      contentHash: canon.source?.contentHash ?? "",
      maxChapterIndex: chapterIndex,
      characterIds: characters.map((character) => character.characterId),
      chapterId: brief.scene?.chapterId ?? "",
      sceneId: input.sceneId || "", shot, includeDraft: input.includeDraft === true,
      platformId: platform?.id ?? "",
    },
    brief,
    continuity: continuity.map(({ timeline, ...entry }) => entry),
    output: {
      positive,
      negative: negativeOut,
      parameters: params,
      referencePlan: reference,
      workflowBindings:
        profile.dialect === "comfyui"
          ? { positive: "{{positive}}", negative: "{{negative}}", width: "{{width}}", height: "{{height}}", seed: "{{seed}}" }
          : null,
      manual: { copyHint: "粘贴到外部生图工具后，把结果导回「回改」页继续对照" },
    },
    provenance: { anchorIds, evidenceIds, styleProfileId: input.styleProfile?.styleId ?? "" },
    warnings,
    createdAt: new Date().toISOString(),
  };
  return pack;
}

/** @param {any} pack */
export function pasteBlock(pack) {
  const profile = getProfile(pack.target?.profileId);
  const label = `${TASKS[pack.task] ?? pack.task} · ${profile?.label ?? pack.target?.profileId}`;
  const refs = pack.output.referencePlan?.slots ?? [];
  return [
    `【${label}】`,
    `比例：${pack.output.parameters.aspectRatio}（${pack.output.parameters.width}×${pack.output.parameters.height}）`,
    "提示词：",
    pack.output.positive,
    pack.output.negative ? `避免：${pack.output.negative}` : "",
    refs.length
      ? `参考图：${refs.length} 张（${refs.map((slot) => `${slot.role}${slot.note ? `/${slot.note}` : ""}·权重${slot.weight}`).join("；")}）；按工具槽位挂载`
      : "参考图：无（可在「资产」里设为角色参考图后重新编译）",
    pack.warnings?.length ? `注意：${pack.warnings.join("；")}` : "",
    "复制后：粘贴到外部生图工具生成，再把首稿导回「回改」页。",
  ].filter(Boolean).join("\n");
}

/** @param {any} pack */
export function packMarkdown(pack) {
  const profile = getProfile(pack.target?.profileId);
  return [
    `# ${TASKS[pack.task] ?? pack.task}提示词包`,
    "",
    `- 工具：${profile?.label ?? pack.target?.profileId}`,
    `- 比例：${pack.output.parameters.aspectRatio}（${pack.output.parameters.width}×${pack.output.parameters.height}）`,
    `- 剧透边界：第 ${pack.input.maxChapterIndex} 章`,
    `- 视觉设定 revision：${pack.input.canonRevision}`,
    "",
    "## 提示词",
    "",
    "```text",
    pack.output.positive,
    "```",
    "",
    pack.output.negative ? "## 负面/避免\n\n```text\n" + pack.output.negative + "\n```\n" : "",
    pack.output.referencePlan?.slots?.length
      ? "## 参考图\n\n" + pack.output.referencePlan.slots.map((slot) => `- ${slot.role}：${slot.assetId}（权重 ${slot.weight}）${slot.note ? `；${slot.note}` : ""}`).join("\n") + "\n"
      : "",
    "## 结构化 brief",
    "",
    ...Object.entries(pack.brief).filter(([, value]) => typeof value === "string" && value).map(([key, value]) => `- **${key}**：${value}`),
    "",
    pack.warnings?.length ? "## 注意\n\n" + pack.warnings.map((item) => `- ${item}`).join("\n") : "",
  ].filter(Boolean).join("\n");
}

export { TASKS, PLATFORM_PRESETS };
