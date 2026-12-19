# Contributing to WasApp

Thank you for helping bring history back as it happened. You can help in several ways:

- **Report a mistake**: a misquote, a wrong date, a broken source link, a typo in a transcript, or something in the app that doesn't work.
- **Suggest a story**: a moment in history that was lived through messages, with records we can use.
- **Write a story**: research the records and turn them into a chat.
- **Write code**: fix bugs, build features, improve accessibility, performance, tests and the tools for story writers. See [Contributing code](#contributing-code).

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
- **Respect the dead.** Mark stories of disaster and loss as `"tone": "tragic"`: no emoji, no reactions, no jokes, and quiet Narrator lines for deaths. If only part of a story turns to killing, set `"quietFrom"` in `meta.json` to the time it begins, so the messages after it arrive without the message sound.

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

## Contributing code

You don't need to write stories to help. The app, the build tools and the checks are all open to contributions.

### Ideas for where to start

- **Bugs**: anything that breaks on your phone or browser. Please include the device, the browser, the story and the steps.
- **Accessibility**: screen-reader labels, keyboard navigation, focus handling, contrast, reduced motion.
- **Performance**: faster first load on slow connections, smaller images, smoother scrolling in long chats.
- **Reader features**: see [What's next](README.md#whats-next) in the README, such as Ask the Historian, translations and classroom mode.
- **Tools for story writers**: better error messages from the compiler, a checker that compares quotes with a downloaded source, a draft-story generator for timestamped records.
- **Tests**: more coverage for the playback engine, the validator and the story compiler.

Issues labelled `good first issue` are small and well described. Comment on an issue before you start so two people don't build the same thing.

### How the app fits together

WasApp is a static React and TypeScript app built with Vite. There is no server and no database: every story is compiled ahead of time into a JSON file, and the app plays it.

```
stories/<slug>/  --npm run stories-->  data/events/<slug>.json  --npm run validate-->  index.json
                 (scripts/build-story.ts)                       (scripts/validate-events.ts)
                                                  |
                                                  v
                       the app loads each story only when it is opened
```

| Where | What it does |
|---|---|
| `src/engine/types.ts` | The event, member and message types: the single source of truth for the data |
| `src/engine/timeline.ts` | Pure functions that turn a story and a mode (Live, Catch up, Highlights) into a schedule of messages and delays |
| `src/engine/usePlayback.ts` | The React hook that plays the schedule: play, pause, skip, speed, resume |
| `src/engine/clocks.ts` | Dates, times, multiple clocks (such as ship time and New York time) and "~" for approximate times |
| `src/engine/validate.ts` | Every rule a story must pass, used by the build and the tests |
| `src/screens/` | `Library.tsx` (the chat list), `Chat.tsx` (the chat), `EndCard.tsx` (what happened next and sources) |
| `src/components/` | Message bubbles, the source sheet, search, contact and group info, voice notes, the photo viewer |
| `src/lib/` | Story loading, the router, saved progress, the share image, theme, wallpaper, sound and plain-English settings |
| `src/styles.css` | All styles. Colours are CSS variables at the top, with a light and a dark set |
| `scripts/` | The story compiler, the validator and the Apollo 13 transcript parser |

Reader settings and progress are kept in `localStorage` on the reader's device. There are no accounts and no analytics.

### Code guidelines

- **TypeScript is strict.** `npx tsc --noEmit -p .` must pass with no errors and no unused code.
- **Keep the engine pure.** Timing and rules live in `src/engine/` as plain functions with tests. Components only display.
- **Phone first.** Design for a 390 px wide screen, then check the desktop layout (wider than 900 px). Tap targets are at least 44 px.
- **Fast on slow connections.** Load stories and images lazily, compress images, and don't add web fonts.
- **Accessible.** Use real buttons and links, give icon buttons an `aria-label`, keep focus visible, and respect `prefers-reduced-motion`.
- **Both themes.** Use the CSS variables in `src/styles.css` rather than fixed colours, and check light and dark mode.
- **Few dependencies.** The app needs only React. Add a library only when it clearly beats a few lines of our own code, and say why in your pull request.
- **Match the code around you**: small functions, clear names, and comments that explain *why*, not *what*.
- **No secrets in the repo.** API keys go in the host's environment variables. Any server code (for example a future `api/` function) must keep the app working when it fails.
- **Don't edit `data/events/` by hand.** Change the story in `stories/` or the compiler in `scripts/`, then run `npm run stories`.

### Testing your change

```bash
npm test                      # unit tests, plus every story compiled and validated
npx tsc --noEmit -p .         # type check
npm run build                 # the same build Vercel runs
```

- Add or update tests in `src/engine/*.test.ts` or `src/lib/*.test.ts` for any change to timing, validation, the story format or saved progress.
- Then try it in the browser with `npm run dev`: open a story in each mode, tap a message to see its source, use search, finish a story to see the end card, and switch between light and dark.
- Check a phone-sized window (390 × 844) and a desktop window. A real phone is better if you have one: run `npm run dev` and open the network address it prints.
- For visible changes, add before and after screenshots to your pull request.

## Pull requests

- Keep each pull request to one thing: one story, one fix, or one feature.
- Make small commits with clear messages, such as `Add Cuban Missile Crisis story` or `Fix Titanic times after midnight`.
- Explain what you changed and why. For stories, list your sources and what you checked about their copyright.
- Make sure `npm test` and `npm run build` pass.

## Be kind

Be respectful in issues, reviews and stories. History includes people who suffered and people who caused suffering. We tell it through their own records, carefully and without mockery. Disagreements about history are welcome when they come with sources.

By contributing, you agree that your contribution is released under the project's [MIT License](LICENSE.md).
