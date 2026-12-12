import axios from "axios";
import { getBaseUrl } from "../utils/CommonHelper";
const CHUNK = 2 * 1024 * 1024;
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}` });
const url = async (path) => `${await getBaseUrl()}forms-documents${path}`;
export const formsDocumentRequest = async (method, path = "", data, options = {}) => (await axios({ method, url: await url(path), data, ...options, headers: { ...headers(), ...options.headers } })).data;
export function formsDocumentError(error) {
  let body = error?.response?.data;
  if (body instanceof ArrayBuffer && body.byteLength < 8192) { try { body = JSON.parse(new TextDecoder().decode(body)); } catch { /* Use the common failure below. */ } }
  return typeof body?.code === "string" && body.code.startsWith("FD_") ? body.code : typeof error?.code === "string" && error.code.startsWith("FD_") ? error.code : "FD_STORAGE";
}
export async function uploadDocumentFile(file, slot, { documentId = null, signal, onProgress } = {}) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  let signature = ""; for (const byte of bytes) signature += String.fromCharCode(byte);
  const session = await formsDocumentRequest("POST", "/upload-session", { fileName: file.name, mimeType: file.type, fileSize: file.size, signatureBase64: window.btoa(signature), slot, documentId }, { signal });
  if (!session.success || !session.uploadId || session.chunkBytes !== CHUNK) throw Object.assign(new Error(), { code: "FD_UPLOAD" });
  let offset = 0;
  while (offset < file.size) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const end = Math.min(offset + CHUNK, file.size), chunk = file.slice(offset, end);
    let response;
    // A repeated chunk is safe: the server queries Drive's accepted offset first.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await formsDocumentRequest("PUT", "/upload-chunk", chunk, { signal, headers: { "Content-Type": "application/octet-stream", "Content-Range": `bytes ${offset}-${end - 1}/${file.size}`, "X-Forms-Upload-Id": session.uploadId },
          onUploadProgress: (event) => onProgress?.(Math.min(file.size, offset + Math.min(Number(event.loaded || 0), chunk.size)), file.size) });
        break;
      } catch (error) { if (signal?.aborted || (error.response?.status && error.response.status < 500) || attempt) throw error; }
    }
    const next = Number(response?.nextOffset);
    if (!response?.success || !Number.isSafeInteger(next) || next <= offset || next > file.size || Boolean(response.completed) !== (next === file.size)) throw Object.assign(new Error(), { code: "FD_UPLOAD" });
    offset = next; onProgress?.(offset, file.size);
  }
  return session.uploadId;
}
export async function documentBlob(document, mode, { signal, onProgress } = {}) {
  const file = mode === "download" ? document.original : document.preview || document.original;
  if (!file || !Number.isSafeInteger(file.fileSize) || file.fileSize <= 0 || file.fileSize > 20 * 1024 * 1024 || !["view", "download"].includes(mode)) throw Object.assign(new Error(), { code: "FD_FILE" });
  const parts = []; let loaded = 0;
  for (let start = 0; start < file.fileSize; start += CHUNK) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const end = Math.min(start + CHUNK - 1, file.fileSize - 1);
    const result = await axios.get(await url(`/${document._id}/${mode === "download" ? "download" : "content"}-chunk`), { headers: headers(), params: { start: String(start), end: String(end), revision: String(document.revision || 0) }, signal, responseType: "arraybuffer" });
    if (result.status !== 206 || result.data?.byteLength !== end - start + 1 || result.headers?.["content-range"] !== `bytes ${start}-${end}/${file.fileSize}`) throw Object.assign(new Error(), { code: "FD_STORAGE" });
    parts.push(result.data); loaded += result.data.byteLength; onProgress?.(loaded, file.fileSize);
  }
  return new Blob(parts, { type: file.mimeType });
}
export function saveDocumentBlob(blob, fileName) {
  const href = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = href; anchor.download = [...String(fileName || "document")].filter((char) => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127).join("").replace(/[\\/:*?"<>|]/g, "_"); document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
