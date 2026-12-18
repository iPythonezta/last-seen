# Last Seen: history, replayed as a group chat

Buildathon project for **Banao: Back to the Express** (72-hour build). This file is the project brief for Claude Code.

## Buildathon rules (must follow)
- Build window: Thu 17 Dec, 10 PM to **Sun 20 Dec, 10 PM Pakistan time** (dashboard locks at 10 PM sharp).
- Public GitHub repo. **Commit small and often**, because judges read the history to check the app was built in the window.
- **No API keys in the repo.** Put them in the host's environment variables (Vercel/Netlify).
- Must be live and open from a link in a browser. Deploy on day one, then redeploy on every push.
- Test in a private window and on a phone before submitting.
- Judging (100): Execution 30, Problem and market 20, Originality 20, Design 20, Potential 10.

## The product
You join a group chat that happened decades ago. Messages arrive at the moment they were actually sent, in the people's own words, taken from the original records. The reader follows along and can't change what happens. People can keep joining and leaving the group (like historical figures...)

**Differentiator:** chat-style history so far exists only as fictional retellings and classroom templates. This app uses **real, timestamped, sourced records**, and every message links back to its source.

### Non-negotiable rule
- **Never invent words for real people.** Character messages are verbatim (or lightly normalised) text from the records.
- Context comes only from a clearly labelled **Narrator** member.
- Reconstructed or estimated times are marked "approximate" (`~`).

### Reader features (in priority order)
1. Event library to chat screen.
2. Playback modes: **Live** (original pace), **Catch up** (1 minute of reading = 1 hour of history), **Highlights**.
3. Chat feel: typing dots, read ticks, image attachments, voice notes where public-domain audio exists.
4. **Tap any message to see its source** (document, page or timestamp, plus a link).
5. End card: "what happened next", plus a shareable image of key moments.
6. "Ask the Historian": an AI member that answers only from that event's source text, quotes it, and says when it doesn't know. **The app must still fully work if this fails** (rate limit or offline).

### Design rules
- Tragic events (Titanic, South Pole): no reactions or emojis, no jokey "left the group" messages. Use quiet narrator lines.
- Mobile-first. Judges will open it on phones.

## Architecture (zero running cost)
- Static site (e.g. Vite + React, or plain HTML/JS) hosted on Vercel or Netlify.
- Each event is a JSON file in `/data/events/<slug>.json`. The app just plays the JSON.
- Prep pipeline (offline scripts in `/scripts`): source text, then split into timestamped lines with speaker, then one AI pass (free Gemini tier) to map codes to names, pick highlights and tag media, then human review, then JSON.
- "Ask the Historian" runs in one serverless function using an env var key, and caches answers.

### Event JSON shape (starting point)
```json
{
  "slug": "titanic-1912",
  "title": "Titanic: The Last Night",
  "dateRange": "1912-04-14/1912-04-15",
  "clocks": [{"id": "ship", "label": "Titanic ship time"}, {"id": "est", "label": "Cape Race (EST)", "offsetMinutes": -110}],
  "tone": "tragic",
  "members": [{"id": "mgy", "name": "Titanic (Phillips & Bride)", "role": "Wireless room"}],
  "messages": [
    {"t": "1912-04-15T00:15:00", "approx": false, "from": "mgy", "type": "text",
     "text": "...verbatim...", "highlight": true,
     "source": {"title": "Cape Race wireless log", "ref": "entry 10:25 pm EST", "url": "..."}}
  ],
  "narration": [{"t": "...", "text": "Context written by us, clearly labelled."}],
  "whatHappenedNext": "..."
}
```

## Build order
1. Chat engine and playback modes, with one event working end to end. **Deploy it.**
2. **Titanic** (about 3 hours, best records, most drama).
3. **Wright brothers family chat** (anniversary was 17 Dec, a perfect hook).
4. **Apollo 13 highlights** (30 to 40 minutes, from NASA's transcript).
5. Tap-to-source, end card, share image.
6. Ask the Historian (optional, with fallback).
7. **Pakistan edition: "Finding Mohenjo-daro" (1919-1924)**. The discovery of the Indus civilisation at Mohenjo-daro (Larkana, Sindh) and Harappa (Punjab), told through the archaeologists' reports and the 1924 world announcement. Not political, globally interesting, and the sites are in Pakistan today. Spans years, so use Catch up mode (dated "dispatches").
8. If time allows: **Shackleton's Endurance 1914-16** (survival story where every man of the Endurance party lives; balances Titanic's tragedy). Day-by-day "expedition updates" rather than rapid chat, so it suits Catch up mode.
8. Polish, test on phones, screenshot, demo video, submit.

Roadmap for the pitch (do NOT build now): Cuban Missile Crisis (two chats: Kennedy-Khrushchev DMs plus Washington group), Race to the South Pole (Scott vs Amundsen), Tutankhamun's tomb (needs Griffith Institute permission), "The Night Pakistan Was Born" 13-14 Aug 1947 (midnight radio announcements in English, Urdu and Pashto, plus Jinnah's speeches as Governor-General). Launch it on 14 August. Partition violence must be acknowledged with care, and recording rights belong to Radio Pakistan/PBC, so check. WW1 (Willy-Nicky telegrams, Zimmermann Telegram, Christmas Truce), WW2 (Pearl Harbor, D-Day), Indian Army soldiers in the world wars, and a tool that turns any archive into a chat.

## Sources
Check copyright for each source before use. US government works are generally public domain. Project Gutenberg texts are "public domain in the USA", so check other countries.

- **Titanic**
  - Cape Race wireless log (transcript): https://www.exhibits.therooms.ca/titanic/titanic_disaster_as_experienced_from_cape_race.pdf
  - Archived copy: https://bac-lac.wayback.archive-it.org/web/20061123222746/http:/titanic.gov.ns.ca/wireless.html
  - Titanic ship time was 1 h 50 min ahead of Cape Race (EST). Show both clocks.
  - US Senate and British inquiries: https://www.titanicinquiry.org/
- **Apollo 13** (NASA: no copyright asserted)
  - Technical air-to-ground transcript (text): https://www.nasa.gov/wp-content/uploads/static/history/alsj/a13/AS13_TEC.txt
  - PDF: https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/mission_trans/AS13_TEC.PDF
  - PAO commentary: https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/mission_trans/AS13_PAO.PDF
  - All mission transcripts: https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/
  - Line format: `DD HH MM SS SPEAKER text` (ground elapsed time).
- **Wright brothers**
  - Telegram, 17 Dec 1903 (LOC): https://www.loc.gov/item/mcc.061/
  - Milton Wright's diary, Dec 1903 (15 Dec and 17 Dec telegrams): https://digital.lib.ecu.edu/exhibits/wright/diaries/m3l/
  - First-flight photo, 10:35 am: https://www.loc.gov/item/today-in-history/december-17
- **Cuban Missile Crisis** (roadmap)
  - FRUS 1961-63 Vol. XI: https://history.state.gov/historicaldocuments/frus1961-63v11
  - Kennedy-Khrushchev letters on Avalon: https://avalon.law.yale.edu/20th_century/msc_cuba044.asp
- **Scott's journals** (roadmap): https://www.gutenberg.org/ebooks/11579
- **Finding Mohenjo-daro** (Pakistan edition)
  - Members: R. D. Banerji (found Mohenjo-daro, 1922), Daya Ram Sahni (Harappa), Sir John Marshall (ASI Director-General), The Illustrated London News, Prof. A. H. Sayce (replied one week after the announcement), plus the Narrator.
  - Key moments:
    - Banerji's 1920 progress report.
    - 1922-23 digging under the Buddhist stupa.
    - **20 Sep 1924**: Marshall announces the civilisation in The Illustrated London News.
    - **27 Sep 1924**: Sayce writes in linking the seals to finds at Susa. This is the "reply in the group chat" moment.
  - Drama the narrator can mention: Marshall held Banerji's report for years and sent it back in 1930 after they disagreed. It wasn't published until 1984.
  - Sources:
    - ILN announcement, images and captions: https://www.harappa.com/slideshows/discovery-ancient-indus-civilization
    - Sayce's reply: https://www.harappa.com/slide/prof-ah-sayce-remarkable-discoveries-india
    - ASI Annual Reports (on archive.org): https://www.harappa.com/node/5222
    - Background on the 1923-24 Harappa season: https://www.harappa.com/content/2nd-season-harappa-led-daya-ram-sahni-1923-24
  - Copyright: 1920s Government of India reports and the 1924 ILN issue should be public domain, but confirm. Banerji's "Forgotten Report" was first published in 1984, so do NOT use its text without permission (mention it only via the narrator). Harappa.com's own modern write-ups and image scans are theirs: use them for research, and link to them.
- **Shackleton's Endurance**
  - "South" (1919), public domain in the USA: https://www.gutenberg.org/ebooks/5199
  - Plain text: https://www.gutenberg.org/ebooks/5199.txt.utf-8
  - Wikisource and Standard Ebooks also host it.
  - Members: Shackleton ("the Boss"), Worsley, Wild, Hurley and others quoted in the book, plus the Narrator.
  - Use only lines the book actually attributes to each person. The narrative itself is Shackleton's voice.
  - Hurley's photos: check the rights on each scan you use.
- **Tutankhamun 1922** (roadmap only): Carter's journals are online at https://tutankhamun.griffith.ox.ac.uk/journals-and-diaries. The archive lists the journal as "Copyright Griffith Institute", so **ask for permission before using it**.

## Submission checklist
- [ ] Name, one-line description, live link
- [ ] Screenshot (the top of it shows on the buildathon "train")
- [ ] Repo link
- [ ] Demo video
- [ ] "Who would pay": schools and teachers (library licence), plus history and education creators
- [ ] Notes: sources, the "never invent words" rule, the roadmap
- [ ] Optional daily 20-30 s clips (YouTube, Unlisted) for "Pics or it didn't happen"
