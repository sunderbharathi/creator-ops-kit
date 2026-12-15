# AGENTS.md

Instructions for AI agents using or changing [creator-ops-kit](https://github.com/sunderbharathi/creator-ops-kit). People: start with README.md.

Offline checks for outreach, posts, captions, newsletters and a decision queue.

## Commands

```
node --test
```
```
node bin/cok.js outreach <draft.txt>
```
```
node bin/cok.js post <post.txt>
```
```
node bin/cok.js captions <file.srt>
```
```
node bin/cok.js queue add "<question>"
```
```
node bin/cok.js queue summary
```

## Rules

- Nothing is sent or posted. Leave sending to the person.
- Record consent or a queue answer only when the person actually gave it.
- No dependencies. Add a test for any change and run the tests before saying it is done.
- Never commit secrets, real user exports, logs or personal data.
