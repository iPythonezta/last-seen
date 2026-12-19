# Story format

Every chat in WasApp is written as plain text in `stories/<slug>/`. You don't edit the app's JSON by hand: `npm run stories` compiles each story into `data/events/<slug>.json`, and the build validates the result. If a story breaks the rules, it can't be deployed.

```
stories/<slug>/
  meta.json    who is in the chat, clocks, sources, the ending
  story.txt    the messages, one block each, in time order
public/media/<mediaDir>/
  *.jpg        photos and avatars
  credits.json one entry per file: title, license, credit, page
```

## The rules the build enforces

- **Never invent words for real people.** Every message from a member needs `src:`. If the text is cut down from a longer passage, put the full passage in `original:`. The text may only *remove* words from it, in order (mark cuts with `…`).
- Context the reader needs goes in **Narrator** lines (`from: narrator`), written by us and labelled in the app.
- A time that is reconstructed or estimated gets the `~` flag and shows as approximate.
- In a `"tone": "tragic"` story, the build rejects emojis, reactions and members announcing that they joined or left, and messages arrive without the message sound.
- A story that is not tragic overall but turns to killing or death can set `quietFrom`: from that time on, messages arrive silently.
- Every photo needs a credit and a licence in `credits.json`.

## story.txt

Each message starts with a header line, then `key: value` fields. Lines starting with `#` are comments. An indented line continues the field above it.

```
== 1912-04-14 22:25:30 ~ key
from: titanic
src: mtlog | 10.25 p.m.
text: Can not read you, old man, but here my position, 41.46 N., 50.14 W. Come at once. Have struck berg.
original: Titanic sending C.Q.D. Answer him, but he replies: "Can not read you, old man, but here my position, 41.46 N., 50.14 W. Come at once. Have struck berg." Informed captain.
```

**Header:** `== YYYY-MM-DD HH:MM[:SS]`, as local time in the story's first clock, then any of these flags:

| Flag | Meaning |
|---|---|
| `~` | The time is approximate. |
| `*` | Highlight: shown in Highlights mode. |
| `key` | Key moment: a highlight that also goes on the share image and the chat-list preview. |

**Fields:**

| Field | Meaning |
|---|---|
| `from` | A member id from `meta.json`, or `narrator`. |
| `text` | What the bubble says. |
| `src` | `refkey \| where in the source` (page, log entry, question number). `refkey` is a key from `refs` in `meta.json`. |
| `original` | The full passage `text` was cut from, word for word. |
| `fix` | `wrong -> right`, for an obvious typo or OCR error in `original`. Repeat for each fix. |
| `plain` | Optional modern-English rewording of hard old or translated language, written by us. Shown under the quote, labelled "In plain English (our words)". Keep the meaning, add nothing. |
| `type` | `note` for a line from a log describing what happened (shown as a centred log line), or `join` / `leave`. The default is `text`, or `image` when `image` is set. |
| `image` | `file.jpg \| alt text`, a file in the story's media folder. |
| `caption` | Caption under the photo, written by us. |

Message ids are made from the time and sender (`191204142225-titanic`), so you never write them yourself.

## meta.json

```jsonc
{
  "order": 2,                       // position in the chat list
  "slug": "titanic-1912",           // must match the folder name
  "mediaDir": "titanic1912",        // folder under public/media (defaults to the slug)
  "title": "Titanic",
  "subtitle": "…",
  "dateLabel": "14–15 April 1912",
  "tone": "tragic",                 // tragic | tense | triumphant | quiet
  "icon": "titanic-avatar.jpg | RMS Titanic",
  "clocks": [{ "id": "ny", "label": "New York" }, { "id": "ship", "label": "Titanic", "offsetMinutes": 110 }],
  "pov": ["mounttemple"],           // members whose messages appear on the right, as "sent"
  "povLabel": "…",
  "viewer": { "name": "Mount Temple", "detail": "Wireless room", "avatar": "mounttemple-avatar.jpg | …" },
  "members": [
    { "id": "titanic", "name": "Titanic (MGY)", "role": "…", "initials": "MGY", "avatar": "titanic-avatar.jpg | …",
      "about": "…", "facts": [["Call sign", "MGY"]],
      "aboutSource": { "title": "…", "url": "…" } }   // required when about or facts are given
  ],
  "refs": { "mtlog": { "title": "Mount Temple wireless log …", "url": "https://…" } },
  "sources": [{ "title": "…", "ref": "…", "url": "…" }],   // the list on the end card
  "whatHappenedNext": "…",
  "suggestedQuestions": []
}
```

## Workflow

1. Collect the source text and check its copyright. US government works and pre-1931 publications are public domain in the US.
2. Put photos in `public/media/<mediaDir>/` with an entry in `credits.json`.
3. Write `meta.json` and `story.txt`.
4. Run `npm run stories && npm run validate`. Fix anything it reports.
5. Play the chat in Catch up mode and tap through the source sheets.
