// How a save's body is packed for storage (R73; owner's decision D40). From format 3 the body of a
// stored save is the game state's JSON compressed with deflate-raw and written as URL-safe base64, so
// a save of 180 business days with a full book of merchants stays well under 512 KB as the exact
// string written to storage. Saving goes through synchronous localStorage (slots.ts), so the
// compressor is synchronous too: fflate, bundled with the game. It is plain JavaScript, so every
// browser that runs the game can compress and there is no uncompressed fallback to size. Save codes
// (code.ts) use the same deflate-raw and base64.
//
// A packed body is untrusted when read back (R67): it is unpacked with a hard limit on its size,
// stopped as soon as it passes the limit, so a small stored save cannot unpack into a huge one.

import { Inflate, deflateSync } from 'fflate';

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

/** The deflate-raw compression of `bytes`. */
export const deflateRaw = (bytes: Uint8Array): Uint8Array => deflateSync(bytes, { level: 9 });

type Inflated = { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly reason: 'too long' | 'damaged' };

class TooLong extends Error {}

/** Unpacks deflate-raw data, stopping as soon as the output passes `limit` bytes. Never throws. */
export function inflateRaw(bytes: Uint8Array, limit: number): Inflated {
  // No bytes is no deflate stream (fflate would report it ended, with nothing in it).
  if (bytes.length === 0) return { ok: false, reason: 'damaged' };
  const chunks: Uint8Array[] = [];
  let size = 0;
  let ended = false;
  const inflater = new Inflate((chunk, final) => {
    size += chunk.length;
    if (size > limit) throw new TooLong();
    chunks.push(chunk);
    if (final) ended = true;
  });
  try {
    inflater.push(bytes, true);
  } catch (error) {
    return { ok: false, reason: error instanceof TooLong ? 'too long' : 'damaged' };
  }
  // Data cut short ends without a final block.
  if (!ended) return { ok: false, reason: 'damaged' };
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return { ok: true, bytes: out };
}

/** The stored form of a save body: its JSON, compressed and written as URL-safe base64. */
export const packBody = (json: string): string => toBase64Url(deflateRaw(new TextEncoder().encode(json)));

/** The JSON a packed body holds, or null when it is not a packed body or unpacks past `limit` bytes. Never throws. */
export function unpackBody(packed: string, limit: number): string | null {
  const bytes = fromBase64Url(packed);
  if (bytes === null) return null;
  const inflated = inflateRaw(bytes, limit);
  if (!inflated.ok) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(inflated.bytes);
  } catch {
    return null;
  }
}
