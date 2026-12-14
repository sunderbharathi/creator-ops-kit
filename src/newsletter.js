// Consent records and email HTML. Nothing here sends mail.
import { appendFileSync } from 'node:fs';

export const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function logConsent(file, { who, page, wording }, now = new Date()) {
  for (const [key, value] of Object.entries({ who, page, wording }))
    if (!value?.trim()) throw new Error(`consent record needs "${key}"`);
  const record = { time: now.toISOString(), who, page, wording };
  appendFileSync(file, JSON.stringify(record) + '\n'); // append only: earlier records are never rewritten
  return record;
}

// Input is already escaped. Code spans and links are set aside so emphasis cannot alter them.
function inline(escaped) {
  const kept = [];
  const keep = (html) => `\0${kept.push(html) - 1}\0`;
  const emphasis = (s) => s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const out = escaped
    .replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`))
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, (_, label, url) => keep(`<a href="${url}">${emphasis(label)}</a>`));
  const restore = (s) => s.replace(/\0(\d+)\0/g, (_, n) => restore(kept[n]));
  return restore(emphasis(out));
}

export function markdownToHtml(markdown) {
  const blocks = markdown.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/);
  return blocks.map((block) => {
    const lines = escapeHtml(block).split('\n');
    const heading = lines[0].match(/^(#{1,3})\s+(.*)/);
    if (heading) {
      const n = heading[1].length;
      const rest = lines.slice(1).join(' ');
      return `<h${n}>${inline(heading[2])}</h${n}>` + (rest ? `\n<p>${inline(rest)}</p>` : '');
    }
    if (lines.every((l) => /^[-*]\s+/.test(l)))
      return `<ul>\n${lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('\n')}\n</ul>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n');
}

export function buildEmail(markdown, { unsubscribe } = {}) {
  if (!/^(https:\/\/|mailto:)\S+$/.test(unsubscribe ?? ''))
    throw new Error('an unsubscribe link (https: or mailto:) is required');
  const title = markdown.match(/^#\s+(.+)$/m)?.[1].trim() ?? 'Newsletter';
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="font-family:Arial,sans-serif;line-height:1.5;max-width:600px;margin:0 auto;padding:16px">
${markdownToHtml(markdown)}
<hr>
<p style="font-size:12px"><a href="${escapeHtml(unsubscribe)}">Unsubscribe</a></p>
</body>
</html>
`;
}
