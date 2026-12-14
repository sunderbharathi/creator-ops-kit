const TIMING = /^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})\s*-->\s*(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})/;
const ms = (h, m, s, f) => ((+h * 60 + +m) * 60 + +s) * 1000 + +f;

export function checkSrt(source, { maxCps = 17, maxLine = 42, maxLines = 2 } = {}) {
  const found = [];
  const body = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  if (!body) return ['file has no cues'];
  let previousEnd = 0;
  body.split(/\n\s*\n/).forEach((block, i) => {
    const lines = block.split('\n').map((l) => l.trim());
    const at = lines.findIndex((l) => l.includes('-->'));
    const cue = `cue ${at > 0 ? lines[0] : i + 1}`;
    const t = lines[at]?.match(TIMING);
    if (!t) return found.push(`${cue}: missing or malformed timing line`);
    const start = ms(...t.slice(1, 5));
    const end = ms(...t.slice(5, 9));
    if (end <= start) found.push(`${cue}: end is not after start`);
    if (start < previousEnd) found.push(`${cue}: overlaps an earlier cue by ${previousEnd - start} ms`);
    previousEnd = Math.max(previousEnd, end);

    const text = lines.slice(at + 1).map((l) => l.replace(/<[^>]*>|\{[^}]*\}/g, '').trim()).filter(Boolean);
    if (!text.length) return found.push(`${cue}: empty`);
    if (text.length > maxLines) found.push(`${cue}: ${text.length} lines (limit ${maxLines})`);
    for (const l of text) if ([...l].length > maxLine) found.push(`${cue}: line is ${[...l].length} characters (limit ${maxLine})`);
    if (end > start) {
      const cps = [...text.join(' ')].length / ((end - start) / 1000);
      if (cps > maxCps) found.push(`${cue}: ${cps.toFixed(1)} characters per second (limit ${maxCps})`);
    }
  });
  return found;
}
