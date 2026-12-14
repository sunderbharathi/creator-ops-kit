// Text checks for outreach drafts and social posts. They only read text; nothing is sent or posted.

const STOCK_OPENINGS = [
  'i hope this email finds you well', 'i hope this message finds you well', 'i hope you are doing well',
  "i hope you're doing well", 'i came across your profile', 'i came across your', 'my name is',
  'i am reaching out', "i'm reaching out", 'just reaching out', 'i wanted to reach out',
  "in today's fast-paced world", 'i am excited to announce', "i'm thrilled to announce",
];
const GENERIC_NAMES = new Set(['there', 'team', 'all', 'sir', 'madam', 'everyone', 'folks', 'friend']);

export const words = (s) => s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
export const sentences = (s) => (s.match(/[^.!?\n]+[.!?]*/g) ?? []).map((x) => x.trim()).filter((x) => words(x).length);
const norm = (s) => s.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');

export function stockOpening(text) {
  const greeting = /^\s*(?:hi|hello|hey|dear)\b[^,\n]*[,\n]/i;
  const opening = norm(text.replace(greeting, '')).trim().slice(0, 120);
  return STOCK_OPENINGS.find((p) => opening.includes(p)) ?? null;
}

// detail and offer: pass the exact phrase you expect; without it a rough pattern is used.
export function checkOutreach(text, { detail, offer } = {}) {
  const found = [];
  const name = text.trim().match(/^(?:hi|hello|hey|dear)\s+([\p{L}'’-]+)/iu)?.[1];
  if (!name || GENERIC_NAMES.has(name.toLowerCase())) found.push('no named person in the greeting');

  const list = sentences(text);
  const hasDetail = detail
    ? norm(text).includes(norm(detail))
    : list.some((s) => /\byour\b/i.test(s) && /\d|["“]|(?<=\s)(?!I\b)\p{Lu}\p{L}+/u.test(s));
  if (!hasDetail) found.push('no specific detail about the reader');

  const hasOffer = offer
    ? norm(text).includes(norm(offer))
    : list.some((s) => /\b(i can|i could|i will|i'll|happy to|i made|i drafted)\b/i.test(norm(s)) && /\byour?\b/i.test(s));
  if (!hasOffer) found.push('no offer tailored to the reader');

  const asks = list.filter((s) => s.endsWith('?'));
  if (asks.length !== 1) found.push(`expected exactly one question, found ${asks.length}`);
  else if (!/^(would|can|could|is|are|do|does|did|shall|should|may|will|have|has)\b/i.test(asks[0]))
    found.push('the question cannot be answered with yes or no');

  const stock = stockOpening(text);
  if (stock) found.push(`stock opening: "${stock}"`);
  return found;
}

const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) ?? []).length);

// Flesch reading ease with an estimated syllable count; meaningful for English only.
export function readingEase(text) {
  const w = words(text);
  const s = sentences(text);
  if (!w.length) return 0;
  return Math.round(206.835 - 1.015 * (w.length / s.length) - 84.6 * (w.reduce((n, x) => n + syllables(x), 0) / w.length));
}

export function checkPost(text, { hookMax = 140, minEase = 50 } = {}) {
  const found = [];
  const hook = text.trim().split(/\r?\n/)[0] ?? '';
  if (!hook) return ['post is empty'];
  if (hook.length > hookMax) found.push(`hook is ${hook.length} characters (limit ${hookMax})`);
  const long = sentences(text).filter((s) => words(s).length > 25).length;
  if (long) found.push(`${long} sentence(s) over 25 words`);
  const ease = readingEase(text);
  if (ease < minEase) found.push(`reading ease ${ease} is below ${minEase}`);
  const stock = stockOpening(text);
  if (stock) found.push(`stock opening: "${stock}"`);
  return found;
}
