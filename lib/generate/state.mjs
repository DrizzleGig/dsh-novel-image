const TRANSITIONS = Object.freeze({
  queued: ["submitting", "cancelled"],
  submitting: ["running", "failed", "unknown", "cancelled", "stopped-local"],
  running: ["succeeded", "failed", "cancelled", "cancel-requested", "reconciling"],
  "cancel-requested": ["cancelled", "stopped-local", "failed", "reconciling"],
  unknown: ["reconciling", "failed"],
  reconciling: ["running", "failed", "unknown", "stopped-local"],
  succeeded: [],
  failed: ["reconciling"],
  cancelled: [],
  "stopped-local": ["reconciling"],
});

/** @param {string} from @param {string} to */
export function canTransition(from, to) {
  return (TRANSITIONS[from] ?? []).includes(to);
}

/** @param {string} from @param {string} to */
export function assertTransition(from, to) {
  if (!canTransition(from, to)) throw new Error(`非法任务状态转换：${from} → ${to}`);
  return to;
}

export function isTerminal(status) {
  return ["succeeded", "failed", "cancelled", "stopped-local"].includes(status);
}

export { TRANSITIONS };
