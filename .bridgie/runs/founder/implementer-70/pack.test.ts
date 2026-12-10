// Packing a save's body (pack.ts, R73): deflate-raw in URL-safe base64, read back exactly, and refused
// whole when it is not that, is not UTF-8, or unpacks past its limit.
import { deflateSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { MAX_BODY_LENGTH, fromBase64Url, packBody, toBase64Url, unpackBody } from '../../src/save/pack.ts';

const utf8 = (text: string) => new TextEncoder().encode(text).length;
// Text deflate cannot shrink much: more packed bytes than one step of the inflater (4,096) holds.
function noisy(length: number): string {
  let a = 12345;
  let out = '';
  for (let i = 0; i < length; i++) {
    a = (Math.imul(a, 1103515245) + 12345) >>> 0;
    out += String.fromCharCode(33 + (a >>> 24) % 90);
  }
  return out;
}

describe('URL-safe base64', () => {
  it('writes every byte with - and _ for + and /, and no padding, and reads it back', () => {
    const all = Uint8Array.from({ length: 256 }, (_, i) => i);
    for (let n = 0; n <= 6; n++) {
      const bytes = all.subarray(250 - n, 250);
      expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
    }
    const text = toBase64Url(all);
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(text).toContain('-');
    expect(text).toContain('_');
    expect(fromBase64Url(text)).toEqual(all);
    expect(toBase64Url(new Uint8Array([0xfb, 0xff]))).toBe('-_8');
    expect(toBase64Url(new Uint8Array(0))).toBe('');
    // Longer than one 32 KB step of the encoder.
    const long = Uint8Array.from({ length: 0x8000 * 2 + 7 }, (_, i) => (i * 31) & 0xff);
    expect(fromBase64Url(toBase64Url(long))).toEqual(long);
  });

  it('refuses text that is not it', () => {
    expect(fromBase64Url('ab+c')).toBeNull();
    expect(fromBase64Url('ab/c')).toBeNull();
    expect(fromBase64Url('abc=')).toBeNull();
    expect(fromBase64Url('abcde')).toBeNull();
    expect(fromBase64Url('a')).toBeNull();
    expect(fromBase64Url('ab c')).toBeNull();
    expect(fromBase64Url('')).toEqual(new Uint8Array(0));
    expect(fromBase64Url('-_8')).toEqual(new Uint8Array([0xfb, 0xff]));
  });
});

describe('packBody and unpackBody', () => {
  it('give back exactly the text packed, any length, in UTF-8', () => {
    for (const text of ['', '{}', '{"companyName":"Café £1,240.00 — ✓"}', 'x'.repeat(100_000), noisy(20_000)]) {
      const packed = packBody(text);
      expect(packed).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(unpackBody(packed)).toBe(text);
    }
    // Repetitive JSON, as a save is, packs small.
    const json = JSON.stringify(Array.from({ length: 2_000 }, (_, i) => ({ account: `merchant:m${i % 8}:unsettled`, amount: i })));
    expect(packBody(json).length * 5).toBeLessThan(json.length);
  });

  it('unpacks up to the limit and not a byte past it', () => {
    for (const text of ['{"a":"é"}', noisy(9_000)]) {
      const packed = packBody(text);
      const bytes = utf8(text);
      expect(unpackBody(packed, bytes)).toBe(text);
      expect(unpackBody(packed, bytes + 1)).toBe(text);
      expect(unpackBody(packed, bytes - 1)).toBeNull();
    }
    expect(MAX_BODY_LENGTH).toBe(16 * 1024 * 1024);
  });

  it('stops a small body that would unpack past MAX_BODY_LENGTH, without unpacking it all', () => {
    const bomb = toBase64Url(deflateSync(new Uint8Array(MAX_BODY_LENGTH + 1).fill(0x20), { level: 9 }));
    expect(bomb.length).toBeLessThan(40_000);
    expect(unpackBody(bomb)).toBeNull();
    const exact = toBase64Url(deflateSync(new Uint8Array(MAX_BODY_LENGTH).fill(0x20), { level: 9 }));
    expect(unpackBody(exact)?.length).toBe(MAX_BODY_LENGTH);
  });

  it('refuses what is not a packed body', () => {
    const packed = packBody(noisy(9_000));
    for (const bad of ['', 'A', 'AAAAAAAA', '{"a":1}', packed.slice(0, packed.length >> 1), packed.slice(0, -4), `${packed}+`]) expect(unpackBody(bad)).toBeNull();
    // Deflate data that is not UTF-8 text.
    expect(unpackBody(toBase64Url(deflateSync(new Uint8Array([0x7b, 0xff, 0xfe, 0x7d]))))).toBeNull();
    expect(unpackBody(toBase64Url(deflateSync(new Uint8Array([0x7b, 0x7d]))))).toBe('{}');
  });
});
