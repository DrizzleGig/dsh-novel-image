import { createHash } from "node:crypto";
import { lstatSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fail } from "./errors.mjs";

export const DATA_DIR = ".dsh-novel-image";

/** @param {string} workspaceDir */
export function dataRoot(workspaceDir) {
  return path.join(path.resolve(workspaceDir), DATA_DIR);
}

/** @param {string} root @param {...string} parts */
export function resolveInside(root, ...parts) {
  const resolvedRoot = path.resolve(root);
  const target = path.resolve(resolvedRoot, ...parts);
  const relative = path.relative(resolvedRoot, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    fail("bad-path", `路径越界：${target}`);
  }
  // Refuse symlink/junction components under the data root: lexical checks
  // alone would let a link escape the plugin data directory.
  let current = resolvedRoot;
  for (const part of parts) {
    current = path.join(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) fail("bad-path", `路径包含符号链接，已拒绝：${current}`);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      break;
    }
  }
  return target;
}

/** @param {string} file */
export async function readJson(file, fallback = undefined) {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch (error) {
    if (error?.code === "ENOENT") return fallback;
    if (error instanceof SyntaxError) fail("bad-json", `JSON 解析失败：${file}`);
    throw error;
  }
}

/** @param {string} file @param {any} value */
export async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  const body = `${JSON.stringify(value, null, 2)}\n`;
  await fs.writeFile(temp, body, "utf8");
  await fs.rename(temp, file);
  return value;
}

/** @param {string} file @param {string} text */
export async function writeTextAtomic(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(temp, text, "utf8");
  await fs.rename(temp, file);
}

/** @param {string} text */
export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

/** @param {string} dir */
export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

/** @param {string} dir */
export async function listDirs(dir) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
}

const locks = new Map();

/**
 * Per-process serial lock. Cross-process safety still relies on atomic rename;
 * this only prevents interleaved read-modify-write inside one Host.
 * @template T
 * @param {string} key
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
export async function withLock(key, task) {
  const previous = locks.get(key) ?? Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => current);
  locks.set(key, tail);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (locks.get(key) === tail) locks.delete(key);
  }
}
