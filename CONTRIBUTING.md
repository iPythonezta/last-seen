# Contributing to WasApp

Thank you for helping bring history back as it happened. You can help in several ways:

- **Report a mistake**: a misquote, a wrong date, a broken source link, a typo in a transcript, or something in the app that doesn't work.
- **Suggest a story**: a moment in history that was lived through messages, with records we can use.
- **Write a story**: research the records and turn them into a chat.
- **Improve the app**: code, design, accessibility, performance, translations.

For anything bigger than a small fix, please [open an issue](https://github.com/iPythonezta/wasapp/issues) first so we can agree on it before you spend time on it.

## The one rule

**Never invent words for real people.** Everything a historical person says in a chat must come from a record, word for word, with its source. You may cut words, never add, change or reorder them. Anything else the reader needs (who someone is, what a word meant, what happened off-screen) goes in a **Narrator** line, written by us and labelled as ours.

The build enforces this, and so do reviewers.

## Setting up

You need Node.js 20.19 or newer (22 or later recommended) and Git.

```bash
git clone https://github.com/iPythonezta/wasapp.git
cd wasapp
npm install
npm run dev        # http://localhost:5173, reloads as you edit
```

Before you open a pull request, run:

```bash
npm test           # engine tests + every story compiles and passes the rules
npm run build      # compiles stories, validates them, type-checks, builds the site
```

Both must pass. Vercel runs the same build on every push, so a story that breaks a rule can never go live.

## Writing a new story

### 1. Choose the moment and check the records

A good WasApp story:

- was **lived through messages**: telegrams, radio, letters, logs, diaries, speeches, dispatches, minutes of meetings
- has **records with dates, and ideally times**, so messages can arrive when they were sent
- has **drama a reader will follow to the end**: a hook, turns, a real ending
- can be told **without inventing anything**

Then check every source's copyright **before** you write:

| Usually fine | Check carefully | Don't use without permission |
|---|---|---|
| US government works (NASA, the State Department, congressional records) | Works published 1931–1970: the rules differ by country | Modern books and articles, even if they quote old records |
| Works published before 1931 (public domain in the US) | Translations: the translation has its own copyright | Archives that state their own copyright (for example Howard Carter's journals at the Griffith Institute) |
| Official documents that a country exempts from copyright | Photographs: check each scan's licence on its own page | Text first published recently, even if it was written long ago |

Link to modern websites for research, but don't copy their write-ups or image scans. Note what you checked in your pull request.

### 2. Create the files

```
stories/<slug>/meta.json          who is in the chat, sources, refs, the ending
stories/<slug>/story.txt          the messages, in time order
public/media/<mediaDir>/          photos and avatars (avatars 256×256 px)
public/media/<mediaDir>/credits.json   title, license, credit and page for every file
```

Copy an existing story as a template. `stories/hitler-stalin-pact/` and `stories/muslim-league-1906/` are good examples. The full format is in [docs/STORY_FORMAT.md](docs/STORY_FORMAT.md).

A message from a real person:

```
== 1939-08-21 19:30 key
from: stalin
src: a048 | telegram No. 200, Moscow, 21 August 1939, 7:30 p.m.
text: To the Chancellor of the German Reich A. Hitler. I thank you for the letter.
original: August 21, 1939. To the Chancellor of the German Reich A. Hitler. I thank you for the letter. I hope that the German-Soviet non-aggression pact will mark a decided turn for the better in the political relations between our countries.
```

A Narrator line:

```
== 1939-08-21 17:00
from: narrator
text: Two hours later Molotov calls him back. Stalin has replied.
```

Header flags: `~` means the time is approximate, `*` makes a highlight, and `key` marks a key moment, shown on the share image and the chat list.

### 3. Make it a story people finish

- **Open with a hook**: two or three Narrator lines that tell the reader why this matters and what is at stake.
- **Explain everything.** Spell out every acronym, title and old term the first time it appears ("the NKVD, Stalin's secret police").
- **Use the Narrator for context, not opinion.** Every fact a Narrator line states must be supported by a reliable source.
- **Pace it.** Mark the turning points with `*` so Highlights mode tells the story on its own. Highlights keeps up to two Narrator lines before each highlight and the story's opening lines, so put context right before the moment it explains.
- **End it properly**: what happened next, to the people and the places, in the final Narrator lines and in `whatHappenedNext`.
- **Respect the dead.** Mark stories of disaster and loss as `"tone": "tragic"`: no emoji, no reactions, no jokes, and quiet Narrator lines for deaths.

### 4. Check it

```bash
npm run stories    # compile; prints each story and its message count, or the errors
npm run validate   # check every rule
npm test
```

What the checks reject:

| Rule | Why |
|---|---|
| A member's message without `src:` | Every word must be traceable |
| `text:` with a word that isn't in `original:`, or words out of order | We only cut, never add or reorder |
| `fix:` lines without an `original:` | Corrections must be visible |
| `plain:` that doesn't reword anything | Modern wording must add something |
| Photos or avatars without a credit, licence and source page | Every image is credited |
| Profile facts (`about`, `facts`) without `aboutSource` | Profiles are sourced too |
| Messages out of time order, unknown members, duplicate ids | The chat must play correctly |
| Emoji, reactions or members "leaving" in a tragic story | Respect |

Then read the story in the app, in **Catch up** and in **Highlights**, and tap through the source sheets. Before you ask for a review, check that:

- [ ] every `original:` matches the source, word for word (look up the page or entry)
- [ ] every Narrator fact is right and sourced in your notes
- [ ] every source's copyright is checked, and every image's licence is in `credits.json`
- [ ] times are right; reconstructed ones carry `~`
- [ ] Highlights mode makes sense on its own
- [ ] the story has a real ending

### 5. Add it to the list

Set `"order"` in `meta.json` to place the story in the chat list (lower numbers come first). `npm run validate` rebuilds the list.

## Fixing a quote

If a bubble doesn't match its source:

1. Open the story's `story.txt` and find the message (search for a few words of it).
2. Correct `original:` so it matches the record exactly. For a scanning error, keep the original and add a `fix: wrong -> right` line.
3. Run `npm test`, and include a link to the page or entry in your pull request.

## Working on the app

- The app is React and TypeScript, built with Vite. There is no server: the app plays the JSON files in `data/events/`.
- Playback timing is in `src/engine/timeline.ts`, the player in `src/engine/usePlayback.ts`, and the rules in `src/engine/validate.ts`.
- Keep it phone-first and fast on slow connections. Test at 390 px wide and on a real phone if you can.
- Add a test in `src/engine/*.test.ts` for any change to timing, validation or the story format.
- Don't add dependencies for small things. The app currently needs only React.
- Never commit API keys or secrets. Anything secret goes in the host's environment variables.

## Pull requests

- Keep each pull request to one thing: one story, one fix, or one feature.
- Make small commits with clear messages, such as `Add Cuban Missile Crisis story` or `Fix Titanic times after midnight`.
- Explain what you changed and why. For stories, list your sources and what you checked about their copyright.
- Make sure `npm test` and `npm run build` pass.

## Be kind

Be respectful in issues, reviews and stories. History includes people who suffered and people who caused suffering. We tell it through their own records, carefully and without mockery. Disagreements about history are welcome when they come with sources.

By contributing, you agree that your contribution is released under the project's [MIT License](LICENSE.md).
