// Builds data/events/apollo13-1970.json from NASA's 1970 transcript.
// Every crew/ground message is looked up in AS13_TEC.txt by GET + speaker, so its words come
// straight from the record. A pick may only shorten the text (cuts marked "…") or fix listed
// scan errors; the validator checks that. Narrator lines are our own context, clearly labelled.
// Photos and audio are NASA public-domain files (credits in public/media/apollo13/credits.json).
// Usage: npx tsx scripts/build-apollo13.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseTEC, TEC_URL } from "./parse-apollo13";
import type { HistoryEvent, Media, Member, Message, Source } from "../src/engine/types";

const ROOT = join(import.meta.dirname, "..");
const LAUNCH_CST = Date.UTC(1970, 3, 11, 13, 13, 0); // 13:13:00 CST, 11 Apr 1970 (GET 000:00:00)

const TEC_SOURCE = "Apollo 13 Technical Air-to-Ground Voice Transcription, NASA MSC, April 1970";
const AFJ_URL = "https://apollojournals.org/afj/ap13fj/08day3-problem.html";

// The transcript labels the ground "CC" without a name. We name the CAPCOM only where the record
// itself shows who it was (the crew addresses him by name nearby); otherwise it's "Houston".
const CAPCOM_SHIFTS: [from: string, to: string, id: string, evidence: string][] = [
  ["055:00:00", "065:00:00", "lousma", "crew calls CAPCOM \"Jack\" (e.g. 056:13:30, 060:22:54, 062:14:36)"],
  ["078:00:00", "078:10:00", "brand", "CDR: \"Roger. Understand, Vance.\" (078:03:50)"],
  ["082:30:00", "088:00:00", "lousma", "CMP: \"Jack, I thought you were going to get the sleep shift...\" (082:38:12)"],
  ["089:30:00", "096:00:00", "kerwin", "crew calls CAPCOM \"Joe\" throughout (e.g. 090:01:02)"],
  ["137:00:00", "143:00:00", "kerwin", "crew calls CAPCOM \"Joe\" (e.g. 142:01:12)"],
];
function speaker(code: string, get: string): string {
  if (code === "CC") return CAPCOM_SHIFTS.find(([a, b]) => get >= a && get <= b)?.[2] ?? "houston";
  const map: Record<string, string> = { CDR: "lovell", CMP: "swigert", LMP: "haise", R: "recovery" };
  return map[code] ?? code;
}

const credits: Record<string, { title: string; license: string; artist: string; page: string; date: string }> = JSON.parse(
  readFileSync(join(ROOT, "public", "media", "apollo13", "credits.json"), "utf8"),
);
function media(file: string, alt: string, caption?: string, durationSec?: number): Media {
  const c = credits[file];
  if (!c) throw new Error(`No credit for ${file}`);
  return {
    src: `/media/apollo13/${file}`, alt, caption, durationSec,
    // Commons' "artist" field often names the uploader; the photographer is NASA (or a named crew member).
    credit: `${/Swigert/.test(c.artist) ? "Jack Swigert / NASA" : "NASA"}, via Wikimedia Commons`, license: c.license, sourceUrl: c.page,
  };
}
const photoSource = (file: string, ref: string): Source => ({ title: credits[file].title.replace(/^File:/, ""), ref, url: credits[file].page });

type Pick =
  | { get: string; who: string; text?: string; fixes?: [string, string][]; highlight?: boolean; audio?: Media }
  | { get: string; narrator: string; highlight?: boolean; basedOn?: Source; image?: Media }
  | { get: string; system: string; kind: "join" | "leave" }
  | { get: string; photoBy: string; image: Media; source: Source; approx?: boolean; highlight?: boolean };

const picks: Pick[] = [
  // ---- Monday 13 April 1970 ----
  {
    get: "055:45:40",
    narrator: "Monday 13 April 1970, evening in Houston. Apollo 13 is 55 hours and nearly 200,000 miles into its trip to the Moon. The crew has just finished a TV broadcast, watched here in Mission Control.",
    image: media("mocr-tv.jpg", "Mission Control in Houston, with the crew's TV broadcast on the big screen", "Mission Control during the broadcast, 13 April 1970"),
  },
  { get: "055:45:55", narrator: "You're reading Mission Control's side of the radio. Jim Lovell, Jack Swigert and Fred Haise are in the spacecraft Odyssey, docked to the lunar module Aquarius. Jack Lousma is CAPCOM: the one person on the ground who talks to the crew. Over the next days other astronauts take turns at that desk." },
  { get: "055:46:01", who: "CC" },
  { get: "055:46:11", who: "CDR", text: "Roger. Sounds good. And this is the crew of Apollo 13 wishing everybody there a nice evening… Good night." },
  { get: "055:46:12", narrator: "“Roger” is radio talk for “message received”. The crew are called “13”, short for Apollo 13." },
  { get: "055:46:30", who: "CC" },
  { get: "055:48:40", who: "CC" },
  { get: "055:48:45", who: "CMP" },
  { get: "055:48:46", who: "CC", text: "- - we'd like you to roll right to 060 and null your rates for photography of the Comet Bennett…" },
  { get: "055:48:47", narrator: "Roll right to 060 and null your rates: turn the ship to 60 degrees and stop it rotating, so the windows face Comet Bennett." },
  { get: "055:49:12", who: "CMP" },
  { get: "055:50:05", who: "CC" },
  { get: "055:51:33", who: "CMP" },
  { get: "055:51:56", who: "CC" },
  { get: "055:52:58", who: "CC", highlight: true },
  { get: "055:53:00", narrator: "A routine chore. Fans inside the two oxygen tanks stir the super-cold contents so the gauges read correctly. Shaft and trunnion are angle settings for the ship's navigation telescope. Both men in this conversation are called Jack." },
  { get: "055:53:06", who: "CMP" },
  { get: "055:53:07", who: "CC" },
  { get: "055:53:12", who: "CMP" },
  { get: "055:54:53", narrator: "55 hours, 54 minutes, 53 seconds. A bang shakes the spacecraft.", highlight: true },
  { get: "055:55:19", who: "LMP", highlight: true },
  { get: "055:55:20", who: "CDR", highlight: true },
  { get: "055:55:28", who: "CC", highlight: true },
  {
    get: "055:55:35", who: "CDR", highlight: true,
    audio: media("houston-problem.mp3", "NASA recording of the exchange", "NASA air-to-ground recording of this exchange (several voices)", 11.5),
  },
  { get: "055:55:36", narrator: "MAIN B BUS UNDERVOLT: the voltage on main bus B has dropped. A bus is a power line; Odyssey has two, A and B, that feed everything on board." },
  {
    get: "055:55:40",
    narrator: "NASA's 1970 transcript, shown here, gives these first words to Haise and Lovell. Later work on the tapes credits the first call, “we've had a problem here”, to Jack Swigert.",
    basedOn: { title: "Apollo 13 Flight Journal, Day 3 part 2", ref: "GET 055:55:19–055:55:35", url: AFJ_URL },
  },
  { get: "055:55:42", who: "CC" },
  { get: "055:55:58", who: "CC" },
  { get: "055:56:10", who: "LMP", text: "Okay. Right now, Houston, the voltage is - is looking good. And we had a pretty large bang associated with the CAUTION AND WARNING there…", highlight: true },
  { get: "055:56:11", narrator: "CAUTION AND WARNING is the panel of alarm lights and the buzzer in the cabin." },
  { get: "055:56:40", who: "CC" },
  {
    get: "055:57:04", who: "LMP",
    text: "Yes. That jolt must have rocked the sensor on - see now - O2 QUANTITY 2. It - was oscillating down around 20 to 60 percent…",
    fixes: [["0^", "O2"], ["6O", "60"]],
  },
  { get: "055:57:05", narrator: "O2 QUANTITY 2 is the gauge for oxygen tank 2 (O2 is the chemical symbol for oxygen)." },
  { get: "055:57:30", who: "CDR" },
  { get: "055:57:31", narrator: "PGNCS, said “pings”, is the Primary Guidance, Navigation and Control System: the main navigation computer and gyroscopes. RESTART means the computer rebooted itself." },
  { get: "055:58:07", who: "LMP" },
  { get: "055:58:08", narrator: "AC 2 is one of the two alternating-current power circuits. “Zip” means zero." },
  { get: "055:58:25", who: "LMP" },
  { get: "055:58:29", who: "CC" },
  { get: "055:58:33", who: "LMP" },
  { get: "055:59:33", who: "CDR" },
  { get: "055:59:38", who: "CC" },
  { get: "056:00:00", narrator: "Around Lousma, flight director Gene Kranz's team is trying to work out whether the readings are a real failure or a fault in the instruments." },
  { get: "056:00:35", who: "CC" },
  { get: "056:00:36", narrator: "Fuel cells make electricity (and drinking water) by combining hydrogen and oxygen. Quad Delta is one of four clusters of small steering thrusters, labelled A to D." },
  { get: "056:00:53", who: "LMP" },
  { get: "056:01:08", who: "CC" },
  { get: "056:03:17", who: "LMP" },
  { get: "056:03:20", who: "CC", fixes: [["tryinp", "trying"]], text: "That's affirmative. We're reading you. We're trying to come up with some good ideas for you." },
  { get: "056:06:57", who: "LMP" },
  { get: "056:08:57", who: "CDR", highlight: true },
  { get: "056:09:04", who: "CC", fixes: [["02", "O2"]], text: "O2 QUANTITY number 2 is zero." },
  { get: "056:09:07", who: "CDR", highlight: true },
  { get: "056:09:22", who: "CC" },
  { get: "056:09:29", who: "CDR", highlight: true },
  { get: "056:09:40", narrator: "It is oxygen. One tank has failed and the other is leaking. Odyssey's fuel cells, which make the ship's electricity and water, need that oxygen to work.", highlight: true },
  { get: "056:13:22", who: "CC" },
  { get: "056:13:30", who: "LMP", text: "It's coming out of window 1, right now, Jack…" },
  { get: "057:24:12", who: "CC", highlight: true },
  { get: "057:24:13", narrator: "LM, said “lem”, is the lunar module: Aquarius, the small lander that was meant to take Lovell and Haise down to the Moon. It has its own oxygen, power and engine." },
  { get: "057:40:00", narrator: "Lovell and Haise float down into Aquarius and power it up. Swigert shuts Odyssey down to save its batteries for the fall back to Earth. The lunar module is now a lifeboat." },
  { get: "061:25:00", narrator: "Using Aquarius's engine, the crew puts Apollo 13 back on a path that will swing around the Moon and fall back towards Earth." },
  { get: "061:28:53", who: "CC" },
  { get: "061:28:54", narrator: "GO means approved. A burn is a firing of a rocket engine." },

  // ---- Tuesday 14 April ----
  { get: "076:40:00", narrator: "Tuesday 14 April. Apollo 13 swings around the far side of the Moon." },
  { get: "076:42:45", who: "CDR", highlight: true },
  { get: "077:41:44", who: "CDR", text: "Hey, if you want to use the 250? There's a beautiful shot of Tsiolkovsky which we very seldom have.", fixes: [["Tsiojkovsky", "Tsiolkovsky"]] },
  { get: "077:41:45", narrator: "The 250 is a camera lens, 250 millimetres long. Tsiolkovsky is a huge crater on the far side of the Moon, named after a Russian space pioneer." },
  { get: "078:02:25", who: "CC" },
  { get: "078:02:26", narrator: "Apollo 12 left a seismometer, an earthquake detector, on the Moon in 1969. Apollo 13's spent booster, the rocket's third stage, was aimed at the Moon so scientists could measure the shaking." },
  { get: "079:25:00", narrator: "Two hours after rounding the Moon, the crew fires Aquarius's engine again, for about four and a half minutes, to speed up the trip home." },
  { get: "079:30:43", who: "CC" },
  { get: "079:33:07", who: "CC", highlight: true },
  { get: "080:20:00", narrator: "New danger: the crew is breathing out carbon dioxide faster than Aquarius's filters can remove it. Odyssey has spare filters, but they are square and Aquarius's sockets are round." },
  {
    get: "080:22:13", who: "CC",
    text: "We wish we could send you a kit and it would be kind of like putting a model airplane together or something. As it turns out, this contraption will look like a mailbox when you get it all put together.",
    fixes: [["Me", "We"], ["cut", "out"]], highlight: true,
  },
  { get: "080:30:28", who: "CDR" },
  { get: "080:30:29", narrator: "Lithium hydroxide canisters are the filters that soak carbon dioxide out of the cabin air." },
  { get: "080:36:25", who: "LMP", text: "There she goes, gang. The Moon.", highlight: true },
  { get: "080:37:33", who: "LMP", highlight: true },
  { get: "081:52:00", narrator: "Deke is Deke Slayton, the head of the astronaut office, who is in Mission Control." },
  { get: "081:53:02", who: "CC" },
  { get: "081:56:39", who: "CC", text: "We think you guys are in great shape all the way around. Why don't you quit worrying and go to sleep." },
  { get: "082:38:12", who: "CMP" },
  { get: "082:38:18", who: "CC" },
  { get: "082:49:32", who: "LMP" },
  { get: "082:52:41", who: "CC" },
  { get: "082:52:42", narrator: "El Lago is a small town next to Mission Control where several astronaut families lived." },
  { get: "083:31:00", narrator: "Fra Mauro, a hilly region of the Moon, is where Lovell and Haise were supposed to land." },
  { get: "083:31:11", who: "LMP", fixes: [["Era", "Fra"]], text: "I can just barely, on the left corner of the Moon now, make out the foothills of Fra Mauro formation. We never did get to see it when we were in close, there.", highlight: true },
  { get: "084:22:52", who: "CC" },
  { get: "084:23:11", who: "LMP" },
  { get: "084:24:09", who: "LMP" },

  // ---- Wednesday 15 April ----
  { get: "089:00:00", narrator: "Wednesday 15 April. Time to build the mailbox. Joe Kerwin is CAPCOM, reading the instructions up step by step." },
  { get: "089:08:15", who: "CDR" },
  { get: "090:10:28", who: "CDR", text: "Okay. That's two lithium hydroxide canisters, one roll of that special gray tape, two LCGs which we're going to use the bags from, one LM cue card…" },
  { get: "090:10:29", narrator: "LCGs are liquid cooling garments: water-cooled long underwear worn under spacesuits. Their storage bags become part of the mailbox. A cue card is a stiff checklist card." },
  { get: "090:34:46", who: "CMP" },
  { get: "090:38:56", who: "CMP" },
  { get: "090:52:38", who: "CMP" },
  {
    get: "091:15:00",
    narrator: "The finished mailbox: Odyssey's square filter, wired into Aquarius with hoses, plastic bags, cardboard and tape.",
    image: media("lm-apparatus.jpg", "Inside the lunar module: hoses and a makeshift filter rigged by the crew", "Inside Aquarius: the improvised filter hoses (NASA AS13-62-9004)"),
    highlight: true,
  },
  { get: "092:41:10", who: "CC" },
  { get: "092:41:48", who: "CMP" },
  { get: "092:45:00", who: "CMP" },
  { get: "092:45:01", narrator: "Frank Borman commanded Apollo 8, the first flight around the Moon, in December 1968. Lovell was on that crew too." },
  { get: "092:50:51", who: "CC" },
  { get: "092:50:58", who: "LMP", highlight: true },
  { get: "094:33:11", who: "LMP" },
  { get: "094:33:21", who: "CC", fixes: [["C02", "CO2"]], text: "We are reading 0.2 on our CO2 sets here, and we're all delighted. It seems to be working fine.", highlight: true },
  { get: "094:33:22", narrator: "CO2 is carbon dioxide. A reading this low means the homemade filter is working." },
  { get: "094:34:25", who: "LMP" },
  { get: "105:00:00", narrator: "Thursday 16 April passes in the cold, with one more short engine burn to fine-tune the path home." },

  // ---- Friday 17 April 1970 ----
  {
    get: "137:40:00", photoBy: "CMP", approx: true,
    image: media("lovell-onboard.jpg", "Jim Lovell in his white flight suit inside the spacecraft"),
    source: photoSource("lovell-onboard.jpg", "Hasselblad film magazine 62/JJ, photographed on board by Jack Swigert during the return; exact time unknown"),
  },
  { get: "137:46:00", narrator: "Friday 17 April. A few hours from Earth. Before re-entry the crew casts off the damaged service module. It will be the first time anyone sees what the explosion did." },
  { get: "138:02:06", who: "CDR" },
  { get: "138:02:07", narrator: "SM SEP: service module separation. The service module held the oxygen tanks, the fuel cells and the main engine." },
  { get: "138:02:09", who: "CC" },
  { get: "138:03:53", who: "CDR" },
  { get: "138:04:46", who: "CDR", highlight: true },
  { get: "138:04:50", who: "CC" },
  { get: "138:04:57", who: "CDR", highlight: true },
  { get: "138:05:22", who: "LMP" },
  { get: "138:05:23", narrator: "SPS is the Service Propulsion System, the main engine; the bell is its nozzle. The high gain antenna is the dish used for long-distance radio." },
  { get: "138:05:31", who: "LMP" },
  { get: "138:05:51", who: "CC", text: "Okay, Jim. We'd like you to get some pictures…" },
  {
    get: "138:06:30", narrator: "One of the crew's photographs of the service module, taken minutes after it was cast off.", highlight: true,
    image: media("service-module.jpg", "The service module drifting away with one whole panel blown off", "The service module after separation, 17 April 1970"),
  },
  { get: "138:09:09", who: "LMP", highlight: true },
  { get: "138:09:38", who: "CDR" },
  { get: "141:28:00", narrator: "Next, the crew climbs back into Odyssey and lets go of Aquarius, the lunar module that kept them alive." },
  { get: "141:29:56", who: "CDR" },
  { get: "141:29:57", narrator: "Jettison means cast off." },
  { get: "141:30:05", who: "CC", highlight: true },
  {
    get: "141:31:00", narrator: "The crew photographs Aquarius as it drifts away.",
    image: media("aquarius-farewell.jpg", "The lunar module Aquarius floating away against black space", "Aquarius after undocking (NASA AS13-59-8566)"),
  },
  { get: "142:22:28", who: "CMP", highlight: true },
  { get: "142:22:36", who: "CDR" },
  { get: "142:22:38", who: "CC" },
  { get: "142:33:18", who: "CMP" },
  { get: "142:33:31", who: "CC" },
  { get: "142:36:18", who: "CC" },
  { get: "142:38:36", who: "CC", text: "LOS in about a minute or minute and a half… and welcome home.", fixes: [["hime", "home"]] },
  { get: "142:38:37", narrator: "LOS means loss of signal: radio contact is about to drop out." },
  { get: "142:39:30", narrator: "Re-entry. The heat of the fall through the atmosphere cuts off every radio signal for several minutes. Mission Control can only wait.", highlight: true },
  { get: "142:46:03", who: "CC" },
  { get: "142:46:08", who: "CMP", highlight: true },
  { get: "142:46:09", narrator: "Drogues are the two small parachutes that steady the capsule before the three main parachutes, the “mains”, open." },
  { get: "142:49:17", who: "CMP" },
  { get: "142:50:06", who: "CC", highlight: true },
  { get: "142:50:30", system: "Recovery, a helicopter from USS Iwo Jima, joined", kind: "join" },
  { get: "142:51:59", who: "R" },
  { get: "142:53:38", who: "R" },
  { get: "142:54:09", who: "R" },
  {
    get: "142:54:41", narrator: "Splashdown in the South Pacific, 142 hours, 54 minutes and 41 seconds after launch.", highlight: true,
    image: media("splashdown.jpg", "The Apollo 13 capsule floating in the ocean after splashdown", "Odyssey in the water, 17 April 1970"),
  },
  {
    get: "142:56:00", narrator: "In Houston, the flight directors applaud.",
    image: media("mocr-celebrates.jpg", "Flight directors in Mission Control applauding and lighting cigars", "Mission Control after splashdown"),
  },
];

const pad = (n: number) => String(n).padStart(2, "0");
function getToCst(get: string): string {
  const [h, m, s] = get.split(":").map(Number);
  const d = new Date(LAUNCH_CST + ((h * 60 + m) * 60 + s) * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

// Stable ids from the mission clock, e.g. "055-55-20-cdr" or "055-54-53-n".
function idFor(p: Pick): string {
  const tag = "narrator" in p ? "n" : "system" in p ? "s" : "photoBy" in p ? "photo" : p.who.toLowerCase();
  return `${p.get.replace(/:/g, "-")}-${tag}`;
}

const tec = parseTEC();
const messages: Message[] = picks.map((p) => {
  const id = idFor(p);
  const t = getToCst(p.get);
  if ("narrator" in p) {
    return {
      id, t, approx: false, from: "narrator", type: p.image ? "image" : "text", text: p.narrator,
      highlight: p.highlight, source: p.basedOn, media: p.image,
    };
  }
  if ("system" in p) return { id, t, approx: false, from: "narrator", type: p.kind, text: p.system };
  if ("photoBy" in p) {
    return {
      id, t, approx: p.approx ?? false, from: speaker(p.photoBy, p.get), type: "image",
      media: p.image, source: p.source, highlight: p.highlight,
    };
  }
  const entry = tec.find((e) => e.get === p.get && e.speaker === p.who);
  if (!entry) throw new Error(`No TEC entry for ${p.who} at ${p.get}`);
  const msg: Message = {
    id, t, approx: false, from: speaker(p.who, p.get), type: p.audio ? "audio" : "text",
    text: p.text ?? entry.text,
    source: { title: TEC_SOURCE, ref: `GET ${p.get}, speaker ${p.who}`, url: TEC_URL },
  };
  if (p.text && p.text !== entry.text) msg.original = entry.text;
  if (p.fixes) msg.fixes = p.fixes;
  if (p.highlight) msg.highlight = true;
  if (p.audio) msg.media = p.audio;
  return msg;
});

const avatar = (file: string, name: string) => media(file, `Official NASA portrait of ${name}`);
// Profile "About" text is our own short background, sourced from the linked biography.
const bio = (page: string, title: string) => ({ title, url: `https://en.wikipedia.org/wiki/${page}` });
const members: Member[] = [
  {
    id: "lovell", name: "Jim Lovell", role: "Commander", initials: "JL", avatar: avatar("lovell-avatar.jpg", "Jim Lovell"),
    about: "Commander of Apollo 13. A US Navy test pilot, he had already flown three times, including Apollo 8, the first crewed flight around the Moon. Apollo 13 was his fourth and last spaceflight.",
    facts: [["Born", "25 March 1928, Cleveland, Ohio"], ["Died", "7 August 2025"], ["Spaceflights", "Gemini 7, Gemini 12, Apollo 8, Apollo 13"]],
    aboutSource: bio("Jim_Lovell", "Jim Lovell, Wikipedia"),
  },
  {
    id: "swigert", name: "Jack Swigert", role: "Command module pilot", initials: "JS", avatar: avatar("swigert-avatar.jpg", "Jack Swigert"),
    about: "Flew Odyssey, the command module. He joined the crew three days before launch, replacing Ken Mattingly, who had been exposed to German measles. Apollo 13 was his only spaceflight.",
    facts: [["Born", "30 August 1931, Denver, Colorado"], ["Died", "27 December 1982"], ["Later", "Elected to the US House of Representatives in 1982, but died before taking office"]],
    aboutSource: bio("Jack_Swigert", "Jack Swigert, Wikipedia"),
  },
  {
    id: "haise", name: "Fred Haise", role: "Lunar module pilot", initials: "FH", avatar: avatar("haise-avatar.jpg", "Fred Haise"),
    about: "Flew Aquarius, the lunar module. He and Lovell were meant to land at Fra Mauro and walk on the Moon. Apollo 13 was his only spaceflight.",
    facts: [["Born", "14 November 1933, Biloxi, Mississippi"], ["Later", "Flew the Space Shuttle Enterprise in its 1977 approach and landing tests"]],
    aboutSource: bio("Fred_Haise", "Fred Haise, Wikipedia"),
  },
  {
    id: "lousma", name: "Jack Lousma", role: "CAPCOM, Houston", initials: "JL", avatar: avatar("lousma-avatar.jpg", "Jack Lousma"),
    about: "An astronaut serving as CAPCOM, the one person in Mission Control who talks to the crew. He was on duty when the tank failed.",
    facts: [["Born", "29 February 1936, Grand Rapids, Michigan"], ["Later", "Flew on Skylab 3 (1973) and commanded STS-3 (1982)"]],
    aboutSource: bio("Jack_R._Lousma", "Jack R. Lousma, Wikipedia"),
  },
  {
    id: "brand", name: "Vance Brand", role: "CAPCOM, Houston", initials: "VB", avatar: avatar("brand-avatar.jpg", "Vance Brand"),
    about: "An astronaut who took turns as CAPCOM during the flight.",
    facts: [["Born", "9 May 1931, Longmont, Colorado"], ["Later", "Flew on Apollo–Soyuz (1975) and commanded three Space Shuttle missions"]],
    aboutSource: bio("Vance_D._Brand", "Vance D. Brand, Wikipedia"),
  },
  {
    id: "kerwin", name: "Joe Kerwin", role: "CAPCOM, Houston", initials: "JK", avatar: avatar("kerwin-avatar.jpg", "Joe Kerwin"),
    about: "A Navy doctor and astronaut who took turns as CAPCOM. He talked the crew through building the carbon dioxide filter and was on duty for splashdown.",
    facts: [["Born", "19 February 1932, Oak Park, Illinois"], ["Later", "First American physician in space, on Skylab 2 (1973)"]],
    aboutSource: bio("Joseph_P._Kerwin", "Joseph P. Kerwin, Wikipedia"),
  },
  {
    id: "houston", name: "Houston", role: "CAPCOM on duty (not named in this part of the record)", initials: "MC", avatar: media("houston-avatar.jpg", "Mission Control in Houston"),
    about: "Mission Control at the Manned Spacecraft Center in Houston, Texas. The transcript labels the ground only as CC (CAPCOM). Where the record doesn't show who was on shift, we don't guess a name.",
    facts: [["Place", "Manned Spacecraft Center, Houston (now Johnson Space Center)"]],
    aboutSource: bio("Christopher_C._Kraft_Jr._Mission_Control_Center", "Mission Control Center, Wikipedia"),
  },
  {
    id: "recovery", name: "Recovery", role: "Helicopter, USS Iwo Jima", initials: "RC",
    about: "A recovery helicopter from USS Iwo Jima, the ship waiting in the South Pacific to pick up the crew.",
    facts: [["Ship", "USS Iwo Jima (LPH-2)"]],
    aboutSource: bio("USS_Iwo_Jima_(LPH-2)", "USS Iwo Jima (LPH-2), Wikipedia"),
  },
];

const event: HistoryEvent & { order: number } = {
  order: 8,
  slug: "apollo13-1970",
  title: "Apollo 13",
  subtitle: "Three astronauts, one bang, and four days to get home. Told from Mission Control's side of the radio.",
  dateLabel: "13–17 April 1970",
  tone: "tense",
  icon: media("patch.png", "Apollo 13 mission patch"),
  wallpaper: media("wall.jpg", "Apollo 13 splashing down in the Pacific, 17 April 1970"),
  pov: ["lousma", "brand", "kerwin", "houston"],
  povLabel: "You're reading Mission Control's side of the radio. CAPCOM's messages appear as sent.",
  viewer: {
    name: "Mission Control",
    detail: "Houston · CAPCOM desk",
    member: "houston",
    avatar: media("houston-avatar.jpg", "Mission Control in Houston"),
  },
  clocks: [
    { id: "cst", label: "Houston" },
    { id: "get", label: "Mission clock", elapsedFrom: "1970-04-11T13:13:00" },
  ],
  members,
  messages,
  whatHappenedNext:
    "The crew was flown to the USS Iwo Jima within the hour. NASA's review board traced the explosion to oxygen tank 2, whose wiring had been damaged by a heater fault before launch; the tanks were redesigned for Apollo 14. Lovell, Swigert and Haise received the Presidential Medal of Freedom. None of them walked on the Moon.",
  sources: [
    { title: TEC_SOURCE, ref: "GET 055:46:01–142:54:09, selected lines (plain text, no copyright asserted by NASA)", url: TEC_URL },
    { title: "Apollo 13 Flight Journal (for context only)", ref: "Corrected transcript and commentary", url: AFJ_URL },
    { title: "NASA photographs and audio via Wikimedia Commons (public domain)", ref: "See each photo's source", url: "https://commons.wikimedia.org/wiki/Category:Apollo_13" },
  ],
  keyMoments: ["055-55-35-cdr", "080-36-25-lmp", "138-04-46-cdr", "141-30-05-cc"],
  suggestedQuestions: [
    { q: "What was the first sign something was wrong?", messageIds: ["055-54-53-n", "055-55-20-cdr", "055-55-35-cdr", "055-56-10-lmp"] },
    { q: "What did the crew see out of the window?", messageIds: ["056-09-07-cdr", "056-09-29-cdr", "056-13-30-lmp"] },
    { q: "How did they fix the carbon dioxide problem?", messageIds: ["080-22-13-cc", "080-37-33-lmp", "090-10-28-cdr", "094-33-21-cc"] },
    { q: "What did the explosion do to the spacecraft?", messageIds: ["138-04-46-cdr", "138-04-57-cdr", "138-05-31-lmp"] },
  ],
};

writeFileSync(join(ROOT, "data", "events", "apollo13-1970.json"), JSON.stringify(event, null, 2) + "\n");
console.log(`Wrote ${messages.length} messages`);
