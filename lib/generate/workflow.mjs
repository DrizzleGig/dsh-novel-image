/**
 * ComfyUI workflow binding helpers. Templates live outside the core; this module
 * only performs deterministic placeholder replacement and shape validation.
 */

const PLACEHOLDER = /\{\{([a-zA-Z0-9_]+)\}\}/g;

/**
 * Recursively replace {{key}} placeholders in strings. Missing bindings throw,
 * so a half-filled workflow never reaches ComfyUI.
 * @param {any} template
 * @param {Record<string, string | number | null | undefined>} bindings
 */
export function bindWorkflow(template, bindings, onBinding = undefined) {
  if (!template || typeof template !== "object") throw new Error("workflow 必须是 JSON 对象");
  const missing = [];
  const walk = (value) => {
    if (typeof value === "string") {
      const exact = value.match(/^\{\{([a-zA-Z0-9_]+)\}\}$/);
      if (exact) {
        const key = exact[1];
        onBinding?.(key);
        if (bindings[key] === undefined || bindings[key] === null) {
          missing.push(key);
          return "";
        }
        return bindings[key];
      }
      return value.replace(PLACEHOLDER, (_match, key) => {
        onBinding?.(key);
        if (bindings[key] === undefined || bindings[key] === null) {
          missing.push(key);
          return "";
        }
        return String(bindings[key]);
      });
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") {
      const output = {};
      for (const [key, child] of Object.entries(value)) output[key] = walk(child);
      return output;
    }
    return value;
  };
  const bound = walk(template);
  if (missing.length) throw new Error(`workflow 缺少绑定：${[...new Set(missing)].join(", ")}`);
  return bound;
}

/** @param {any} workflow */
export function validateWorkflow(workflow) {
  if (!workflow || typeof workflow !== "object" || Array.isArray(workflow)) throw new Error("workflow 必须是节点对象");
  const nodes = Object.values(workflow);
  if (!nodes.length) throw new Error("workflow 没有节点");
  for (const node of nodes) {
    if (!node || typeof node !== "object") throw new Error("workflow 节点必须是对象");
    if (typeof node.class_type !== "string" && typeof node.type !== "string") {
      throw new Error("workflow 节点缺少 class_type/type");
    }
  }
  return workflow;
}

/** @param {string} endpoint */
export function assertComfyEndpoint(endpoint) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error("ComfyUI endpoint 不是合法 URL");
  }
  const host = url.hostname;
  const local = host === "127.0.0.1" || host === "localhost" || host === "::1";
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("ComfyUI endpoint 只允许 http/https");
  if (!local && url.protocol !== "https:") throw new Error("非 localhost 的 ComfyUI endpoint 必须使用 https");
  return url.toString().replace(/\/+$/, "");
}
