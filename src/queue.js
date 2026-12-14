// A one-question-at-a-time decision queue stored in a single JSON file.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const day = (date) => date.toISOString().slice(0, 10); // UTC dates

export const load = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);

function save(file, items) {
  writeFileSync(`${file}.tmp`, JSON.stringify(items, null, 2) + '\n');
  renameSync(`${file}.tmp`, file);
}

export const next = (file) => load(file).find((i) => !i.answered) ?? null;

export function add(file, question, now = new Date()) {
  if (!question?.trim()) throw new Error('question is empty');
  save(file, [...load(file), { question: question.trim(), added: day(now) }]);
}

export function answer(file, text, now = new Date()) {
  if (!text?.trim()) throw new Error('answer is empty');
  const items = load(file);
  const item = items.find((i) => !i.answered);
  if (!item) throw new Error('no open question');
  Object.assign(item, { answer: text.trim(), answered: day(now) });
  save(file, items);
  return item;
}

export function summary(file, now = new Date()) {
  const items = load(file);
  const since = day(new Date(now.getTime() - 6 * 86400000));
  const done = items.filter((i) => i.answered >= since);
  const open = items.filter((i) => !i.answered);
  const clip = (s) => {
    const flat = s.replace(/\s+/g, ' ');
    return flat.length > 36 ? `${flat.slice(0, 33)}...` : flat;
  };
  return [
    `Week ${since} to ${day(now)}`,
    `Answered: ${done.length}   Open: ${open.length}`,
    ...done.slice(-10).map((i) => `  ${i.answered}  ${clip(i.question)} -> ${clip(i.answer)}`),
    ...(done.length > 10 ? [`  (${done.length - 10} earlier answers not shown)`] : []),
    `Next: ${open[0]?.question ?? 'nothing waiting'}`,
  ].join('\n');
}
