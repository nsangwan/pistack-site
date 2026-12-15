import type { Buffer } from "node:buffer";
import { crc32 } from "node:zlib";
import { expect } from "vitest";

// This generator uses ZIP STORE with no comments, extra fields or data descriptors.
export function readParts(zip: Buffer) {
  expect(zip.subarray(0, 4).toString()).toBe("PK\x03\x04");
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  let pos = zip.readUInt32LE(end + 16);
  const parts = new Map<string, string>();
  while (pos < end) {
    expect(zip.readUInt32LE(pos)).toBe(0x02014b50);
    const offset = zip.readUInt32LE(pos + 42);
    expect(zip.readUInt32LE(offset)).toBe(0x04034b50);
    expect(zip.readUInt16LE(offset + 8)).toBe(0);
    const length = zip.readUInt16LE(pos + 28);
    const name = zip.toString("utf8", pos + 46, pos + 46 + length);
    const start = offset + 30 + length;
    const data = zip.subarray(start, start + zip.readUInt32LE(pos + 24));
    expect(crc32(data), name).toBe(zip.readUInt32LE(pos + 16));
    parts.set(name, data.toString());
    pos += 46 + length;
  }
  expect(pos).toBe(end);
  expect(parts.size).toBe(zip.readUInt16LE(end + 10));
  return parts;
}
