import { setTimeout as delay } from "node:timers/promises";
import { withLock } from "../core/storage.mjs";

const starts = new Map();
const systemClock = { now: () => performance.now(), delay };

// Lock the actual start, not the network response. Retries and different
// books in the same Host use the same provider clock.
export async function dispatch(key, interval, signal, validate, submit, clock = systemClock) {
  if (!interval) {
    await validate();
    signal.throwIfAborted();
    return submit();
  }
  const { pending } = await withLock("provider:" + key, async () => {
    signal.throwIfAborted();
    const last = starts.get(key);
    if (last) {
      const remaining = last.at + interval - clock.now();
      if (remaining > 0) await clock.delay(Math.ceil(remaining), undefined, { signal });
    }
    await validate();
    signal.throwIfAborted();
    const pending = submit();
    const stamp = { at: clock.now() };
    starts.set(key, stamp);
    setTimeout(() => {
      if (starts.get(key) === stamp) starts.delete(key);
    }, 60000).unref();
    return { pending };
  });
  return pending;
}
