import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("./", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("manifest.json", root), "utf8"));
const samples = "Straße GRÖẞE für Köln | ¿Qué tal? ¡Mañana! | José, acción, €–";

function verified(item) {
  const blob = readFileSync(new URL(item.file, root));
  assert.equal(createHash("sha256").update(blob).digest("hex"), item.sha256, item.file);
  return blob;
}

for (const item of manifest.licenses) {
  assert.match(verified(item).toString("utf8"), /SIL Open Font License, Version 1\.1/);
}

for (const face of manifest.faces) {
  const font = verified(face);
  assert.equal(font.readUInt32BE(0), 0x00010000, face.file + " must be TrueType");
  const tables = new Map();
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const p = 12 + i * 16;
    tables.set(font.toString("ascii", p, p + 4), font.readUInt32BE(p + 8));
  }
  assert.ok(!tables.has("fvar"), face.file + " must be static");
  assert.equal(font.readUInt16BE(tables.get("OS/2") + 4), face.weight, face.file);
  const cmap = tables.get("cmap");
  const subtables = [];
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const p = cmap + 4 + i * 8;
    const platform = font.readUInt16BE(p);
    const encoding = font.readUInt16BE(p + 2);
    if (platform !== 0 && !(platform === 3 && [1, 10].includes(encoding))) continue;
    subtables.push(cmap + font.readUInt32BE(p + 4));
  }
  const contains = (offset, point) => {
    const format = font.readUInt16BE(offset);
    if (format === 12) {
      for (let i = 0; i < font.readUInt32BE(offset + 12); i++) {
        const p = offset + 16 + i * 12;
        const start = font.readUInt32BE(p);
        if (point >= start && point <= font.readUInt32BE(p + 4)) return font.readUInt32BE(p + 8) + point - start !== 0;
      }
    }
    if (format === 4 && point <= 0xffff) {
      const count = font.readUInt16BE(offset + 6) / 2;
      for (let i = 0; i < count; i++) {
        const end = font.readUInt16BE(offset + 14 + i * 2);
        const start = font.readUInt16BE(offset + 16 + count * 2 + i * 2);
        if (point < start || point > end) continue;
        const delta = font.readInt16BE(offset + 16 + count * 4 + i * 2);
        const range = offset + 16 + count * 6 + i * 2;
        const distance = font.readUInt16BE(range);
        if (!distance) return ((point + delta) & 0xffff) !== 0;
        const glyph = font.readUInt16BE(range + distance + 2 * (point - start));
        return glyph !== 0 && ((glyph + delta) & 0xffff) !== 0;
      }
    }
    return false;
  };
  for (const char of new Set(samples)) {
    assert.ok(subtables.some(table => contains(table, char.codePointAt(0))), face.file + " missing " + char);
  }
  console.log(face.file + " verified at " + face.weight);
}
