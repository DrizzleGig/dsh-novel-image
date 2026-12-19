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

// Container checks only. Do not allocate a full decoded bitmap for an import.
function validPng(b) {
  if (b.length < 57 || !b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return false;
  if (b.readUInt32BE(8) !== 13 || b.toString("latin1", 12, 16) !== "IHDR" ||
      !b.readUInt32BE(16) || !b.readUInt32BE(20)) return false;
  let data = 0;
  for (let p = 33; p + 12 <= b.length;) {
    const length = b.readUInt32BE(p);
    const chunk = b.toString("latin1", p + 4, p + 8);
    p += 12 + length;
    if (p > b.length) return false;
    if (chunk === "IDAT") data += length;
    if (chunk === "IEND") return !length && data > 6 && p === b.length;
  }
  return false;
}

function validJpeg(b) {
  if (b.length < 25 || b.readUInt16BE(0) !== 0xffd8 || b.readUInt16BE(b.length - 2) !== 0xffd9) return false;
  let frame = false;
  for (let p = 2; p + 4 < b.length;) {
    if (b[p] !== 255) return false;
    while (b[p] === 255) p++;
    if (p + 3 >= b.length) return false;
    const marker = b[p++];
    const length = b.readUInt16BE(p);
    if (length < 2 || p + length >= b.length - 2) return false;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      frame = length >= 8 && b.readUInt16BE(p + 3) > 0 && b.readUInt16BE(p + 5) > 0;
    }
    if (marker === 0xda) return frame && length >= 6;
    p += length;
  }
  return false;
}

function validWebp(b) {
  if (b.length < 25 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WEBP" ||
      b.readUInt32LE(4) + 8 !== b.length) return false;
  let image = false;
  for (let p = 12; p < b.length;) {
    if (p + 8 > b.length) return false;
    const kind = b.toString("latin1", p, p + 4);
    const length = b.readUInt32LE(p + 4);
    p += 8;
    if (p + length + (length % 2) > b.length) return false;
    if (kind === "VP8 " && length > 10 && b.readUIntBE(p + 3, 3) === 0x9d012a &&
        (b.readUInt16LE(p + 6) & 16383) && (b.readUInt16LE(p + 8) & 16383)) image = true;
    if (kind === "VP8L" && length > 5 && b[p] === 47) image = true;
    if (kind === "ANMF" && length > 24) image = true;
    p += length + (length % 2);
  }
  return image;
}

function validGif(b) {
  if (b.length < 27 || !["GIF87a", "GIF89a"].includes(b.toString("latin1", 0, 6)) ||
      !b.readUInt16LE(6) || !b.readUInt16LE(8) || b.at(-1) !== 59) return false;
  const table = flags => (flags & 128) ? 6 << (flags & 7) : 0;
  let frame = false;
  for (let p = 13 + table(b[10]); p < b.length;) {
    const tag = b[p++];
    if (tag === 59) return frame && p === b.length;
    if (tag === 44) {
      if (p + 10 >= b.length || !b.readUInt16LE(p + 4) || !b.readUInt16LE(p + 6)) return false;
      p += 10 + table(b[p + 8]);
      if (!b[p]) return false;
      frame = true;
    } else if (tag === 33) p++;
    else return false;
    while (p < b.length && b[p]) p += b[p] + 1;
    p++;
  }
  return false;
}

export function assertImageBytes(buffer, mime = "") {
  const actual = validPng(buffer) ? "image/png" : validJpeg(buffer) ? "image/jpeg"
    : validGif(buffer) ? "image/gif" : validWebp(buffer) ? "image/webp" : "";
  if (!actual) throw new Error("图片结构不完整或无法识别，仅支持 PNG/JPEG/GIF/WebP");
  if (mime && actual !== mime.trim().toLowerCase()) throw new Error("图片内容与声明类型不符，实际为 " + actual);
  return actual;
}

export { MAX_IMAGE_BYTES };
