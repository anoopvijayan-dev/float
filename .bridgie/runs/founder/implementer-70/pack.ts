// Packing a save's body (R73; design: Data changes). From format 2 on, the stored body is the game
// state's JSON compressed with deflate-raw and written as URL-safe base64. Compaction (compact.ts)
// keeps what a save holds from growing with the days played; packing keeps the detail it must hold
// (every payment inside its chargeback window, every chargeback, the day's folded totals) small
// however many merchants the player takes on: the JSON repeats the same keys and account names for
// every record, which deflate stores once. Format 1 bodies are plain JSON and are read as they are.
//
// It is synchronous, so a save still goes to storage in the one step a page being hidden allows
// (R65). What is read back is untrusted: unpacking stops at MAX_BODY_LENGTH bytes, so a short packed
// body cannot unpack into a huge one, and text that is not whole UTF-8 is refused.

import { Inflate, deflateSync } from 'fflate';

/** The most a packed body may unpack to, in bytes of UTF-8 JSON. */
export const MAX_BODY_LENGTH = 16 * 1024 * 1024;
/** Bytes of packed body fed to the inflater at a time. */
const STEP = 4096;

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** The bytes of URL-safe base64 without padding, or null when it is not that. */
export function fromBase64Url(text: string): Uint8Array | null {
  // A length of 1 more than a multiple of 4 is never whole base64.
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
  let binary: string;
  try {
    binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** The stored form of a body: `json` deflated, in URL-safe base64. */
export function packBody(json: string): string {
  return toBase64Url(deflateSync(new TextEncoder().encode(json), { level: 9 }));
}

/** The JSON a packed body holds, or null when it is not one or unpacks past `limit` bytes. Never throws. */
export function unpackBody(packed: string, limit: number = MAX_BODY_LENGTH): string | null {
  const bytes = fromBase64Url(packed);
  if (bytes === null) return null;
  // Fed a little at a time, so the work done never runs far past the limit: deflate packs at most
  // about 1,032 bytes into one, so one step unpacks at most about 4 MB.
  const chunks: Uint8Array[] = [];
  let size = 0;
  let ended = false;
  const inflater = new Inflate((chunk, final) => {
    size += chunk.length;
    if (size <= limit) chunks.push(chunk);
    ended = final;
  });
  try {
    for (let at = 0; at < bytes.length && size <= limit; at += STEP) {
      const end = Math.min(at + STEP, bytes.length);
      inflater.push(bytes.subarray(at, end), end === bytes.length);
    }
  } catch {
    return null;
  }
  if (size > limit || !ended) return null;
  const json = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    json.set(chunk, at);
    at += chunk.length;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(json);
  } catch {
    return null;
  }
}
