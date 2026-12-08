// Rewrites a single-line TTF so each open contour runs forward then back over
// itself. TrueType closes every contour; retraced, the closing segment is zero-length.
import { readFileSync, writeFileSync } from 'node:fs';

const [src, out] = process.argv.slice(2);
const buf = readFileSync(src);
const numTables = buf.readUInt16BE(4);
const tables = {};
for (let i = 0; i < numTables; i++) {
    const p = 12 + i * 16;
    const tag = buf.toString('latin1', p, p + 4);
    tables[tag] = { tag, offset: buf.readUInt32BE(p + 8), length: buf.readUInt32BE(p + 12) };
}
const slice = (t) => buf.subarray(tables[t].offset, tables[t].offset + tables[t].length);

const head = Buffer.from(slice('head'));
const maxp = Buffer.from(slice('maxp'));
const numGlyphs = maxp.readUInt16BE(4);
const longLoca = head.readInt16BE(50) === 1;
const loca = slice('loca');
const glyf = slice('glyf');
const locaAt = (i) => (longLoca ? loca.readUInt32BE(i * 4) : loca.readUInt16BE(i * 2) * 2);

function parseSimple(g, nc) {
    let p = 10;
    const ends = [];
    for (let i = 0; i < nc; i++, p += 2) ends.push(g.readUInt16BE(p));
    const n = ends[nc - 1] + 1;
    p += 2 + g.readUInt16BE(p);
    const flags = [];
    while (flags.length < n) {
        const f = g[p++];
        flags.push(f);
        if (f & 8) for (let r = g[p++]; r > 0; r--) flags.push(f);
    }
    const read = (short, same) => {
        const vals = [];
        let v = 0;
        for (const f of flags) {
            if (f & short) { const d = g[p++]; v += f & same ? d : -d; }
            else if (!(f & same)) { v += g.readInt16BE(p); p += 2; }
            vals.push(v);
        }
        return vals;
    };
    const xs = read(2, 16), ys = read(4, 32);
    const contours = [];
    let start = 0;
    for (const e of ends) {
        const pts = [];
        for (let i = start; i <= e; i++) pts.push({ x: xs[i], y: ys[i], on: flags[i] & 1 });
        contours.push(pts);
        start = e + 1;
    }
    return contours;
}

function encodeSimple(contours, bbox) {
    const pts = contours.flat();
    const parts = [];
    const h = Buffer.alloc(10);
    h.writeInt16BE(contours.length, 0);
    bbox.forEach((v, i) => h.writeInt16BE(v, 2 + i * 2));
    parts.push(h);
    const ends = Buffer.alloc(contours.length * 2 + 2);
    let acc = -1;
    contours.forEach((c, i) => { acc += c.length; ends.writeUInt16BE(acc, i * 2); });
    parts.push(ends); // trailing uint16 = instructionLength 0
    parts.push(Buffer.from(pts.map((q) => (q.on ? 1 : 0))));
    const coords = (key) => {
        const b = Buffer.alloc(pts.length * 2);
        let prev = 0;
        pts.forEach((q, i) => { b.writeInt16BE(q[key] - prev, i * 2); prev = q[key]; });
        return b;
    };
    parts.push(coords('x'), coords('y'));
    let g = Buffer.concat(parts);
    if (g.length % 4) g = Buffer.concat([g, Buffer.alloc(4 - (g.length % 4))]);
    return g;
}

const stats = { retraced: 0, closed: 0, offStart: 0 };
let maxPoints = 0, maxContours = 0;
const glyphs = [];
for (let i = 0; i < numGlyphs; i++) {
    const g = glyf.subarray(locaAt(i), locaAt(i + 1));
    if (!g.length) { glyphs.push(Buffer.alloc(0)); continue; }
    const nc = g.readInt16BE(0);
    if (nc <= 0) { // composite or empty: unchanged, padded
        let c = Buffer.from(g);
        if (c.length % 4) c = Buffer.concat([c, Buffer.alloc(4 - (c.length % 4))]);
        glyphs.push(c);
        continue;
    }
    const bbox = [0, 1, 2, 3].map((k) => g.readInt16BE(2 + k * 2));
    const contours = parseSimple(g, nc).map((pts) => {
        const a = pts[0], z = pts[pts.length - 1];
        if (pts.length < 2 || (a.x === z.x && a.y === z.y)) { stats.closed++; return pts; }
        if (!a.on || !z.on) stats.offStart++;
        stats.retraced++;
        return [...pts, ...pts.slice(1, -1).reverse()];
    });
    maxPoints = Math.max(maxPoints, contours.flat().length);
    maxContours = Math.max(maxContours, contours.length);
    glyphs.push(encodeSimple(contours, bbox));
}

const newLoca = Buffer.alloc((numGlyphs + 1) * 4);
let off = 0;
glyphs.forEach((g, i) => { newLoca.writeUInt32BE(off, i * 4); off += g.length; });
newLoca.writeUInt32BE(off, numGlyphs * 4);
const newGlyf = Buffer.concat(glyphs);

head.writeInt16BE(1, 50);
head.writeUInt32BE(0, 8);
if (maxp.readUInt32BE(0) === 0x00010000) {
    maxp.writeUInt16BE(Math.max(maxp.readUInt16BE(6), maxPoints), 6);
    maxp.writeUInt16BE(Math.max(maxp.readUInt16BE(8), maxContours), 8);
}

const replaced = { glyf: newGlyf, loca: newLoca, head, maxp };
const tags = Object.keys(tables).sort();
const data = tags.map((t) => replaced[t] || slice(t));
const checksum = (b) => {
    const p = b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b;
    let s = 0;
    for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0;
    return s;
};
const header = Buffer.alloc(12 + tags.length * 16);
buf.copy(header, 0, 0, 12);
let offset = header.length;
const bodies = [];
tags.forEach((t, i) => {
    const d = data[i];
    const p = 12 + i * 16;
    header.write(t, p, 'latin1');
    header.writeUInt32BE(checksum(d), p + 4);
    header.writeUInt32BE(offset, p + 8);
    header.writeUInt32BE(d.length, p + 12);
    const padded = d.length % 4 ? Buffer.concat([d, Buffer.alloc(4 - (d.length % 4))]) : d;
    bodies.push(padded);
    offset += padded.length;
});
const font = Buffer.concat([header, ...bodies]);
const headOffset = header.readUInt32BE(12 + tags.indexOf('head') * 16 + 8);
font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headOffset + 8);
writeFileSync(out, font);
console.log({ numGlyphs, ...stats, maxPoints, maxContours, bytes: font.length });
