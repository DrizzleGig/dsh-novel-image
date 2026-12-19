import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { ImageService } from "../lib/service.mjs";
import { saveStyle } from "../lib/styles/store.mjs";

test("panel remote forwards learned style and reports the packaged version", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "image-panel-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  // Only stub the DSH runtime types. Exercise the actual Remote class and service.
  await fs.cp(new URL("../lib/", import.meta.url), path.join(dir, "lib"), { recursive: true });
  await fs.copyFile(new URL("../package.json", import.meta.url), path.join(dir, "package.json"));
  for (const [name, code] of [
    ["dsh-typert-protocol", "export class TypertRemoteService {} export const Remote = () => fn => fn;"],
    ["dsh-session", "export const SessionId = id => id;"],
  ]) {
    const dep = path.join(dir, "node_modules", "@deepseek-ai", name);
    await fs.mkdir(dep, { recursive: true });
    await fs.writeFile(path.join(dep, "package.json"), JSON.stringify({ type: "module", main: "index.js" }));
    await fs.writeFile(path.join(dep, "index.js"), code);
  }
  const Remote = (await import(pathToFileURL(path.join(dir, "lib", "remote.js")))).default;
  const s = await new ImageService({ dir }).init();
  const { workId } = await s.importText({ text: "沈砚披着青灰鹤氅。", characterNames: ["沈砚"] });
  const { styleId } = await saveStyle(s.root, workId, { name: "test", promptPrefix: "STYLE_TEST", promptNegative: "AVOID_TEST" });
  const panel = Object.create(Remote.prototype);
  panel.service = async () => s;
  const status = await panel.status("session");
  const opts = { workId, styleId, task: "portrait", profileId: "natural-zh" };
  const pack = await panel.compile("session", opts);
  assert.equal(pack.provenance.styleProfileId, styleId);
  assert.match(pack.output.positive, /STYLE_TEST/);
  assert.match(pack.output.negative, /AVOID_TEST/);
  assert.equal(status.version, JSON.parse(await fs.readFile(path.join(dir, "package.json"))).version);
  await assert.rejects(panel.compile("session", { ...opts, styleId: "absent" }), { code: "style-not-found" });
});

// Minimal hook renderer. A different element key unmounts the old component,
// but outstanding promises keep their original state setters.
async function mount(remote, runtime = {}) {
  let mod, Panel, cells, cursor;
  const window = { __ModuleLoader__: { load(value) { mod = value; } } };
  runInNewContext(await fs.readFile(new URL("../client.js", import.meta.url), "utf8"),
    { window, console, setTimeout() {}, setInterval() {}, clearInterval() {}, ...runtime });
  const react = {
    createElement: (tag, props, ...children) => ({ tag, props, children }),
    useState(initial) {
      const arr = cells, i = cursor++;
      if (!(i in arr)) arr[i] = typeof initial === "function" ? initial() : initial;
      return [arr[i], value => { arr[i] = value; }];
    },
    useRef(current) { return react.useState({ current })[0]; },
    useEffect(fn) {
      const i = cursor++;
      if (!(i in cells)) cells[i] = { cleanup: fn() };
    },
  };
  const ctx = {
    remote: { $mount: async () => {} }, get: k => k === "remote.imagePanel" ? remote : { register() {} },
    effect: fn => fn(), inject: (_, fn) => fn(ctx),
    slots: { inject: (_, fn) => fn(), register(o, p) { if (o.name === "sidebar.right.pane.tab") Panel = p; } },
  };
  await mod.factory(() => react).apply(ctx);
  const outer = [];
  let inner = [], key;
  function render() {
    cells = outer;
    cursor = 0;
    const elements = [];
    function visit(n) {
      if (Array.isArray(n)) return n.forEach(visit);
      if (!n?.tag) return;
      if (typeof n.tag === "function") {
        if (key !== n.props.key) {
          for (const cell of inner) cell?.cleanup?.();
          inner = [];
          key = n.props.key;
        }
        cells = inner;
        cursor = 0;
        return visit(n.tag(n.props));
      }
      elements.push(n);
      n.children.forEach(visit);
    }
    visit(Panel({ sessionId: "test", remote }));
    return elements;
  }
  const button = name => render().find(n => n.tag === "button" && n.children.includes(name))?.props;
  const click = name => button(name).onClick();
  const settle = async () => { render(); await new Promise(resolve => setImmediate(resolve)); };
  await settle();
  return { render, button, click, settle };
}

test("switching books clears the last prompt and ignores late results", async () => {
  let unblock, pending = false;
  const ui = await mount({
    status: async () => ({ works: ["A", "B"].map(workId => ({ workId, title: workId })), version: "test-version" }),
    getCanon: async (_, { workId }) => ({ workId, revision: 1, characters: [], scenes: [] }),
    listAssets: async () => ({}), listStyles: async () => ({}), listProviders: async () => ({}),
    listCritiques: async () => ({}), listJobs: async () => ({}),
    compile: async (_, { workId }) => {
      if (pending) await new Promise(done => { unblock = done; });
      return { workId, packId: "old", input: { canonRevision: 1 }, output: { positive: "old-prompt" } };
    },
    exportPack: async () => ({ content: "old-paste" }),
  });
  const shown = value => ui.render().some(n => n.children.includes(value));
  await ui.click("提示词");
  await ui.click("编译提示词包");
  assert.ok(shown("old-prompt"));
  pending = true;
  const late = ui.click("编译提示词包");
  ui.render().find(n => n.tag === "select" && n.props.value === "A").props.onChange({ target: { value: "B" } });
  await ui.settle();
  unblock();
  await late;
  assert.ok(ui.render().some(n => n.tag === "select" && n.props.value === "B"));
  assert.equal(shown("old-prompt"), false);
  assert.equal(shown("old-paste"), false);
  assert.ok(shown("test-version"));
  await ui.click("任务");
  assert.ok(ui.button("先编译提示词包").disabled);
});

const mockPanel = (remote = {}, runtime = {}) => mount({
  status: async () => ({ works: [{ workId: "book", title: "合成" }] }),
  getCanon: async () => ({ workId: "book", revision: 1, maxChapterIndex: 1, characters: [], scenes: [], cover: { title: "风雪夜归人" } }),
  listAssets: async () => ({}), listStyles: async () => ({}),
  listProviders: async () => ({ providers: [{ profileId: "mock", kind: "mock" }] }),
  listCritiques: async () => ({}), listJobs: async () => ({}),
  compile: async () => ({ workId: "book", packId: "p", input: { canonRevision: 1, maxChapterIndex: 1 }, output: { positive: "draw" } }),
  exportPack: async () => ({ content: "draw" }),
  ...remote,
}, runtime);
const edit = (ui, key, value, next) => ui.render().find(n => n.props?.[key] === value).props.onChange({ target: { value: next } });

test("two Chinese labels save distinct connections and only explicit editing updates one", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "image-label-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const s = await new ImageService({ dir }).init();
  // refresh() waits for the on-disk provider list before showing the tabs.
  let providerRead;
  const ui = await mockPanel({
    saveProvider: (_, opts) => s.saveProvider(opts),
    listProviders: () => {
      providerRead = s.listProviders().then(providers => ({ providers }));
      return providerRead;
    },
  });
  await providerRead;
  await ui.settle();
  assert.ok(ui.button("任务"), "panel ready after loading providers");
  await ui.click("任务");
  for (const label of ["本地绘图", "备用绘图"]) {
    edit(ui, "placeholder", "本地 ComfyUI", label);
    await ui.click("保存 provider");
  }
  await ui.click("编辑所选连接");
  edit(ui, "placeholder", "本地 ComfyUI", "第二台");
  await ui.click("保存 provider");
  assert.deepEqual((await s.listProviders()).slice(1).map(p => p.label).sort(), ["本地绘图", "第二台"].sort());
});

test("revocation disables the current submission in the panel", async () => {
  const ui = await mockPanel({
    listAssets: async () => ({ assets: [{ assetId: "asset", reference: true, kind: "face" }] }),
    setAssetReference: async () => ({}),
  });
  await ui.click("提示词");
  await ui.click("编译提示词包");
  await ui.click("任务");
  assert.equal(ui.button("提交当前提示词包").disabled, false);
  await ui.click("资产");
  await ui.click("取消参考");
  await ui.click("任务");
  assert(ui.button("先编译提示词包").disabled);
});

test("cover export re-evaluates an edited layout, draws the whole short title in the right column", async () => {
  const { planCover } = await import("../lib/cover/plan.mjs");
  const ui = await mockPanel({ coverPlan: (_, opts) => planCover({ ...opts, platform: { width: 600, height: 800 } }) }, {
    Image: class { set src(_) { this.onload(); } },
    FileReader: class { readAsDataURL() { this.result = "image"; this.onload(); } },
    document: { createElement: () => ({ click() {} }) },
  });
  await ui.click("封面");
  let band;
  const labels = [];
  const ctx = { drawImage() {}, fillRect(...args) { band = args; }, measureText(text) { return { width: 18 * text.length }; },
    fillText(text, x) { labels.push([text, x]); } };
  ui.render().find(n => n.tag === "canvas").props.ref.current = { getContext: () => ctx, toDataURL: () => "image" };
  await ui.render().find(n => n.props?.type === "file").props.onChange({ target: { files: [{}] } });
  await ui.click("生成构图方案");
  edit(ui, "value", "top", "split");
  await ui.click("导出叠字 PNG");
  assert.deepEqual(band, [330, 0, 270, 800]);
  assert.deepEqual(labels, [["风雪夜归人", 465]]);
});

test("slow job refresh stays single-flight and reveals a cancel action", async () => {
  let finish, tick, respond, requests = 0;
  const ui = await mockPanel({
    submitJob: () => new Promise(resolve => { finish = resolve; }),
    listJobs: async () => {
      if (!finish) return {};
      requests++;
      return new Promise(resolve => { respond = resolve; });
    },
  }, { setInterval(fn) { tick = fn; } });
  await ui.click("提示词");
  await ui.click("编译提示词包");
  await ui.click("任务");
  const pending = ui.click("提交当前提示词包");
  tick(); tick(); tick();
  await ui.settle();
  assert.equal(requests, 1);
  respond({ jobs: [{ jobId: "running", status: "running" }] });
  await ui.settle();
  assert(ui.button("取消"));
  finish({ job: { status: "succeeded" } });
  await ui.settle();
  respond({ jobs: [] });
  await pending;
});

test("retrieval and confirmed regeneration send different actions", async () => {
  const actions = [];
  const ui = await mockPanel({
    listJobs: async () => ({ jobs: [{ jobId: "j", target: { digest: "d", kind: "comfyui" }, remoteId: "p", status: "failed" }] }),
    retryJob: async (_, opts) => { actions.push([opts.recoverOnly, opts.regenerate]); return { job: {} }; },
  });
  await ui.click("任务");
  await ui.click("取回已有结果");
  await ui.click("重新生成");
  assert.deepEqual(actions, [[true, false]]);
  await ui.click("确认重新生成");
  assert.deepEqual(actions[1], [false, true]);
});
