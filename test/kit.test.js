import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOutreach, checkPost } from '../src/text.js';
import { checkSrt } from '../src/captions.js';
import { buildEmail, logConsent, markdownToHtml } from '../src/newsletter.js';
import * as queue from '../src/queue.js';

const example = (name) => readFileSync(new URL(`../examples/${name}`, import.meta.url), 'utf8');
const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'cok-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('outreach: a tailored draft passes, a template fails on every rule', () => {
  assert.deepEqual(checkOutreach(example('outreach-good.txt')), []);
  assert.equal(checkOutreach(example('outreach-bad.txt')).length, 5);
});

test('outreach: supplied detail must appear; open questions are flagged', () => {
  assert.ok(checkOutreach(example('outreach-good.txt'), { detail: 'your podcast' }).includes('no specific detail about the reader'));
  assert.ok(checkOutreach('Hi Asha, what do you think?').includes('the question cannot be answered with yes or no'));
});

test('post: hook length, long sentences, empty', () => {
  assert.deepEqual(checkPost('Short hook.\n\nWe ship small things. Then we fix them.'), []);
  assert.match(checkPost('word '.repeat(40) + '.').join(), /hook is .*over 25 words/);
  assert.deepEqual(checkPost('  '), ['post is empty']);
});

test('captions: overlap, speed, long line, empty cue, bad timing, CRLF', () => {
  const found = checkSrt(example('sample.srt').replace(/\r?\n/g, '\r\n')).join('\n');
  for (const part of ['overlaps', 'characters per second', 'line is', 'cue 3: empty']) assert.ok(found.includes(part), part);
  assert.match(checkSrt('1\nnot a time\nhello')[0], /malformed/);
  assert.deepEqual(checkSrt('﻿1\n00:00:01,000 --> 00:00:03,000\n<i>Hello there.</i>\n'), []);
});

test('email: escapes HTML, rejects script links, requires unsubscribe', () => {
  const html = markdownToHtml('<script>x</script> [a](javascript:alert(1)) [b](https://e.example/a*b*c"d)');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('href="javascript'));
  assert.ok(html.includes('href="https://e.example/a*b*c&quot;d"'));
  assert.throws(() => buildEmail('# Hi'), /unsubscribe/);
  assert.throws(() => buildEmail('# Hi', { unsubscribe: 'javascript:1' }), /unsubscribe/);
  assert.match(buildEmail('# Hi\n\n- **one**', { unsubscribe: 'https://e.example/u?a=1&b=2' }), /<li><strong>one.*u\?a=1&amp;b=2/s);
});

test('consent: appends records and refuses incomplete ones', (t) => {
  const file = join(temp(t), 'c.jsonl');
  const record = { who: 'reader-1', page: '/signup', wording: 'Send me the weekly email.' };
  logConsent(file, record);
  logConsent(file, record);
  assert.equal(readFileSync(file, 'utf8').trim().split('\n').length, 2);
  assert.throws(() => logConsent(file, { ...record, wording: ' ' }), /wording/);
});

test('queue: one question at a time, dated answers, weekly summary', (t) => {
  const file = join(temp(t), 'q.json');
  queue.add(file, 'First?', new Date('2026-01-01'));
  queue.add(file, 'Second?', new Date('2026-01-01'));
  queue.answer(file, 'yes', new Date('2026-01-02'));
  assert.equal(queue.next(file).question, 'Second?');
  assert.match(queue.summary(file, new Date('2026-01-08')), /Answered: 1 {3}Open: 1/);
  assert.match(queue.summary(file, new Date('2026-01-09')), /Answered: 0/);
});

test('cli: exit codes 0, 1 and 2', () => {
  const cli = fileURLToPath(new URL('../bin/cok.js', import.meta.url));
  const path = (name) => fileURLToPath(new URL(`../examples/${name}`, import.meta.url));
  assert.match(execFileSync(process.execPath, [cli, 'outreach', path('outreach-good.txt')], { encoding: 'utf8' }), /No problems/);
  assert.equal(spawnSync(process.execPath, [cli, 'captions', path('sample.srt')]).status, 1);
  assert.equal(spawnSync(process.execPath, [cli, 'nonsense']).status, 2);
});
