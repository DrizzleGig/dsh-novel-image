import { assertImageBytes, readLimited } from "./limits.mjs";
import { assertComfyEndpoint, bindWorkflow, validateWorkflow } from "./workflow.mjs";

/**
 * ComfyUI HTTP adapter (0.3b skeleton). It performs real requests only when
 * called; tests inject a fetch implementation. No workflow is bundled here.
 */
export class ComfyUIAdapter {
  /**
   * @param {{ endpoint: string; fetchImpl?: typeof fetch; clientId?: string }} input
   */
  constructor(input) {
    this.endpoint = assertComfyEndpoint(input.endpoint);
    this.fetchImpl = input.fetchImpl ?? fetch;
    this.clientId = input.clientId ?? `dsh-novel-image-${Date.now().toString(36)}`;
  }

  /**
   * @param {{ workflow: any; bindings: Record<string, any> }} input
   */
  async submit(input) {
    const workflow = validateWorkflow(bindWorkflow(input.workflow, input.bindings));
    const response = await this.fetchImpl(`${this.endpoint}/prompt`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: workflow, client_id: this.clientId }),
    });
    if (!response.ok) throw Object.assign(new Error(`ComfyUI /prompt 失败：HTTP ${response.status}`), { statusCode: response.status });
    const data = await response.json();
    if (!data?.prompt_id) throw new Error("ComfyUI /prompt 没有返回 prompt_id");
    return { remoteId: String(data.prompt_id), status: "running" };
  }

  /** @param {string} promptId */
  async status(promptId) {
    const response = await this.fetchImpl(`${this.endpoint}/history/${encodeURIComponent(promptId)}`);
    if (!response.ok) throw new Error(`ComfyUI /history 失败：HTTP ${response.status}`);
    const data = await response.json();
    const history = data?.[promptId];
    if (!history) return { status: "running" };
    const remoteStatus = String(history.status?.status_str ?? "").toLowerCase();
    if (remoteStatus === "error" || remoteStatus === "failed") {
      const message = JSON.stringify(history.status?.messages ?? "").slice(0, 500);
      return { status: "failed", error: `ComfyUI 执行失败：${message}` };
    }
    const images = [];
    for (const output of Object.values(history.outputs ?? {})) {
      for (const image of output?.images ?? []) images.push(image);
    }
    if (!images.length) return { status: history.status?.completed === true ? "failed" : "running" };
    return { status: "succeeded", images };
  }

  /** @param {any} image {filename, subfolder, type} */
  async download(image) {
    const params = new URLSearchParams({
      filename: String(image.filename ?? ""),
      subfolder: String(image.subfolder ?? ""),
      type: String(image.type ?? "output"),
    });
    const response = await this.fetchImpl(`${this.endpoint}/view?${params.toString()}`);
    if (!response.ok) throw new Error(`ComfyUI /view 失败：HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "image/png";
    const mime = contentType.split(";")[0];
    if (!mime.startsWith("image/")) throw new Error(`ComfyUI /view 返回非图片类型：${mime}`);
    const buffer = await readLimited(response);
    assertImageBytes(buffer, mime);
    return { mime, data: buffer };
  }

  /** Upload a reference image and return the filename ComfyUI expects in LoadImage. */
  async uploadImage(input) {
    const form = new FormData();
    form.append("image", new Blob([input.data], { type: input.mime || "image/png" }), input.filename || "reference.png");
    form.append("overwrite", "true");
    const response = await this.fetchImpl(`${this.endpoint}/upload/image`, { method: "POST", body: form });
    if (!response.ok) throw new Error(`ComfyUI /upload/image 失败：HTTP ${response.status}`);
    const data = await response.json();
    if (!data?.name) throw new Error("ComfyUI /upload/image 没有返回 name");
    return String(data.name);
  }

  async test() {
    const response = await this.fetchImpl(`${this.endpoint}/system_stats`);
    return {
      ok: response.ok,
      statusCode: response.status,
      detail: response.ok ? "system_stats 可访问" : `HTTP ${response.status}`,
    };
  }

  async cancel() {
    return { cancelled: false };
  }
}
