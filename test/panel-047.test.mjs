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

test("Web host envelopes show works, prompts and real failures", async () => {
  const wrapped = value => async () => ({ ok: true, value });
  const ui = await mockPanel({
    status: wrapped({ version: "host-version", works: [{ workId: "book", title: "渡口" }] }),
    getCanon: wrapped({ workId: "book", revision: 1, characters: [], scenes: [] }),
    compile: wrapped({ workId: "book", packId: "p", input: { canonRevision: 1 }, output: { positive: "wrapped-prompt" } }),
    exportPack: wrapped({ content: "wrapped-paste" }),
    submitJob: async () => ({ ok: false, error: { message: "模拟提交被拒绝" } }),
  });
  const shown = text => ui.render().some(n => n.children.includes(text));
  assert.ok(shown("host-version"));
  await ui.click("提示词");
  await ui.click("编译提示词包");
  assert.ok(shown("wrapped-prompt") && shown("wrapped-paste"));
  await ui.click("任务");
  await ui.click("提交当前提示词包");
  assert.ok(shown("模拟提交被拒绝"));
});

test("changing a prompt choice prevents copying or sending the previous pack", async () => {
  const ui = await mockPanel();
  for (const [from, to] of [["qidian", "fanqie"], ["natural-zh", "sd-tags"], ["cover", "portrait"]]) {
    await ui.click("提示词");
    await ui.click("编译提示词包");
    assert.ok(ui.button("复制主提示词"));
    edit(ui, "value", from, to);
    assert.equal(ui.button("复制主提示词"), undefined);
    await ui.click("任务");
    assert.ok(ui.button("先编译提示词包").disabled);
  }
});

test("a late compile cannot re-enable the wrong tool or lose the selected character and chapter", async () => {
  let finish, captured;
  const ui = await mockPanel({
    getCanon: async () => ({ workId: "book", revision: 1, maxChapterIndex: 3,
      characters: ["A", "B"].map(characterId => ({ characterId, name: characterId, anchors: [] })) }),
    compile: async (_, options) => {
      captured = options;
      return new Promise(resolve => { finish = resolve; });
    },
  });
  await ui.click("为此人做立绘");
  const actor = ui.render().find(n => n.tag === "label" && n.children.includes("画面主角"));
  actor.children.find(n => n.tag === "select").props.onChange({ target: { value: "B" } });
  edit(ui, "placeholder", "3", "2");
  const pending = ui.click("编译提示词包");
  edit(ui, "value", "natural-zh", "sd-tags");
  finish({ workId: "book", packId: "old", input: { canonRevision: 1, characterIds: ["B"] }, output: { positive: "old" } });
  await pending;
  assert.equal(captured.task, "portrait");
  assert.equal(captured.chapterIndex, 2);
  assert.deepEqual([...captured.characterIds], ["B"]);
  assert.equal(ui.button("复制主提示词"), undefined);
  await ui.click("任务");
  assert.ok(ui.button("先编译提示词包").disabled);
});

test("batch imports preserve role and note, and rejected Web replies are not counted", async () => {
  const seen = [];
  const ui = await mockPanel({
    importAsset: async (_, opts) => {
      seen.push(opts);
      return seen.length === 1 ? { ok: true, value: {} } : { ok: false, error: { message: "格式无效" } };
    },
  }, { FileReader: class { readAsDataURL() { this.result = "data:image/png;base64,YQ=="; this.onload(); } } });
  await ui.click("资产");
  edit(ui, "placeholder", "来源/许可备注（可空）", "合成测试");
  edit(ui, "value", "face", "outfit");
  const input = ui.render().find(n => n.props?.multiple);
  await input.props.onChange({ target: { files: [{ type: "image/png" }, { type: "image/png" }] } });
  await ui.settle();
  assert.equal(seen.length, 2);
  assert.ok(seen.every(asset => asset.kind === "outfit" && asset.note === "合成测试"));
  assert.ok(ui.render().some(n => n.props?.role === "alert" && n.children.join("").includes("1/2 张。格式无效")));
});

test("a short text without detected names can be repaired in place", async () => {
  const requests = [];
  const ui = await mockPanel({
    extractCanon: async (_, opts) => {
      requests.push(opts);
      return { workId: opts.workId, revision: 2, characters: [{ characterId: "a", name: "陆宁", anchors: [] }] };
    },
  });
  assert.ok(ui.button("补充并抽取").disabled);
  edit(ui, "aria-label", "补充角色名", "陆宁，陆宁");
  await ui.click("补充并抽取");
  assert.deepEqual(JSON.parse(JSON.stringify(requests)), [{ workId: "book", expectedRevision: 1, characterNames: ["陆宁"] }]);
  assert.ok(ui.button("为此人做立绘"));
});

test("only legal author decisions are offered, with explicit unlock and reopen", async () => {
  const decisions = [];
  const canon = (status) => ({ workId: "book", revision: decisions.length + 1, maxChapterIndex: 1,
    characters: [{ name: "沈砚", characterId: "c", anchors: [{ anchorId: "a", value: "青灰", kind: "color", status }] }] });
  const ui = await mockPanel({
    getCanon: async () => canon("draft"),
    updateAnchor: async (_, { patch }) => { decisions.push(patch); return { canon: canon(patch.status) }; },
  });
  assert.equal(ui.button("锁定"), undefined);
  await ui.click("确认");
  await ui.click("锁定");
  assert.equal(ui.button("否决"), undefined);
  await ui.click("解锁");
  await ui.click("否决");
  await ui.click("恢复为草稿");
  assert.deepEqual(JSON.parse(JSON.stringify(decisions)), [
    { status: "confirmed" }, { status: "locked" }, { status: "confirmed", unlock: true },
    { status: "rejected" }, { status: "draft", reopen: true },
  ]);
});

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
    await ui.click("保存连接");
  }
  await ui.click("编辑所选连接");
  edit(ui, "placeholder", "本地 ComfyUI", "第二台");
  await ui.click("保存连接");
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
