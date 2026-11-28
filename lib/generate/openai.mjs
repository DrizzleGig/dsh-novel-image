import { assertImageBytes, readLimited } from "./limits.mjs";

/**
 * API-returned image URLs must be public https. This blocks the obvious SSRF
 * cases; it is not a substitute for a full network egress policy.
 * @param {string} raw
 */
function safeImageUrl(raw) {
  const url = new URL(String(raw));
  if (url.protocol !== "https:") throw new Error("图像 URL 只允许 https");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host === "0.0.0.0" || host === "::1" || host === "0:0:0:0:0:0:0:1") {
    throw new Error("图像 URL 不能指向本机/局域网");
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
    throw new Error("图像 URL 不能指向私网");
  }
  const mapped = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped && /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(mapped[1])) {
    throw new Error("图像 URL 不能指向私网");
  }
  if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
    throw new Error("图像 URL 不能指向链路本地/唯一本地地址");
  }
  return url.toString();
}

/**
 * OpenAI-compatible image adapter (0.4: generation + edits). The API key is
 * supplied at call time and must never be persisted by this module.
 */
export class OpenAICompatibleAdapter {
  /**
   * @param {{ endpoint: string; model: string; fetchImpl?: typeof fetch }} input
   */
  constructor(input) {
    this.endpoint = String(input.endpoint).replace(/\/+$/, "");
    if (!/^https:\/\//.test(this.endpoint) && !/^http:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(this.endpoint)) {
      throw new Error("OpenAI 兼容 endpoint 必须是 https，或显式 localhost");
    }
    this.model = String(input.model ?? "");
    this.fetchImpl = input.fetchImpl ?? fetch;
  }

  async decode(data) {
    const item = data?.data?.[0];
    if (!item) throw new Error("图像 API 没有返回 data[0]");
    if (item.b64_json) {
      const buffer = Buffer.from(item.b64_json, "base64");
      if (buffer.byteLength > 20 * 1024 * 1024) throw new Error("API base64 图片超过 20MB");
      assertImageBytes(buffer, "image/png");
      return { remoteId: "", mime: "image/png", data: buffer };
    }
    if (item.url) {
      const image = await this.fetchPublicImage(item.url);
      if (!image.ok) throw new Error(`图像下载失败：HTTP ${image.status}`);
      const mime = (image.headers.get("content-type") ?? "image/png").split(";")[0];
      if (!mime.startsWith("image/")) throw new Error(`图像下载返回非图片类型：${mime}`);
      const buffer = await readLimited(image);
      assertImageBytes(buffer, mime);
      return { remoteId: "", mime, data: buffer };
    }
    throw new Error("图像 API 返回既没有 b64_json 也没有 url");
  }

  /**
   * Follow redirects manually so every hop is checked by safeImageUrl.
   * @param {string} raw
   */
  async fetchPublicImage(raw) {
    let url = safeImageUrl(raw);
    for (let hop = 0; hop < 3; hop += 1) {
      const response = await this.fetchImpl(url, { redirect: "manual" });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers?.get?.("location");
        if (!location) throw new Error("图像下载重定向缺少 Location");
        url = safeImageUrl(new URL(location, url).toString());
        continue;
      }
      return response;
    }
    throw new Error("图像下载重定向次数过多");
  }

  /**
   * @param {{ prompt: string; size?: string; n?: number; apiKey: string }} input
   */
  async submit(input) {
    if (!input.apiKey) throw new Error("缺少 API Key");
    const response = await this.fetchImpl(`${this.endpoint}/v1/images/generations`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${input.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        prompt: input.prompt,
        size: input.size ?? "1024x1024",
        n: Math.max(1, Math.min(4, Number(input.n ?? 1))),
        response_format: "b64_json",
      }),
    });
    if (!response.ok) throw Object.assign(new Error(`图像 API 失败：HTTP ${response.status}`), { statusCode: response.status });
    return this.decode(await response.json());
  }

  /**
   * Image edit / reference-guided generation (multipart /v1/images/edits).
   * @param {{ prompt: string; image: { data: Buffer; mime: string; filename?: string }; size?: string; n?: number; apiKey: string }} input
   */
  async edit(input) {
    if (!input.apiKey) throw new Error("缺少 API Key");
    const form = new FormData();
    form.append("model", this.model);
    form.append("prompt", input.prompt);
    form.append("image", new Blob([input.image.data], { type: input.image.mime || "image/png" }), input.image.filename || "reference.png");
    form.append("size", input.size ?? "1024x1024");
    form.append("n", String(Math.max(1, Math.min(4, Number(input.n ?? 1)))));
    form.append("response_format", "b64_json");
    const response = await this.fetchImpl(`${this.endpoint}/v1/images/edits`, {
      method: "POST",
      headers: { authorization: `Bearer ${input.apiKey}` },
      body: form,
    });
    if (!response.ok) throw Object.assign(new Error(`图像编辑 API 失败：HTTP ${response.status}`), { statusCode: response.status });
    return this.decode(await response.json());
  }

  async test(apiKey) {
    if (!apiKey) throw new Error("缺少 API Key");
    const response = await this.fetchImpl(`${this.endpoint}/v1/models`, {
      headers: { authorization: `Bearer ${apiKey}` },
    });
    return { ok: response.ok, statusCode: response.status, detail: response.ok ? "models 可访问" : `HTTP ${response.status}` };
  }

  async cancel() {
    return { cancelled: false };
  }
}
