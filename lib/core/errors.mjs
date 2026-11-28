/** Stable error shape shared by Host tools and the service layer. */
export class ImageError extends Error {
  /** @param {string} code @param {string} message @param {any} [details] */
  constructor(code, message, details = undefined) {
    super(message);
    this.name = "ImageError";
    this.code = code;
    this.details = details;
  }
}

/** @param {string} code @param {string} message @param {any} [details] */
export function fail(code, message, details) {
  throw new ImageError(code, message, details);
}

/** @param {unknown} error */
export function asImageError(error) {
  if (error instanceof ImageError) return error;
  const message = error instanceof Error ? error.message : String(error);
  return new ImageError("image-failed", message);
}
