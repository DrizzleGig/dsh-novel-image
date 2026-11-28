import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const LOCALES = ["en.json", "zh-CN.json"];

test("locale metadata is valid JSON with title and description", async () => {
  for (const name of LOCALES) {
    const file = path.resolve("locale", name);
    const raw = await fs.readFile(file, "utf8");
    assert.equal(raw.charCodeAt(0), 0x7b, `${name} must start with { (no BOM/comma)`);
    const parsed = JSON.parse(raw);
    assert.equal(typeof parsed.meta?.title, "string", `${name} meta.title`);
    assert.equal(typeof parsed.meta?.description, "string", `${name} meta.description`);
    assert.ok(parsed.meta.title.trim().length > 0, `${name} meta.title non-empty`);
    assert.ok(parsed.meta.description.trim().length > 0, `${name} meta.description non-empty`);
  }
});
