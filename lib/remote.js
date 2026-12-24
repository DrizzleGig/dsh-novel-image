/**
 * Host half of the image sidebar: the panel reads/writes through the same
 * ImageService as the tools, so the agent and the panel never disagree.
 */
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { SessionId } from "@deepseek-ai/dsh-session";
import { DESCRIPTORS } from "./remote-contract.js";
import { bindRemoteMethods, runRemoteInitializers } from "./typert-bind.js";
import { ImageService } from "./service.mjs";
import { getPlatform, PLATFORM_PRESETS } from "./prompt/platforms.mjs";
import { getProfile, listProfiles } from "./prompt/profiles.mjs";

const { version } = createRequire(import.meta.url)("../package.json");

const fail = (message) => {
  throw new Error(message);
};

class ImagePanelRemote extends TypertRemoteService {
  static inject = ["agents", "workingDirectory", "typert", "llm", "agentDefaultModel", "attachments", "web"];

  constructor(ctx) {
    super(ctx, "imagePanel");
    runRemoteInitializers(this);
    ctx.typert.register({
      package: "dsh-novel-image",
      face: "host",
      schemas: [],
      model: { services: [], events: [], objects: [] },
      invocations: DESCRIPTORS,
    });
  }

  agent(id) {
    const agent = this.ctx.agents.get(SessionId(id));
    if (!agent) fail("会话尚未加载或已关闭，请重新打开会话后重试。");
    return agent;
  }

  async dirFor(id) {
    const agent = this.agent(id);
    const dir = await this.ctx.workingDirectory.ensure(agent);
    if (!dir) fail("拿不到当前工作区。");
    await fs.mkdir(path.join(dir, ".dsh-novel-image"), { recursive: true }).catch(() => undefined);
    return dir;
  }

  async service(id) {
    const dir = await this.dirFor(id);
    const service = new ImageService({ dir, ctx: this.ctx });
    await service.init();
    return service;
  }

  async status(id) {
    const service = await this.service(id);
    return {
      version,
      works: await service.listWorks(),
      profiles: listProfiles(),
      platforms: PLATFORM_PRESETS,
    };
  }

  async importText(id, options = {}) {
    const service = await this.service(id);
    return service.importText({
      title: options.title,
      text: options.text,
      maxChapterIndex: options.maxChapterIndex,
      characterNames: options.characterNames,
    });
  }

  async chapterMap(id, options = {}) {
    const service = await this.service(id);
    return service.chapterMap({ ...options, workId: String(options.workId ?? "") });
  }

  async reviewIdentity(id, options = {}) {
    const service = await this.service(id);
    return service.reviewIdentity({ ...options, workId: String(options.workId ?? "") });
  }

  async storyboard(id, options = {}) {
    const service = await this.service(id);
    return service.storyboard({ ...options, workId: String(options.workId ?? "") });
  }

  async openPack(id, options = {}) {
    const service = await this.service(id);
    return service.openPack({ ...options, workId: String(options.workId ?? "") });
  }

  async versions(id, options = {}) {
    const service = await this.service(id);
    return service.versions({ ...options, workId: String(options.workId ?? "") });
  }

  async getWork(id, options = {}) {
    const service = await this.service(id);
    return service.getWork(String(options.workId ?? ""));
  }

  async extractCanon(id, options = {}) {
    const service = await this.service(id);
    return service.extractCanon({
      workId: String(options.workId ?? ""),
      characterNames: options.characterNames,
      useLlm: options.useLlm === true,
      expectedRevision: options.expectedRevision,
      maxChapterIndex: options.maxChapterIndex,
    });
  }

  async getCanon(id, options = {}) {
    const service = await this.service(id);
    // Only the author's explicit panel action may inspect the unfiltered archive.
    if (options.archive === true) return service.readCanon(String(options.workId ?? ""));
    return service.getCanon(String(options.workId ?? ""));
  }

  async updateAnchor(id, options = {}) {
    const service = await this.service(id);
    return service.updateAnchor({
      workId: String(options.workId ?? ""),
      anchorId: String(options.anchorId ?? ""),
      patch: options.patch ?? {},
      expectedRevision: options.expectedRevision,
    });
  }

  async compile(id, options = {}) {
    const service = await this.service(id);
    return service.compile({
      workId: String(options.workId ?? ""),
      task: String(options.task ?? "cover"),
      profileId: String(options.profileId ?? "natural-zh"),
      characterIds: options.characterIds,
      sceneId: options.sceneId, shot: options.shot, strictCast: options.strictCast === true,
      sceneCast: options.sceneCast === true, expectedRevision: options.expectedRevision,
      chapterIndex: options.chapterIndex,
      platformId: options.platformId,
      includeDraft: options.includeDraft === true,
      styleId: options.styleId,
    });
  }

  async exportPack(id, options = {}) {
    const service = await this.service(id);
    return service.exportPack({
      workId: String(options.workId ?? ""),
      packId: String(options.packId ?? ""),
      format: options.format,
    });
  }

  async importDraft(id, options = {}) {
    const service = await this.service(id);
    if (options.packId) await service.openPack({ workId: String(options.workId ?? ""), packId: options.packId });
    return service.importDraft({
      workId: String(options.workId ?? ""),
      packId: options.packId ? String(options.packId) : "",
      dataBase64: options.dataBase64,
      mime: options.mime,
    });
  }

  async critiqueDraft(id, options = {}) {
    const service = await this.service(id);
    return service.critiqueDraft({
      workId: String(options.workId ?? ""),
      draftId: String(options.draftId ?? ""),
      packId: options.packId ? String(options.packId) : undefined,
    });
  }

  async reviseDraft(id, options = {}) {
    const service = await this.service(id);
    return service.reviseDraft({
      workId: String(options.workId ?? ""),
      critiqueId: String(options.critiqueId ?? ""),
      packId: options.packId ? String(options.packId) : undefined,
      mode: options.mode,
    });
  }

  async listProfiles() {
    return { profiles: listProfiles() };
  }

  async listAssets(id, options = {}) {
    const service = await this.service(id);
    return service.listAssets(String(options.workId ?? ""));
  }

  async importAsset(id, options = {}) {
    const service = await this.service(id);
    return service.importAsset({
      workId: String(options.workId ?? ""),
      dataBase64: options.dataBase64,
      mime: options.mime,
      characterId: options.characterId,
      kind: options.kind,
      source: options.source,
      license: options.license,
      note: options.note,
      packId: options.packId,
    });
  }

  async setAssetReference(id, options = {}) {
    const service = await this.service(id);
    return service.setAssetReference({
      workId: String(options.workId ?? ""),
      assetId: String(options.assetId ?? ""),
      characterId: options.characterId,
      kind: options.kind,
      reference: options.reference,
      weight: options.weight,
      license: options.license,
      note: options.note,
    });
  }

  async getAssetImage(id, options = {}) {
    const service = await this.service(id);
    return service.getAssetImage(String(options.workId ?? ""), String(options.assetId ?? ""));
  }

  async listCritiques(id, options = {}) {
    const service = await this.service(id);
    return service.listCritiques({
      workId: String(options.workId ?? ""),
      packId: options.packId ? String(options.packId) : undefined,
      draftId: options.draftId ? String(options.draftId) : undefined,
      limit: options.limit,
    });
  }

  async compareCritiques(id, options = {}) {
    const service = await this.service(id);
    return service.compareCritiques({
      workId: String(options.workId ?? ""),
      baseCritiqueId: String(options.baseCritiqueId ?? ""),
      nextCritiqueId: String(options.nextCritiqueId ?? ""),
    });
  }

  async analyzeStyle(id, options = {}) {
    const service = await this.service(id);
    return service.analyzeStyle({
      workId: String(options.workId ?? ""),
      assetId: String(options.assetId ?? ""),
      name: options.name ? String(options.name) : undefined,
      kind: options.kind === "character" ? "character" : "cover",
    });
  }

  async listStyles(id, options = {}) {
    const service = await this.service(id);
    return service.listStyles(String(options.workId ?? ""));
  }

  async coverPlan(id, options = {}) {
    const service = await this.service(id);
    return service.coverPlan({
      workId: String(options.workId ?? ""),
      platformId: options.platformId ? String(options.platformId) : undefined,
      layout: options.layout ? String(options.layout) : undefined,
      title: options.title ? String(options.title) : undefined,
      author: options.author ? String(options.author) : undefined,
    });
  }

  async addVariant(id, options = {}) {
    const service = await this.service(id);
    return service.addVariant({
      workId: String(options.workId ?? ""),
      characterId: String(options.characterId ?? ""),
      label: String(options.label ?? ""),
      fromChapter: Number(options.fromChapter ?? 1),
      toChapter: options.toChapter ? Number(options.toChapter) : undefined,
      reason: options.reason ? String(options.reason) : undefined,
      anchors: options.anchors,
      expectedRevision: options.expectedRevision,
    });
  }

  async removeVariant(id, options = {}) {
    const service = await this.service(id);
    return service.removeVariant({
      workId: String(options.workId ?? ""),
      characterId: String(options.characterId ?? ""),
      variantId: String(options.variantId ?? ""),
      expectedRevision: options.expectedRevision,
    });
  }

  async listProviders(id) {
    const service = await this.service(id);
    return { providers: await service.listProviders({ includeTarget: true }) };
  }

  async saveProvider(id, options = {}) {
    const service = await this.service(id);
    return service.saveProvider(options);
  }

  async submitJob(id, options = {}) {
    const service = await this.service(id);
    return service.submitJob({
      workId: String(options.workId ?? ""),
      packId: String(options.packId ?? ""),
      providerId: options.providerId ? String(options.providerId) : undefined,
      expectedTarget: options.expectedTarget,
    });
  }

  async getJob(id, options = {}) {
    const service = await this.service(id);
    return service.getJob(String(options.workId ?? ""), String(options.jobId ?? ""));
  }

  async listJobs(id, options = {}) {
    const service = await this.service(id);
    return service.listJobs(String(options.workId ?? ""));
  }

  async cancelJob(id, options = {}) {
    const service = await this.service(id);
    return service.cancelJob({ workId: String(options.workId ?? ""), jobId: String(options.jobId ?? "") });
  }

  async retryJob(id, options = {}) {
    const service = await this.service(id);
    return service.retryJob({ workId: String(options.workId ?? ""), jobId: String(options.jobId ?? ""), regenerate: options.regenerate === true, recoverOnly: options.recoverOnly === true });
  }

  async testProvider(id, options = {}) {
    const service = await this.service(id);
    return service.testProvider({ providerId: String(options.providerId ?? "") });
  }

  async incrementalPlan(id, options = {}) {
    const service = await this.service(id);
    return service.incrementalPlan({ reextract: options.reextract === true, maxChapterIndex: options.maxChapterIndex, workId: String(options.workId ?? ""), text: String(options.text ?? "") });
  }

  async applyIncremental(id, options = {}) {
    const service = await this.service(id);
    return service.applyIncremental({
      workId: String(options.workId ?? ""),
      text: String(options.text ?? ""),
      reextract: options.reextract === true,
      maxChapterIndex: options.maxChapterIndex,
      expectedRevision: options.expectedRevision,
    });
  }

  async saveWorkflow(id, options = {}) {
    const service = await this.service(id);
    return service.saveWorkflow(options);
  }

  async listWorkflows(id) {
    const service = await this.service(id);
    return service.listWorkflows();
  }

  async searchReferences(id, options = {}) {
    const query = String(options.query ?? "").trim();
    if (!query) throw new Error("搜索词不能为空");
    if (!this.ctx.web?.search) throw new Error("当前宿主没有挂载联网搜索服务");
    const result = await this.ctx.web.search({ query, maxResults: Math.max(1, Math.min(10, Number(options.maxResults ?? 8))) });
    return {
      content: result.content ?? "",
      sources: (result.sources ?? []).map((source) => ({
        url: source.url,
        title: source.title ?? "",
        snippet: source.snippet ?? source.summary ?? "",
      })),
    };
  }

  async platformPresets() {
    return { presets: PLATFORM_PRESETS };
  }
}

bindRemoteMethods(
  ImagePanelRemote,
  {
    status: "ImageResult",
    importText: "ImageResult",
    getWork: "ImageResult",
    extractCanon: "ImageResult",
    getCanon: "ImageResult",
    chapterMap: "ImageResult",
    reviewIdentity: "ImageResult",
    storyboard: "ImageResult",
    openPack: "ImageResult",
    versions: "ImageResult",
    updateAnchor: "ImageResult",
    compile: "ImageResult",
    exportPack: "ImageResult",
    importDraft: "ImageResult",
    critiqueDraft: "ImageResult",
    reviseDraft: "ImageResult",
    listAssets: "ImageResult",
    importAsset: "ImageResult",
    setAssetReference: "ImageResult",
    getAssetImage: "ImageResult",
    listCritiques: "ImageResult",
    compareCritiques: "ImageResult",
    analyzeStyle: "ImageResult",
    listStyles: "ImageResult",
    searchReferences: "ImageResult",
    coverPlan: "ImageResult",
    addVariant: "ImageResult",
    removeVariant: "ImageResult",
    listProviders: "ImageResult",
    saveProvider: "ImageResult",
    submitJob: "ImageResult",
    getJob: "ImageResult",
    listJobs: "ImageResult",
    cancelJob: "ImageResult",
    retryJob: "ImageResult",
    testProvider: "ImageResult",
    incrementalPlan: "ImageResult",
    applyIncremental: "ImageResult",
    saveWorkflow: "ImageResult",
    listWorkflows: "ImageResult",
    listProfiles: "ImageResult",
    platformPresets: "ImageResult",
  },
  (method, name) => Remote(name),
);

export default ImagePanelRemote;
export { getPlatform, getProfile };
