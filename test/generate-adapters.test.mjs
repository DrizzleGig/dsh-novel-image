import assert from "node:assert/strict";
import test from "node:test";
import { bindWorkflow, validateWorkflow, assertComfyEndpoint } from "../lib/generate/workflow.mjs";
import { ComfyUIAdapter } from "../lib/generate/comfyui.mjs";
import { OpenAICompatibleAdapter } from "../lib/generate/openai.mjs";
import { planIncremental } from "../lib/generate/incremental.mjs";
import { MOCK_PNG } from "../lib/generate/mock.mjs";

const PNG_BYTES = Uint8Array.from(Buffer.from(MOCK_PNG, "base64")).buffer;

const WORKFLOW = {
  "1": { class_type: "KSampler", inputs: { positive: "{{positive}}", negative: "{{negative}}", width: "{{width}}", height: "{{height}}", seed: "{{seed}}" } },
};

test("bindWorkflow replaces placeholders and rejects missing ones", () => {
  const bound = bindWorkflow(WORKFLOW, { positive: "a", negative: "b", width: 768, height: 1024, seed: 7 });
  assert.equal(bound["1"].inputs.positive, "a");
  assert.equal(bound["1"].inputs.width, 768);
  assert.throws(() => bindWorkflow(WORKFLOW, { positive: "a" }), /缺少绑定/);
  assert.doesNotThrow(() => validateWorkflow(bound));
  assert.throws(() => validateWorkflow({}), /没有节点/);
});

test("assertComfyEndpoint allows localhost http and requires https elsewhere", () => {
  assert.equal(assertComfyEndpoint("http://127.0.0.1:8188/"), "http://127.0.0.1:8188");
  assert.throws(() => assertComfyEndpoint("http://example.com"), /https/);
  assert.equal(assertComfyEndpoint("https://example.com/comfy"), "https://example.com/comfy");
});

test("ComfyUI adapter submits, polls, and downloads with a mock fetch", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options });
    if (url.endsWith("/prompt")) {
      return { ok: true, json: async () => ({ prompt_id: "p1" }) };
    }
    if (url.endsWith("/history/p1")) {
      return { ok: true, json: async () => ({ p1: { outputs: { "9": { images: [{ filename: "a.png", subfolder: "", type: "output" }] } } } }) };
    }
    if (url.includes("/view?")) {
      return {
        ok: true,
        headers: { get: () => "image/png" },
        arrayBuffer: async () => PNG_BYTES,
      };
    }
    throw new Error(`unexpected ${url}`);
  };
  const adapter = new ComfyUIAdapter({ endpoint: "http://127.0.0.1:8188", fetchImpl, clientId: "c1" });
  const submitted = await adapter.submit({ workflow: WORKFLOW, bindings: { positive: "a", negative: "b", width: 768, height: 1024, seed: 7 } });
  assert.equal(submitted.remoteId, "p1");
  const status = await adapter.status("p1");
  assert.equal(status.status, "succeeded");
  const image = await adapter.download(status.images[0]);
  assert.equal(image.mime, "image/png");
  assert.ok(image.data.length > 8);
  assert.equal(calls[0].options.method, "POST");
  assert.match(calls[0].options.body, /"prompt"/);
});

test("ComfyUI history errors map to failed status", async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ p1: { status: { status_str: "error", messages: ["boom"] }, outputs: {} } }) });
  const adapter = new ComfyUIAdapter({ endpoint: "http://127.0.0.1:8188", fetchImpl });
  const status = await adapter.status("p1");
  assert.equal(status.status, "failed");
  assert.match(status.error, /boom/);
});

test("OpenAI-compatible adapter accepts b64_json and sends the key only at runtime", async () => {
  let auth = "";
  const fetchImpl = async (url, options) => {
    auth = options.headers.authorization;
    return { ok: true, json: async () => ({ data: [{ b64_json: MOCK_PNG }] }) };
  };
  const adapter = new OpenAICompatibleAdapter({ endpoint: "https://api.example.com", model: "image-x", fetchImpl });
  const result = await adapter.submit({ prompt: "a", size: "1024x1024", apiKey: "sk-test" });
  assert.equal(result.mime, "image/png");
  assert.equal(result.data.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(auth, "Bearer sk-test");
});

test("OpenAI-compatible adapter rejects non-public image URLs", async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ data: [{ url: "http://127.0.0.1/a.png" }] }) });
  const adapter = new OpenAICompatibleAdapter({ endpoint: "https://api.example.com", model: "image-x", fetchImpl });
  await assert.rejects(() => adapter.submit({ prompt: "a", apiKey: "sk" }), /https/);
});

test("OpenAI-compatible adapter rejects IPv6 loopback image URLs", async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ data: [{ url: "https://[::1]/a.png" }] }) });
  const adapter = new OpenAICompatibleAdapter({ endpoint: "https://api.example.com", model: "image-x", fetchImpl });
  await assert.rejects(() => adapter.submit({ prompt: "a", apiKey: "sk" }), /本机|局域网/);
});

test("OpenAI-compatible adapter rejects redirects to private image URLs", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return { ok: true, json: async () => ({ data: [{ url: "https://cdn.example.com/a.png" }] }) };
    return { status: 302, ok: false, headers: { get: () => "http://127.0.0.1/a.png" } };
  };
  const adapter = new OpenAICompatibleAdapter({ endpoint: "https://api.example.com", model: "image-x", fetchImpl });
  await assert.rejects(() => adapter.submit({ prompt: "a", apiKey: "sk" }), /https/);
});

test("incremental plan detects added, modified, and removed chapters", () => {
  const work = { chapters: [{ chapterId: "c1", index: 1, hash: "a" }, { chapterId: "c2", index: 2, hash: "b" }] };
  const plan = planIncremental(work, [
    { chapterId: "c1", index: 1, hash: "a" },
    { chapterId: "c2", index: 2, hash: "b2" },
    { chapterId: "c3", index: 3, hash: "c" },
  ]);
  assert.equal(plan.added.length, 1);
  assert.equal(plan.modified.length, 1);
  assert.equal(plan.removed.length, 0);
  assert.equal(plan.staleCanon, true);
});
