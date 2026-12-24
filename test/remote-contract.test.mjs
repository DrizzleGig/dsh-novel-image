import assert from "node:assert/strict";
import test from "node:test";
import { DESCRIPTORS } from "../lib/remote-contract.js";

test("remote contract has unique ids and the expected panel methods", () => {
  const ids = DESCRIPTORS.map((descriptor) => descriptor.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id.startsWith("dsh-novel-image#imagePanel/")));
  const methods = DESCRIPTORS.map((descriptor) => descriptor.method);
  for (const expected of [
    "status",
    "importText",
    "getWork",
    "chapterMap", "reviewIdentity", "storyboard", "openPack", "versions",
    "extractCanon",
    "getCanon",
    "updateAnchor",
    "compile",
    "exportPack",
    "importDraft",
    "critiqueDraft",
    "reviseDraft",
    "listAssets",
    "importAsset",
    "setAssetReference",
    "getAssetImage",
    "listCritiques",
    "compareCritiques",
    "analyzeStyle",
    "listStyles",
    "searchReferences",
    "coverPlan",
    "addVariant",
    "removeVariant",
    "listProviders",
    "saveProvider",
    "submitJob",
    "getJob",
    "listJobs",
    "cancelJob",
    "incrementalPlan",
    "applyIncremental",
    "saveWorkflow",
    "listWorkflows",
    "listProfiles",
    "platformPresets",
  ]) {
    assert.ok(methods.includes(expected), `missing ${expected}`);
  }
  for (const descriptor of DESCRIPTORS) {
    assert.equal(descriptor.namespace, "imagePanel");
    assert.equal(descriptor.service, "imagePanel");
    assert.equal(descriptor.parameters[0].name, "sessionId");
  }
});
