import { randomBytes } from "node:crypto";

/**
 * Short, collision-resistant id with a readable prefix.
 * @param {string} prefix
 */
export function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${randomBytes(4).toString("hex")}`;
}
