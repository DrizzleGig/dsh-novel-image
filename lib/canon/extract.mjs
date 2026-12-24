import { sha256 } from "../core/storage.mjs";
import { newId } from "../core/ids.mjs";
import { emptyCanon, normalizeEvidence } from "../schema.mjs";

const RULES = [
  {
    kind: "hair",
    label: "发型/发色",
    pattern: /(?:一头|满头|半束|散着)?[^，。；！？\n]{0,10}(?:乌黑|墨黑|银白|雪白|亚麻|栗色|酒红|金色|青色|白色|黑色)?[^，。；！？\n]{0,10}(?:长发|短发|马尾|发髻|辫子|刘海|鬓角|白发|青丝|卷发|直发)/,
  },
  {
    kind: "eyes",
    label: "眼睛",
    pattern: /[^，。；！？\n]{0,10}(?:琥珀色|金色|银色|碧色|蓝色|灰色|黑色|红色|异色|狭长|桃花眼|丹凤眼|上挑|下垂)[^，。；！？\n]{0,8}(?:眼睛|眼|瞳|眸)/,
  },
  {
    kind: "eyes",
    label: "眼睛",
    pattern: /[^，。；！？\n]{0,8}(?:眼睛|眼|瞳|眸)[^，。；！？\n]{0,12}(?:琥珀色|金色|银色|碧色|蓝色|灰色|黑色|红色|异色|狭长|桃花眼|丹凤眼|上挑|下垂)/,
  },
  {
    kind: "mark",
    label: "标志",
    pattern: /[^，。；！？\n]{0,12}(?:疤|伤疤|疤痕|痣|胎记|纹身|刺青|断指|义肢|耳钉|耳坠|面具)[^，。；！？\n]{0,12}/,
  },
  {
    kind: "clothing",
    label: "服装",
    pattern: /[^，。；！？\n]{0,12}(?:衣|袍|衫|裙|甲|靴|披风|氅|斗篷|长衫|劲装|礼服)[^，。；！？\n]{0,12}/,
  },
  {
    kind: "prop",
    label: "道具",
    pattern: /[^，。；！？\n]{0,8}(?:剑|刀|伞|笛|簪|铃|玉佩|面具|扇|鞭|弓|枪)[^，。；！？\n]{0,12}/,
  },
  {
    kind: "body",
    label: "体型",
    pattern: /[^，。；！？\n]{0,10}(?:身(?!披|穿|着|裹|上|下|边|后|前|旁)|个头|肩|腰|腿|手指|指节)[^，。；！？\n]{0,12}(?:高|瘦|宽|窄|长|短|分明|修长|结实|单薄)/,
  },
  {
    kind: "skin",
    label: "肤色",
    pattern: /[^，。；！？\n]{0,8}(?:肤|皮肤|肤色)[^，。；！？\n]{0,12}/,
  },
  {
    kind: "face",
    label: "脸型/骨相",
    pattern: /[^，。；！？\n]{0,8}(?:脸|面|轮廓|眉骨|下颌)[^，。；！？\n]{0,12}/,
  },
  {
    kind: "action",
    label: "动作习惯",
    pattern: /[^，。；！？\n]{0,10}(?:惯用|总是|每次|从不)[^，。；！？\n]{0,24}/,
  },
];

const SCENE_WORDS = ["雨", "雪", "风", "夜", "血", "灯", "火", "门", "窗", "街", "山", "寺", "城", "剑", "刀", "喊", "哭", "笑", "冲", "退", "跪", "抱", "吻", "追", "杀"];
const STOP_NAMES = new Set(["他们", "她们", "我们", "你们", "自己", "什么", "怎么", "这个", "那个", "一个", "没有", "已经", "如果", "但是", "因为", "所以", "只是", "起来", "出来", "时候"]);
const KIND_PRIORITY = { mark: 0, eyes: 1, hair: 2, clothing: 3, prop: 4, body: 5, skin: 6, face: 7, action: 8, color: 9, other: 10 };

/** @param {string} name */
function escapeRegExp(name) {
  return name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Remove the character name and leading verbs so "沈砚披着半旧的青灰鹤氅"
 * becomes "半旧的青灰鹤氅".
 * @param {string} value
 * @param {string} name
 */
function cleanAnchorValue(value, name) {
  let text = String(value ?? "").trim();
  if (name) text = text.replace(new RegExp(`^${escapeRegExp(name)}`), "").trim();
  text = text
    .replace(/^(换了一身|换上了|换上|换了|披着|穿着|戴着|裹着|套着|一身|一件|一条|那件|这件|那身)/, "")
    .replace(/^[，。；：、\s]+|[，。；：、\s]+$/g, "");
  return text.slice(0, 80);
}

const KIND_LABEL = {
  face: "脸型/骨相",
  hair: "发型/发色",
  eyes: "眼睛",
  body: "体型",
  skin: "肤色",
  clothing: "服装",
  prop: "道具",
  mark: "标志",
  action: "动作习惯",
  color: "颜色",
  other: "其他",
};

/**
 * Keep one anchor per distinct value; the most specific kind wins.
 * @param {any[]} anchors
 */
function dedupeAnchors(anchors) {
  const byValue = new Map();
  for (const anchor of anchors) {
    const key = anchor.value.replace(/\s+/g, "");
    const current = byValue.get(key);
    if (!current) {
      byValue.set(key, anchor);
      continue;
    }
    current.evidence.push(...anchor.evidence);
    const unique = new Map(current.evidence.map((item) => [`${item.chapterIndex}:${item.quote}`, item]));
    current.evidence = [...unique.values()].slice(0, 12);
    if ((KIND_PRIORITY[anchor.kind] ?? 99) < (KIND_PRIORITY[current.kind] ?? 99)) {
      current.kind = anchor.kind;
      current.note = anchor.note;
    }
    current.note = KIND_LABEL[current.kind] ?? current.note;
    current.evidence = current.evidence.map((item) => ({ ...item, note: current.note }));
  }
  return [...byValue.values()].sort((a, b) => {
    const kind = (KIND_PRIORITY[a.kind] ?? 99) - (KIND_PRIORITY[b.kind] ?? 99);
    if (kind !== 0) return kind;
    return (a.evidence?.[0]?.chapterIndex ?? 1) - (b.evidence?.[0]?.chapterIndex ?? 1);
  });
}

/** @param {string} text */
function sentences(text) {
  return String(text ?? "")
    .split(/(?<=[。！？!?；;\n])/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 4 && item.length <= 500);
}

/** @param {string} text */
function paragraphs(text) {
  return String(text ?? "")
    .split(/\n+/)
    .flatMap(line => line.length <= 1200 ? [line] : line.match(/[\s\S]{1,500}/g) ?? [])
    .map((item) => item.trim())
    .filter((item) => item.length >= 20 && item.length <= 1200);
}

// With multiple named characters, a sentence is not a reliable unit of
// ownership. Use only unambiguous, verbatim clauses in that case.
function attributedText(sentence, name, names) {
  if (!sentence.includes(name)) return [];
  const others = names.filter(other => other !== name && sentence.includes(other));
  if (!others.length) return [sentence];
  return sentence.split(/[，,]/).filter(clause =>
    clause.includes(name) && !others.some(other => clause.includes(other)));
}

/**
 * Extract explicit appearance anchors for one character name.
 * Conservative: only sentences containing the name (not pronouns).
 * @param {{ chapterId: string; index: number; text: string }[]} chapters
 * @param {string} name
 * @param {string[]} [names] Other named characters in the same book.
 */
export function extractCharacterAnchors(chapters, name, names = [name]) {
  const byKey = new Map();
  for (const chapter of chapters) {
    for (const sentence of sentences(chapter.text).flatMap(s => attributedText(s, name, names))) {
      for (const rule of RULES) {
        const match = sentence.match(rule.pattern);
        if (!match) continue;
        const value = cleanAnchorValue(
          match[0].replace(/^[，。；：、\s]+|[，。；：、\s]+$/g, ""),
          name,
        );
        if (!value || value === name) continue;
        const key = `${rule.kind}:${value}`;
        const evidence = normalizeEvidence({
          chapterId: chapter.chapterId,
          chapterIndex: chapter.index,
          quote: sentence.slice(0, 300),
          note: rule.label,
        });
        if (!evidence) continue;
        if (!byKey.has(key)) {
          byKey.set(key, {
            anchorId: newId("anc"),
            kind: rule.kind,
            value,
            evidence: [evidence],
            confidence: 0.55,
            status: "draft",
            source: "text",
            note: rule.label,
          });
        } else {
          byKey.get(key).evidence.push(evidence);
        }
      }
    }
  }
  return dedupeAnchors([...byKey.values()]);
}

// Resolve only against names visible at this boundary. Keep the original
// wording alongside a stable decision key so a re-extraction cannot guess again.
export function cleanSceneText(text, characters) {
  // Keep original evidence for review only. A resolved clause is expressed
  // through its owner's anchor. Unassigned/ignored clauses must not leak back.
  return String(text ?? "").split(/(?<=[，,。！？!?；;\n])/).filter(clause => {
    if (!RULES.some(r => r.pattern.test(clause))) return true;
    return characters.filter(c => [c.name, ...(c.aliases ?? [])].some(n => n && clause.includes(n))).length < 2;
  }).join("").trim();
}

export function pendingOwnership(chapters, characters, decisions = []) {
  const handled = new Set(decisions.map(d => d.key));
  const found = new Map();
  for (const chapter of chapters) {
    for (const sentence of sentences(chapter.text)) {
      for (const raw of sentence.split(/[，,]/)) {
        const quote = raw.trim();
        const candidates = characters.filter(c => [c.name, ...c.aliases].some(n => n && quote.includes(n)));
        if (candidates.length < 2) continue;
        const rule = RULES.find(r => r.pattern.test(quote));
        if (!rule) continue;
        const key = sha256(JSON.stringify([chapter.hash, quote, rule.kind, candidates.map(c => c.characterId).sort()]));
        if (handled.has(key)) continue;
        found.set(key, { key, kind: rule.kind, quote, chapterId: chapter.chapterId, chapterIndex: chapter.index,
          candidates: candidates.map(c => c.characterId) });
      }
    }
  }
  return [...found.values()];
}

/**
 * Build a conservative canon draft from text. No LLM, every anchor has a quote.
 * @param {{ work: any; chapters: any[]; characterNames?: string[]; maxChapterIndex?: number }} input
 */
export function buildCanonDraft(input) {
  const chapters = input.chapters;
  const names = [...new Set((input.characterNames ?? []).map(name => String(name).trim()).filter(Boolean))];
  const aliases = name => input.aliases?.get(name) ?? [];
  const allNames = names.flatMap(name => [name, ...aliases(name)]);
  const scenes = extractScenes(chapters, allNames);
  const canon = emptyCanon(
    {
      workId: input.work.workId,
      title: input.work.title,
      maxChapterIndex: input.maxChapterIndex ?? input.work.source?.maxChapterIndex ?? chapters.length,
      source: {
        kind: "text",
        contentHash: input.work.source?.contentHash ?? "",
        importedAt: input.work.source?.importedAt,
      },
      style: inferStyle(chapters),
      characters: names.map((name) => ({
        characterId: newId("char"),
        name,
        aliases: aliases(name),
        role: "supporting",
        anchors: dedupeAnchors([name, ...aliases(name)].flatMap(n => extractCharacterAnchors(chapters, n, allNames))),
        confidence: 0.45,
        locked: false,
      })),
      scenes,
      cover: {
        title: input.work.title,
        hook: scenes[0]?.summary ?? "",
      },
    },
    { workId: input.work.workId },
  );
  return canon;
}

/**
 * Score visual paragraphs and keep a bounded list.
 * @param {any[]} chapters
 * @param {string[]} names
 * @param {number} limit
 */
export function extractScenes(chapters, names, limit = 24) {
  const candidates = [];
  for (const chapter of chapters) {
    for (const paragraph of paragraphs(chapter.text)) {
      let score = 0;
      if (names.some((name) => name && paragraph.includes(name))) score += 3;
      for (const word of SCENE_WORDS) if (paragraph.includes(word)) score += 1;
      if (/[“”「」"']/.test(paragraph)) score += 1;
      if (paragraph.length >= 40) score += 1;
      if (score >= 5) {
        candidates.push({
          score,
          scene: {
            sceneId: newId("scene"),
            chapterId: chapter.chapterId,
            chapterIndex: chapter.index,
            quote: paragraph.slice(0, 500),
            summary: paragraph.slice(0, 120),
            characters: names.filter((name) => name && paragraph.includes(name)),
            location: "",
            mood: "",
            composition: "",
            spoilerLevel: 0,
          },
        });
      }
    }
  }
  return candidates
    .sort((a, b) => b.score - a.score || a.scene.chapterIndex - b.scene.chapterIndex)
    .slice(0, limit)
    .map((item) => item.scene);
}

/** @param {any[]} chapters */
export function inferStyle(chapters) {
  let sample = "";
  for (const chapter of chapters) {
    sample += (sample ? "\n" : "") + chapter.text.slice(0, 30000);
    if (sample.length >= 30000) { sample = sample.slice(0, 30000); break; }
  }
  const genres = [
    ["仙侠", ["修仙", "灵根", "宗门", "飞剑", "金丹", "元婴", "渡劫", "仙门"]],
    ["玄幻", ["斗气", "武魂", "异火", "神域", "大帝", "魔尊"]],
    ["悬疑", ["尸体", "凶手", "线索", "警局", "谋杀", "现场", "案件"]],
    ["科幻", ["飞船", "星舰", "机甲", "基因", "人工智能", "量子", "殖民地"]],
    ["历史", ["朝堂", "皇帝", "将军", "边关", "年号", "府衙"]],
    ["言情", ["心动", "喜欢", "告白", "拥抱", "婚礼", "恋爱"]],
    ["都市", ["公司", "地铁", "手机", "咖啡", "出租屋", "写字楼"]],
  ];
  const scored = genres
    .map(([genre, words]) => ({ genre, score: words.reduce((sum, word) => sum + (sample.includes(word) ? 1 : 0), 0) }))
    .sort((a, b) => b.score - a.score);
  const genre = scored[0]?.score > 0 ? scored[0].genre : "通用";
  const mediums = {
    仙侠: "国风厚涂，水墨与工笔结合",
    玄幻: "史诗奇幻厚涂",
    悬疑: "冷调写实插画，强明暗对比",
    科幻: "电影感科幻概念设计",
    历史: "古典写实油画质感",
    言情: "柔和写实/韩系厚涂",
    都市: "现代写实摄影感",
    通用: "写实插画",
  };
  return {
    genre,
    medium: mediums[genre] ?? mediums.通用,
    palette: genre === "悬疑" ? "冷灰、暗蓝、少量血红" : "低饱和主色 + 一个高光色",
    lighting: "自然光/侧逆光，避免塑料高光",
    negativeMotifs: ["塑料皮肤", "过度锐化", "无意义炫光", "文字水印", "多余手指"],
    note: "由题材关键词推导，作者可改",
  };
}

/**
 * Guess names for a first draft. Rough on purpose; authors can override.
 * @param {any[]} chapters
 * @param {number} limit
 */
export function guessCharacterNames(chapters, limit = 8) {
  const counts = new Map();
  const text = chapters.map((chapter) => chapter.text).join("\n");
  const pattern = /([\u4e00-\u9fa5]{2,4})(?=说|道|问|笑|叹|喊|答|看|走|站|坐|转身|抬头|低头)/g;
  for (const match of text.matchAll(pattern)) {
    const name = match[1];
    if (STOP_NAMES.has(name)) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name]) => name);
}

/**
 * Validate that a quote still exists in the chapter text (normalized whitespace).
 * @param {string} quote
 * @param {string} chapterText
 */
export function quoteExists(quote, chapterText) {
  const norm = (value) => String(value ?? "").replace(/\s+/g, "").replace(/[“”「」『』"']/g, "");
  const target = norm(quote);
  if (!target) return false;
  return norm(chapterText).includes(target);
}
