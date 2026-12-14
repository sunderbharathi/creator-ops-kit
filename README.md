# creator-ops-kit

Small offline checks and helpers for people who write, caption and send things on their own. Node 20+, no dependencies, Windows and Linux. Nothing is sent or posted, and no API keys are needed.

```
git clone https://github.com/sunderbharathi/creator-ops-kit
cd creator-ops-kit
node bin/cok.js outreach examples/outreach-good.txt
node --test
```

## Commands

| Command | What it does |
| --- | --- |
| `outreach <file> [--detail "..."] [--offer "..."]` | Named person, specific detail, tailored offer, one yes/no question, stock openings |
| `post <file>` | First-line (hook) length, long sentences, reading ease, stock openings |
| `captions <file.srt>` | Overlaps, bad timing, characters per second (17), line length (42), lines per cue (2), empty cues |
| `consent --who --page --wording [--log]` | Appends a consent record with a UTC time to a JSON Lines file |
| `email <post.md> --unsubscribe <url> [--out]` | Markdown to email HTML; fails without an `https:` or `mailto:` unsubscribe link |
| `queue add / next / answer / summary [--file]` | One open question at a time, dated answers, one-screen weekly summary |

Exit codes: 0 clean, 1 findings, 2 usage or input error.

## Demo

Output from a real run.

```
$ node bin/cok.js outreach examples/outreach-good.txt
No problems found.
$ node bin/cok.js outreach examples/outreach-bad.txt
- no named person in the greeting
- no specific detail about the reader
- no offer tailored to the reader
- expected exactly one question, found 0
- stock opening: "i hope this email finds you well"
$ node bin/cok.js post examples/linkedin-post.txt
- hook is 213 characters (limit 140)
- 1 sentence(s) over 25 words
- reading ease 39 is below 50
$ node bin/cok.js captions examples/sample.srt
- cue 2: overlaps an earlier cue by 500 ms
- cue 2: line is 66 characters (limit 42)
- cue 2: 66.0 characters per second (limit 17)
- cue 3: empty
$ node bin/cok.js consent --who reader-1 --page https://example.com/signup --wording "Email me the weekly note." --log consent.jsonl
{"time":"2026-12-14T10:30:40.158Z","who":"reader-1","page":"https://example.com/signup","wording":"Email me the weekly note."}
$ node bin/cok.js queue add "Publish on Friday?"
Publish on Friday?
$ node bin/cok.js queue add "Keep the free tier?"
Publish on Friday?
$ node bin/cok.js queue answer "Yes"
Keep the free tier?
$ node bin/cok.js queue summary
Week 2026-12-08 to 2026-12-14
Answered: 1   Open: 1
  2026-12-14  Publish on Friday? -> Yes
Next: Keep the free tier?
```

## Limits

- The text checks are pattern rules for English. A clean result does not mean a draft is good, and a finding can be wrong. Without `--detail` and `--offer`, those two checks are rough guesses.
- Reading ease uses an estimated syllable count. The hook, sentence and caption limits are adjustable defaults in the source, not platform rules.
- The SRT check does not fix files and does not read other caption formats. Line length counts Unicode code points, not display width.
- The Markdown subset is: headings (levels 1 to 3), paragraphs, `-` or `*` lists, bold, italic, inline code and links without spaces or parentheses in the address. No images or nesting. Test the HTML in your own mail clients.
- Consent records are plain text on your disk. They are not tamper-proof, hold whatever identifier you give them, and do not by themselves make you compliant with any law. Protect the file and keep it out of version control.
- The queue is for one person at a time: there is no file locking. Dates are UTC.
- The email builder only adds your unsubscribe link. Handling unsubscribes is up to you.

## License

MIT
