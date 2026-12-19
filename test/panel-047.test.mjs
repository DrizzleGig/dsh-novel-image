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
async function mount(remote) {
  let mod, Panel, cells, cursor;
  const window = { __ModuleLoader__: { load(value) { mod = value; } } };
  runInNewContext(await fs.readFile(new URL("../client.js", import.meta.url), "utf8"),
    { window, console, setTimeout() {}, setInterval() {}, clearInterval() {} });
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
