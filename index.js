/**
 * dsh-novel-image — Host half.
 *
 * Registers model-facing tools. All persistence lives under
 * `<workspace>/.dsh-novel-image/`; this plugin never writes another novel
 * plugin's directory. Generation requires an explicit job submission.
 */
import { ImageService } from "./lib/service.mjs";
import { listProfiles } from "./lib/prompt/profiles.mjs";
import { PLATFORM_PRESETS } from "./lib/prompt/platforms.mjs";

export const name = "novel-image";
export const inject = ["tools", "llm", "agentDefaultModel", "attachments", "web"];

const output = {
  schema: { type: "object", additionalProperties: true },
  render: (_args, value) => [
    { type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) },
  ],
};

const dirParam = {
  type: "string",
  description: "工作区根目录（绝对路径）。插件只在这个目录下的 .dsh-novel-image/ 读写。",
};

let hostCtx = null;

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

async function requireDir(args, exec) {
  const raw = args?.dir ?? exec?.cwd;
  if (typeof raw !== "string" || !raw.trim()) fail("bad-dir", "dir 不能为空（传工作区绝对路径）");
  return raw;
}

async function serviceFor(args, exec) {
  const dir = await requireDir(args, exec);
  const selection = args?.provider && args?.model ? { provider: String(args.provider), model: String(args.model) } : undefined;
  const service = new ImageService({ dir, ctx: hostCtx, selection });
  await service.init();
  return service;
}

function guarded(fn) {
  return async (args, deps, exec) => {
    try {
      return await fn(args ?? {}, exec);
    } catch (error) {
      return { error: error?.code ?? "image-failed", message: error instanceof Error ? error.message : String(error) };
    }
  };
}

const tools = [
  {
    name: "image_import_text",
    description:
      "导入一本小说正文到 dsh-novel-image：切章、记录 hash、按剧透边界建立初版视觉设定（确定性抽取，可选角色名）。只写 .dsh-novel-image/，不改正文。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        title: { type: "string", description: "作品名；缺省用“未命名作品”" },
        text: { type: "string", description: "小说正文（TXT/MD 文本）" },
        maxChapterIndex: { type: "number", description: "剧透边界：只处理到第 N 章；缺省为全部章节" },
        characterNames: {
          type: "array",
          items: { type: "string" },
          description: "要抽取视觉锚点的角色名；缺省自动猜（可能不准，建议显式给）",
        },
      },
      required: ["dir", "text"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 120000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.importText({
        title: args.title,
        text: args.text,
        maxChapterIndex: args.maxChapterIndex,
        characterNames: args.characterNames,
      });
    }),
  },
  {
    name: "image_list_works",
    description: "列出 .dsh-novel-image/ 里已导入的作品（workId、标题、章节数、剧透边界）。只读本包。",
    parameters: { type: "object", properties: { dir: dirParam }, required: ["dir"], additionalProperties: false },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return { works: await service.listWorks() };
    }),
  },
  {
    name: "image_get_work",
    description: "读取一本作品的章节清单与剧透边界；不返回全文。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" } },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.getWork(String(args.workId));
    }),
  },
  {
    name: "image_extract_canon",
    description:
      "从正文重新抽取视觉设定：每条锚点带章节+原文引文；可选 useLlm 做补充（引文仍会校验）。导入时已生成初版，重新抽取必须带当前 canon.revision 的 expectedRevision，避免静默覆盖作者锁定项。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        characterNames: { type: "array", items: { type: "string" } },
        useLlm: { type: "boolean", description: "是否用当前模型补充抽取；默认 false，只用确定性规则" },
        expectedRevision: { type: "number", description: "已有 canon 的当前 revision；首次抽取可省略" },
        maxChapterIndex: { type: "number" },
        provider: { type: "string" },
        model: { type: "string" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.extractCanon({
        workId: String(args.workId),
        characterNames: args.characterNames,
        useLlm: args.useLlm === true,
        expectedRevision: args.expectedRevision,
        maxChapterIndex: args.maxChapterIndex,
      });
    }),
  },
  {
    name: "image_get_canon",
    description: "读取视觉设定：角色、锚点（value/evidence/confidence/status）、场景、风格、封面 brief。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" } },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.getCanon(String(args.workId));
    }),
  },
  {
    name: "image_update_anchor",
    description:
      "作者对一条视觉锚点做决定：status=draft/confirmed/locked/rejected；value 改写；fromChapter/toChapter 章节备注。锁定锚点要解锁/改写必须显式 unlock/force。带 expectedRevision 防并发覆盖。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        anchorId: { type: "string" },
        expectedRevision: { type: "number" },
        patch: {
          type: "object",
          description: "可含 status/value/confidence/fromChapter/toChapter/note；解锁用 unlock:true，改写锁定值用 force:true",
          additionalProperties: true,
        },
      },
      required: ["dir", "workId", "anchorId", "patch"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.updateAnchor({
        workId: String(args.workId),
        anchorId: String(args.anchorId),
        patch: args.patch ?? {},
        expectedRevision: args.expectedRevision,
      });
    }),
  },
  {
    name: "image_compile_prompt",
    description:
      "把视觉设定编译成提示词包：task=cover/portrait/scene/sheet；profileId=natural-zh/natural-en/sd-tags/midjourney/comfyui/generic；可选 characterIds/chapterIndex/platformId/styleId。只编译，不出图。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        task: { type: "string", enum: ["cover", "portrait", "scene", "sheet"] },
        profileId: { type: "string", description: "工具 profile；见 image_list_profiles" },
        characterIds: { type: "array", items: { type: "string" }, description: "同框人物从左到右的角色 ID" },
        sceneId: { type: "string", description: "从当前设定 illustrations 中选择，须同时提供对应章号和 scene 任务" },
        shot: { type: "string", enum: ["auto", "wide", "medium", "close", "pov"] },
        chapterIndex: { type: "number", description: "目标章节；用于剧透边界与章节变体备注" },
        platformId: { type: "string", description: "封面平台预设；见 image_platform_presets" },
        includeDraft: { type: "boolean", description: "是否把 draft 锚点也编进去；默认 false" },
        styleId: { type: "string", description: "套用哪个已学习的风格档案；见 image_list_styles" },
      },
      required: ["dir", "workId", "task", "profileId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.compile({
        workId: String(args.workId),
        task: String(args.task),
        profileId: String(args.profileId),
        characterIds: args.characterIds,
        sceneId: args.sceneId, shot: args.shot, strictCast: Boolean(args.characterIds?.length),
        chapterIndex: args.chapterIndex,
        platformId: args.platformId,
        includeDraft: args.includeDraft === true,
        styleId: args.styleId,
      });
    }),
  },
  {
    name: "image_export_prompt",
    description: "导出提示词包：format=text（粘贴块）/markdown（人看）/json（存档）。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        packId: { type: "string" },
        format: { type: "string", enum: ["text", "markdown", "json"] },
      },
      required: ["dir", "workId", "packId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.exportPack({ workId: String(args.workId), packId: String(args.packId), format: args.format });
    }),
  },
  {
    name: "image_import_draft",
    description:
      "导入外部 AI 生成的首稿（path 或 dataBase64 + mime），存到本作品 drafts/。导入后可用 image_critique_draft 读图对照视觉设定。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        packId: { type: "string", description: "这张首稿对应的提示词包；可稍后补" },
        path: { type: "string", description: "本地图片路径（PNG/JPEG/WebP/GIF）" },
        dataBase64: { type: "string", description: "图片 base64（可带 data: 前缀）" },
        mime: { type: "string", description: "image/png 等；给 path 时可省略" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 60000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.importDraft({
        workId: String(args.workId),
        packId: args.packId ? String(args.packId) : "",
        path: args.path,
        dataBase64: args.dataBase64,
        mime: args.mime,
      });
    }),
  },
  {
    name: "image_critique_draft",
    description:
      "读一张首稿，对照视觉设定逐条检查锁定/确认锚点，输出 keep/fix/add 与构图/风格/封面检查。需要支持图片输入的模型；不支持会明确报错。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        draftId: { type: "string" },
        packId: { type: "string", description: "缺省用首稿导入时关联的 pack" },
        provider: { type: "string" },
        model: { type: "string" },
      },
      required: ["dir", "workId", "draftId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.critiqueDraft({
        workId: String(args.workId),
        draftId: String(args.draftId),
        packId: args.packId ? String(args.packId) : undefined,
        selection: args.provider && args.model ? { provider: String(args.provider), model: String(args.model) } : undefined,
      });
    }),
  },
  {
    name: "image_revise_draft",
    description:
      "把审稿报告变成两版修改提示词：edit（保留构图改局部）与 regenerate（改完整提示词重抽）。只生成文字，不调用生图。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        critiqueId: { type: "string" },
        packId: { type: "string" },
        mode: { type: "string", enum: ["edit", "regenerate"] },
      },
      required: ["dir", "workId", "critiqueId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.reviseDraft({
        workId: String(args.workId),
        critiqueId: String(args.critiqueId),
        packId: args.packId ? String(args.packId) : undefined,
        mode: args.mode,
      });
    }),
  },
  {
    name: "image_import_asset",
    description:
      "导入一张角色参考图/约稿图/风格图到资产库（path 或 dataBase64），可绑定角色与用途；绑定后编译提示词包会自动生成参考图槽位。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        path: { type: "string" },
        dataBase64: { type: "string" },
        mime: { type: "string" },
        characterId: { type: "string", description: "绑定到哪个角色；可空" },
        kind: { type: "string", enum: ["face", "full-body", "outfit", "style", "scene", "other"], description: "参考图用途；默认 other" },
        source: { type: "string", enum: ["user", "draft", "external"], description: "来源；默认 user" },
        license: { type: "string", description: "来源/许可说明（作者自填）" },
        note: { type: "string" },
        packId: { type: "string" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 60000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.importAsset({
        workId: String(args.workId),
        path: args.path,
        dataBase64: args.dataBase64,
        mime: args.mime,
        characterId: args.characterId,
        kind: args.kind,
        source: args.source,
        license: args.license,
        note: args.note,
        packId: args.packId,
      });
    }),
  },
  {
    name: "image_list_assets",
    description: "列出某作品的资产库（参考图/约稿图/风格图），含绑定角色、用途、是否已设为参考。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" } },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.listAssets(String(args.workId));
    }),
  },
  {
    name: "image_set_asset_reference",
    description: "把一张资产设为/取消角色参考图，可改绑定角色、用途与权重。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        assetId: { type: "string" },
        characterId: { type: "string" },
        kind: { type: "string", enum: ["face", "full-body", "outfit", "style", "scene", "other"] },
        reference: { type: "boolean" },
        weight: { type: "number", description: "0–1；默认 1" },
        license: { type: "string" },
        note: { type: "string" },
      },
      required: ["dir", "workId", "assetId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.setAssetReference({
        workId: String(args.workId),
        assetId: String(args.assetId),
        characterId: args.characterId,
        kind: args.kind,
        reference: args.reference,
        weight: args.weight,
        license: args.license,
        note: args.note,
      });
    }),
  },
  {
    name: "image_list_critiques",
    description: "列出某作品的首稿审稿历史（可按 packId/draftId 过滤），用于回改对比。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        packId: { type: "string" },
        draftId: { type: "string" },
        limit: { type: "number" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.listCritiques({
        workId: String(args.workId),
        packId: args.packId ? String(args.packId) : undefined,
        draftId: args.draftId ? String(args.draftId) : undefined,
        limit: args.limit,
      });
    }),
  },
  {
    name: "image_compare_critiques",
    description: "对比两次读图审稿：哪些问题已解决、哪些还在、哪些新引入。用于 v1→v2 回改验收。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        baseCritiqueId: { type: "string" },
        nextCritiqueId: { type: "string" },
      },
      required: ["dir", "workId", "baseCritiqueId", "nextCritiqueId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.compareCritiques({
        workId: String(args.workId),
        baseCritiqueId: String(args.baseCritiqueId),
        nextCritiqueId: String(args.nextCritiqueId),
      });
    }),
  },
  {
    name: "image_analyze_style",
    description:
      "让视觉模型分析一张参考图（封面/人物设计），提取可复用的风格与布局档案（媒介、配色、构图、标题区、排版、光影、正向/负向前缀）。这是推理时风格提取，不训练模型。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        assetId: { type: "string" },
        name: { type: "string", description: "风格档案名；可空" },
        kind: { type: "string", enum: ["cover", "character"], description: "参考图类型；默认 cover" },
      },
      required: ["dir", "workId", "assetId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.analyzeStyle({
        workId: String(args.workId),
        assetId: String(args.assetId),
        name: args.name,
        kind: args.kind,
      });
    }),
  },
  {
    name: "image_list_styles",
    description: "列出某作品已学习的风格档案（来源参考图、媒介、配色、构图、排版、正负向前缀）。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" } },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.listStyles(String(args.workId));
    }),
  },
  {
    name: "image_search_references",
    description: "联网搜索封面/人物设计参考（返回标题、链接、摘要）；不自动下载图片。找到后保存到本地再用 image_import_asset 导入。",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
        maxResults: { type: "number", description: "1–10；默认 8" },
      },
      required: ["query"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 60000,
    execute: guarded(async (args, exec) => {
      if (!hostCtx?.web?.search) fail("web-unavailable", "当前宿主没有挂载联网搜索服务");
      const result = await hostCtx.web.search({ query: String(args.query), maxResults: Math.max(1, Math.min(10, Number(args.maxResults ?? 8))) });
      return {
        content: result.content ?? "",
        sources: (result.sources ?? []).map((source) => ({
          url: source.url,
          title: source.title ?? "",
          snippet: source.snippet ?? source.summary ?? "",
        })),
      };
    }),
  },
  {
    name: "image_cover_plan",
    description:
      "生成封面构图方案：平台尺寸、标题安全区、主体位置、缩略图检查、多人/书名过长风险。只给布局建议，不合成图片。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        platformId: { type: "string", description: "qidian/fanqie/jinjiang/weread/douban/kdp/apple-books" },
        layout: { type: "string", enum: ["top", "bottom", "center", "split"], description: "默认 top" },
        title: { type: "string" },
        author: { type: "string" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.coverPlan({
        workId: String(args.workId),
        platformId: args.platformId ? String(args.platformId) : undefined,
        layout: args.layout,
        title: args.title,
        author: args.author,
      });
    }),
  },
  {
    name: "image_add_variant",
    description:
      "给角色增加章节变体（受伤/换装/年龄/伪装/身份揭露）：默认复制当前锚点，按 fromChapter–toChapter 生效；激活时同 kind 的 base 锚点被变体替换。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        characterId: { type: "string" },
        label: { type: "string" },
        fromChapter: { type: "number" },
        toChapter: { type: "number" },
        reason: { type: "string" },
        anchors: { type: "array", items: { type: "object", additionalProperties: true }, description: "可选；不给则复制当前非否决锚点" },
        expectedRevision: { type: "number" },
      },
      required: ["dir", "workId", "characterId", "label", "fromChapter"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.addVariant({
        workId: String(args.workId),
        characterId: String(args.characterId),
        label: String(args.label),
        fromChapter: Number(args.fromChapter),
        toChapter: args.toChapter ? Number(args.toChapter) : undefined,
        reason: args.reason,
        anchors: args.anchors,
        expectedRevision: args.expectedRevision,
      });
    }),
  },
  {
    name: "image_remove_variant",
    description: "删除一个角色章节变体。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        characterId: { type: "string" },
        variantId: { type: "string" },
        expectedRevision: { type: "number" },
      },
      required: ["dir", "workId", "characterId", "variantId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.removeVariant({
        workId: String(args.workId),
        characterId: String(args.characterId),
        variantId: String(args.variantId),
        expectedRevision: args.expectedRevision,
      });
    }),
  },
  {
    name: "image_list_providers",
    description: "列出生图后端 profile（mock / ComfyUI / OpenAI 兼容 / manual）。不返回密钥。",
    parameters: { type: "object", properties: { dir: dirParam }, required: ["dir"], additionalProperties: false },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return { providers: await service.listProviders() };
    }),
  },
  {
    name: "image_save_provider",
    description: "保存生图后端 profile（端点/模型/workflow/参考图能力）；不保存明文 Key。凭据引用只能由界面设置，模型工具不能绑定。登记后由 image_submit_job 触发调用。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        profileId: { type: "string" },
        label: { type: "string" },
        kind: { type: "string", enum: ["mock", "comfyui", "openai-compatible", "manual"] },
        endpoint: { type: "string" },
        model: { type: "string" },
        workflowId: { type: "string" },
        capabilities: { type: "object", additionalProperties: true },
        maxAttempts: { type: "number", description: "1–5；仅 429 自动重试" },
        retryDelayMs: { type: "number", description: "重试间隔，默认 800ms" },
        minIntervalMs: { type: "number", description: "同 provider 最小提交间隔，默认 0" },
      },
      required: ["dir", "kind"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      if (args.kind === "comfyui" && args.endpoint && !/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(String(args.endpoint))) {
        fail("endpoint-not-allowed", "模型工具只能登记本机 ComfyUI；远程端点请在插件界面配置");
      }
      const service = await serviceFor(args, exec);
      if (Object.hasOwn(args, "credentialRef")) fail("bad-credential-ref", "请在插件界面配置凭据引用");
      return service.saveProvider(args, { fromTool: true });
    }),
  },
  {
    name: "image_submit_job",
    description: "把一个提示词包提交给生图后端：mock（离线）、comfyui（/prompt+/history+/view）、openai-compatible（文生图 /v1/images/generations；有参考图时 /v1/images/edits）。真实网络由作者显式配置 provider 后触发。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        packId: { type: "string" },
        providerId: { type: "string", description: "缺省 mock" },
      },
      required: ["dir", "workId", "packId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.submitJob({ workId: String(args.workId), packId: String(args.packId), providerId: args.providerId });
    }),
  },
  {
    name: "image_save_workflow",
    description: "保存 ComfyUI workflow 模板（JSON 节点对象，含 {{positive}}/{{negative}}/{{width}}/{{height}}/{{seed}}/{{ref_image}} 占位符）；只存本地，不发网络。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workflowId: { type: "string" },
        name: { type: "string" },
        note: { type: "string" },
        workflow: { type: "object", additionalProperties: true },
      },
      required: ["dir", "workflowId", "workflow"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.saveWorkflow(args);
    }),
  },
  {
    name: "image_list_workflows",
    description: "列出已保存的 ComfyUI workflow 模板（不返回完整 JSON）。",
    parameters: { type: "object", properties: { dir: dirParam }, required: ["dir"], additionalProperties: false },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.listWorkflows();
    }),
  },
  {
    name: "image_job_status",
    description: "读取一个生图任务的状态、事件与结果资产。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" }, jobId: { type: "string" } },
      required: ["dir", "workId", "jobId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.getJob(String(args.workId), String(args.jobId));
    }),
  },
  {
    name: "image_list_jobs",
    description: "列出一部作品的生图任务（按创建时间倒序）。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" } },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.listJobs(String(args.workId));
    }),
  },
  {
    name: "image_cancel_job",
    description: "取消一个生图任务；先请求远端，无法确认时标 stopped-local，不假装已取消。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" }, jobId: { type: "string" } },
      required: ["dir", "workId", "jobId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.cancelJob({ workId: String(args.workId), jobId: String(args.jobId) });
    }),
  },
  {
    name: "image_incremental_plan",
    description: "预览章节和标题变化。affectedPacks 为需重新编译的包，contentAffectedPacks 为正文范围命中变化的包。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        maxChapterIndex: { type: "integer", minimum: 1 },
        reextract: { type: "boolean", description: "与应用时保持一致，计入待补抽导致的旧包失效" },
        workId: { type: "string" },
        text: { type: "string", description: "更新后的完整正文（TXT/MD 文本）" },
      },
      required: ["dir", "workId", "text"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.incrementalPlan({ reextract: args.reextract === true, workId: String(args.workId), text: String(args.text), maxChapterIndex: args.maxChapterIndex });
    }),
  },
  {
    name: "image_apply_incremental",
    description: "确认应用新正文：更新章节/source hash；可选 reextract=true 重抽（锁定/确认锚点与变体保留）。不删除旧资产/pack。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        text: { type: "string" },
        reextract: { type: "boolean" },
        maxChapterIndex: { type: "number" },
        expectedRevision: { type: "number" },
      },
      required: ["dir", "workId", "text"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.applyIncremental({
        workId: String(args.workId),
        text: String(args.text),
        reextract: args.reextract === true,
        maxChapterIndex: args.maxChapterIndex,
        expectedRevision: args.expectedRevision,
      });
    }),
  },
  {
    name: "image_retry_job",
    description: "有远端编号时默认查询和下载已有结果，recoverOnly 禁止重投。仅在作者明确要求重新生成时设置 regenerate=true，可能再次计费。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, workId: { type: "string" }, jobId: { type: "string" },
        regenerate: { type: "boolean" }, recoverOnly: { type: "boolean" } },
      required: ["dir", "workId", "jobId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.retryJob({ workId: String(args.workId), jobId: String(args.jobId), regenerate: args.regenerate === true, recoverOnly: args.recoverOnly === true });
    }),
  },
  {
    name: "image_test_provider",
    description: "测试 provider 可达性/凭据（ComfyUI /system_stats、OpenAI 兼容 /v1/models），不出图。",
    parameters: {
      type: "object",
      properties: { dir: dirParam, providerId: { type: "string" } },
      required: ["dir", "providerId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 60000,
    execute: guarded(async (args, exec) => {
      const service = await serviceFor(args, exec);
      return service.testProvider({ providerId: String(args.providerId) });
    }),
  },
  {
    name: "image_list_profiles",
    description: "列出内置提示词工具 profile（方言/能力/默认比例）；不包含模型版本号。",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    output,
    execute: guarded(async () => ({ profiles: listProfiles() })),
  },
  {
    name: "image_platform_presets",
    description: "列出封面平台预设（尺寸/比例/格式/是否已核实）。",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    output,
    execute: guarded(async () => ({ presets: PLATFORM_PRESETS })),
  },
];

export function apply(ctx) {
  hostCtx = ctx;
  for (const definition of tools) {
    if (typeof ctx.tools?.register !== "function") continue;
    ctx.effect(() => ctx.tools.register(definition));
  }
}

