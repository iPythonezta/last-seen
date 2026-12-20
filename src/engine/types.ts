// Single source of truth for the event JSON shape (data/events/<slug>.json).

export type Tone = "tragic" | "tense" | "triumphant" | "quiet";

/**
 * A clock the event can be read in. Times in the JSON are stored as naive
 * local times in the FIRST clock. Other clocks are derived:
 * - offsetMinutes: same instant, shown in another zone (e.g. Cape Race = ship - 110)
 * - elapsedFrom: an elapsed-time clock (e.g. Apollo GET) counted from this naive time in the first clock
 * - dateOnly: show dates, never times (for eras where the records give only days or seasons)
 */
export interface Clock {
  id: string;
  label: string;
  offsetMinutes?: number;
  elapsedFrom?: string;
  dateOnly?: boolean;
}

export interface Member {
  id: string;
  name: string;
  role?: string;
  /** Short label for the avatar, e.g. "JL". Shown when there is no photo. */
  initials?: string;
  /** Profile photo (public domain or licensed), with credit. */
  avatar?: Media;
  /** Profile "About": short background written by us (never presented as the person's words). */
  /** Short name for the header and chat-list preview. Defaults to the first word of name. */
  short?: string;
  about?: string;
  /** Profile facts, e.g. ["Born", "25 March 1928, Cleveland, Ohio"]. */
  facts?: [label: string, value: string][];
  /** Where the About and facts come from. Required when either is present. */
  aboutSource?: { title: string; url: string };
}

export interface Source {
  title: string;
  /** Where in the source: page, log entry, timestamp. */
  ref: string;
  url: string;
}

export interface Media {
  src: string;
  /** Shown under the image in the chat, written by us (not a quote). */
  caption?: string;
  alt: string;
  credit: string;
  license: string;
  sourceUrl: string;
  durationSec?: number;
}

/** "note": a line from a log describing what happened (e.g. "M.G.Y. calling S.O.S."), shown as a centred system line. */
export type MessageType = "text" | "image" | "audio" | "join" | "leave" | "note";

export interface Message {
  id: string;
  /** Naive ISO local time in the event's first clock, e.g. "1970-04-13T21:08:20". */
  t: string;
  approx: boolean;
  /** Member id, or "narrator". */
  from: string;
  type: MessageType;
  /** What the bubble shows. */
  text?: string;
  /**
   * The record exactly as transcribed, when `text` differs from it.
   * `text` must be `original` with words only removed (cuts marked "…"),
   * case/punctuation changed, or listed `fixes` applied.
   */
  original?: string;
  /** Obvious OCR/typo corrections applied to `text`: [asRecorded, corrected]. */
  fixes?: [string, string][];
  /**
   * A modern-English rendering of hard old wording, written by us. Shown under the
   * quote and always labelled as ours: it is never presented as the person's words.
   */
  plain?: string;
  highlight?: boolean;
  source?: Source;
  media?: Media;
  reactions?: string[];
}

export interface SuggestedQuestion {
  q: string;
  /** Pre-baked answer: ids of messages whose text answers it. */
  messageIds: string[];
  note?: string;
}

export interface HistoryEvent {
  slug: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  tone: Tone;
  /**
   * From this moment on (same format as message times), the story turns to killing or death:
   * new messages arrive without the message sound. Tragic stories are silent throughout.
   */
  quietFrom?: string;
  clocks: Clock[];
  members: Member[];
  messages: Message[];
  whatHappenedNext: string;
  sources: Source[];
  suggestedQuestions?: SuggestedQuestion[];
  /** Message ids for the share image, in order. Falls back to the first highlights. */
  keyMoments?: string[];
  /** Group photo. */
  icon?: Media;
  /** Default chat background: a softened period photo. The reader can switch it off. */
  wallpaper?: Media;
  /**
   * Whose phone the reader is looking at: these members' messages show as "sent"
   * (right side, with read ticks). Explained in the group info.
   */
  pov?: string[];
  /** One line explaining the point of view, e.g. "Mission Control's side of the radio". */
  povLabel?: string;
  /** Who the reader is "logged in as": the side whose messages appear as sent. */
  /**
   * Who the reader is "logged in as". `member` links to the member whose profile is "yours";
   * it defaults to the only pov member when there is exactly one.
   */
  viewer?: { name: string; detail: string; avatar?: Media; member?: string };
}

/** Library card data, generated into data/events/index.json by the validator. */
export interface EventSummary {
  slug: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  tone: Tone;
  memberCount: number;
  messageCount: number;
  historySpanMinutes: number;
  iconSrc?: string;
  /** Chat-list preview: a key line from the event, with its sender's full name and avatar. */
  preview?: { from: string; text: string; name?: string; avatar?: string };
}

export const NARRATOR = "narrator";
