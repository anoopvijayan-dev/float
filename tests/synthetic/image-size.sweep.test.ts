// A seeded sweep of imageSize (R79's build check reads the link card's size with it). The oracle is the
// generator: each case builds a JPEG or PNG header from parts whose size it chose, in a layout the
// parser has to walk (APPn, COM, DQT, DHT, DRI segments of random length, fill bytes, length-free
// markers, every SOFn), and the parser must give back that size. Random and truncated bytes must give a
// size or null, never throw or hang.
import { describe, expect, it } from 'vitest';
import { imageSize } from '../../scripts/build.ts';

const SEED = 7_901;
const CASES = 2_000;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const SOFS = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf];
// Segments with a length that may come before the frame header.
const SEGMENTS = [0xe0, 0xe1, 0xe2, 0xed, 0xee, 0xef, 0xfe, 0xdb, 0xc4, 0xdd, 0xcc, 0xc8];
const NO_LENGTH = [0x01, 0xd0, 0xd3, 0xd7];

function jpeg(r: () => number, width: number, height: number): number[] {
  const out = [0xff, 0xd8];
  const n = Math.floor(r() * 6);
  for (let k = 0; k < n; k++) {
    const pick = r();
    if (pick < 0.15) out.push(0xff); // a fill byte before the next marker
    else if (pick < 0.25) out.push(0xff, NO_LENGTH[Math.floor(r() * NO_LENGTH.length)]);
    else {
      const len = 2 + Math.floor(r() * 300);
      // Body bytes are random, and may look like markers: the parser must skip by length.
      const body = Array.from({ length: len - 2 }, () => (r() < 0.2 ? 0xff : Math.floor(r() * 256)));
      out.push(0xff, SEGMENTS[Math.floor(r() * SEGMENTS.length)], len >> 8, len & 0xff, ...body);
    }
  }
  const sof = SOFS[Math.floor(r() * SOFS.length)];
  out.push(0xff, sof, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1);
  out.push(0xff, 0xda, 0x00, 0x02, 0xff, 0xd9);
  return out;
}

function png(width: number, height: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, width);
  new DataView(b.buffer).setUint32(20, height);
  return b;
}

const side = (r: () => number) => {
  const pick = r();
  if (pick < 0.1) return [0, 1, 255, 256, 627, 628, 629, 1199, 1200, 1201, 65_535][Math.floor(r() * 11)];
  return 1 + Math.floor(r() * 65_535);
};

describe(`imageSize sweep (seed ${SEED}, ${CASES} cases each)`, () => {
  it('reads back the size of every generated JPEG, whatever comes before its frame header', () => {
    const r = rng(SEED);
    for (let c = 0; c < CASES; c++) {
      const width = side(r);
      const height = side(r);
      const bytes = jpeg(r, width, height);
      expect(imageSize(Uint8Array.from(bytes)), `case ${c}`).toEqual({ width, height });
    }
  });

  it('reads back the size of every generated PNG, up to 2^31 - 1', () => {
    const r = rng(SEED + 1);
    for (let c = 0; c < CASES; c++) {
      const width = r() < 0.5 ? side(r) : Math.floor(r() * 2_147_483_647);
      const height = r() < 0.5 ? side(r) : Math.floor(r() * 2_147_483_647);
      expect(imageSize(png(width, height)), `case ${c}`).toEqual({ width, height });
    }
  });

  it('never throws on random or truncated bytes, and gives a whole size or null', () => {
    const r = rng(SEED + 2);
    for (let c = 0; c < CASES; c++) {
      let bytes: Uint8Array;
      const pick = r();
      if (pick < 0.4) bytes = Uint8Array.from(jpeg(r, side(r), side(r))).slice(0, Math.floor(r() * 400));
      else if (pick < 0.5) bytes = png(side(r), side(r)).slice(0, Math.floor(r() * 33));
      else {
        bytes = Uint8Array.from({ length: Math.floor(r() * 600) }, () => (r() < 0.3 ? 0xff : Math.floor(r() * 256)));
        if (r() < 0.6 && bytes.length >= 2) bytes.set([0xff, 0xd8]);
      }
      const size = imageSize(bytes);
      if (size !== null) {
        expect(Number.isInteger(size.width) && size.width >= 0, `case ${c}`).toBe(true);
        expect(Number.isInteger(size.height) && size.height >= 0, `case ${c}`).toBe(true);
      }
    }
  });
});
