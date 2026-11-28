const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/**
 * Read a response body with a hard byte cap. Checks Content-Length first, then
 * streams when available; falls back to arrayBuffer for simple/mock responses.
 * @param {Response} response
 * @param {number} max
 */
export async function readLimited(response, max = MAX_IMAGE_BYTES) {
  const declared = Number(response.headers?.get?.("content-length") ?? 0);
  if (declared > max) throw new Error(`图片响应超过 ${max} 字节上限`);
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel().catch(() => {});
        throw new Error(`图片响应超过 ${max} 字节上限`);
      }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > max) throw new Error(`图片响应超过 ${max} 字节上限`);
  return buffer;
}

/** @param {Buffer} buffer @param {string} mime */
export function assertImageBytes(buffer, mime) {
  const png = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const jpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const gif = buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "GIF8";
  const webp = buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (!png && !jpeg && !gif && !webp) throw new Error(`图片内容不是 PNG/JPEG/GIF/WebP（声明 ${mime || "unknown"}）`);
  return true;
}

export { MAX_IMAGE_BYTES };
