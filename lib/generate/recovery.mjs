import { setTimeout as delay } from "node:timers/promises";
import { fail } from "../core/errors.mjs";

// Recovery never calls submit or upload. The original remote id is enough.
export async function collectRemoteImages(adapter, remoteId, context) {
  context.phase = "history";
  for (let attempt = 0; attempt < 60; attempt++) {
    const status = await adapter.status(remoteId);
    if (status.status === "failed") fail("comfyui-failed", status.error ?? "ComfyUI 执行失败");
    if (status.status === "succeeded" && status.images?.length) {
      context.phase = "download";
      const outputs = [];
      for (const image of status.images) {
        const { data, mime } = await adapter.download(image);
        outputs.push({ data, mime, note: "job " + context.job.jobId + " · " + (image.filename || "comfyui") });
      }
      return outputs;
    }
    await delay(1000, undefined, { signal: context.signal });
  }
  fail("comfyui-timeout", "ComfyUI 轮询超时，远端可能仍在执行");
}

export function failureDetails(error, phase) {
  const knownFailure = error?.code === "comfyui-failed" || error?.statusCode === 429;
  return {
    errorCode: error?.code ?? "generate-failed",
    errorMessage: error instanceof Error ? error.message : String(error),
    failureStage: phase,
    needsReview: phase !== "preflight" && !knownFailure,
  };
}
