#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { checkOutreach, checkPost } from '../src/text.js';
import { checkSrt } from '../src/captions.js';
import { buildEmail, logConsent } from '../src/newsletter.js';
import * as queue from '../src/queue.js';

const USAGE = `Usage: cok <command>
  outreach <file> [--detail "phrase"] [--offer "phrase"]
  post <file>
  captions <file.srt>
  consent --who <id> --page <url> --wording "text" [--log consent.jsonl]
  email <post.md> --unsubscribe <url> [--out email.html]
  queue add "question" | next | answer "text" | summary  [--file queue.json]`;

const option = { type: 'string' };

function report(findings) {
  console.log(findings.length ? findings.map((f) => `- ${f}`).join('\n') : 'No problems found.');
  if (findings.length) process.exitCode = 1;
}

try {
  const { values: o, positionals: [command, a, b] } = parseArgs({
    allowPositionals: true,
    options: { detail: option, offer: option, who: option, page: option, wording: option, log: option, unsubscribe: option, out: option, file: option },
  });
  const read = () => {
    if (!a) throw new Error(USAGE);
    return readFileSync(a, 'utf8').replace(/^﻿/, '');
  };

  if (command === 'outreach') report(checkOutreach(read(), o));
  else if (command === 'post') report(checkPost(read()));
  else if (command === 'captions') report(checkSrt(read()));
  else if (command === 'consent') console.log(JSON.stringify(logConsent(o.log ?? 'consent.jsonl', o)));
  else if (command === 'email') {
    const html = buildEmail(read(), o);
    if (o.out) writeFileSync(o.out, html);
    else process.stdout.write(html);
  } else if (command === 'queue') {
    const file = o.file ?? 'queue.json';
    if (a === 'add') queue.add(file, b);
    else if (a === 'answer') queue.answer(file, b);
    else if (a === 'summary') console.log(queue.summary(file));
    else if (a !== 'next') throw new Error(USAGE);
    if (a !== 'summary') console.log(queue.next(file)?.question ?? 'Nothing waiting.');
  } else throw new Error(USAGE);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
