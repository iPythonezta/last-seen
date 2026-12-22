import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { HistoryEvent, Message } from "../engine/types";
import { NARRATOR } from "../engine/types";
import { historyRate, toMs, type Mode } from "../engine/timeline";
import { usePlayback } from "../engine/usePlayback";
import { dayKey, formatDate, formatGap, formatOnClock, formatTime } from "../engine/clocks";
import { loadEvent } from "../lib/events";
import { navigate } from "../lib/router";
import { pop, setSoundOn, soundOn } from "../lib/sound";
import { PLAIN_WHY, plainOn, setPlainOn } from "../lib/plain";
import { setWallpaperOn, wallpaperOn } from "../lib/wallpaper";
import { messagesAsText, shareEvent } from "../lib/shareImage";
import { Bubble, TypingBubble } from "../components/Bubble";
import { SourceSheet } from "../components/SourceSheet";
import { track } from "../lib/analytics";
import { Lightbox } from "../components/Lightbox";
import { GroupInfo } from "../components/GroupInfo";
import { ModeSheet, modeLabel } from "../components/ModeSheet";
import { EndCard } from "./EndCard";
import { HistorianFab } from "./Historian";
import { forwardToHistorian, quoteFrom } from "../lib/historian";
import { ThemeToggle } from "../components/ThemeToggle";
import { clearProgress, getProgress, saveProgress } from "../lib/progress";
import { ContactInfo } from "../components/ContactInfo";
import { ChatSearch } from "../components/ChatSearch";
import { MoreIcon, SearchIcon, ShareIcon, SkipIcon, SoundIcon } from "../components/icons";

/** Profile key for the reader's own profile. */
const YOU = "__you";

// Cycle order when tapping the speed button.
const SPEEDS = [1, 1.5, 2, 4, 0.5];

function initialMode(saved?: Mode): Mode {
  const m = new URLSearchParams(location.search).get("mode");
  return m === "live" || m === "highlights" || m === "catchup" ? m : saved ?? "catchup";
}

export function Chat({ slug }: { slug: string }) {
  const [event, setEvent] = useState<HistoryEvent | null | undefined>(undefined);
  useEffect(() => {
    loadEvent(slug).then(setEvent).catch(() => setEvent(null));
  }, [slug]);

  if (event === undefined) return <div className="chat-loading">Opening the records…</div>;
  if (event === null)
    return (
      <div className="chat-loading">
        <p>We couldn't find that chat.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>See all chats</button>
      </div>
    );
  return <ChatRoom event={event} />;
}

function useNow(active: boolean, ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [active, ms]);
  return now;
}

const firstName = (name: string) => name.split(" ")[0];

function ChatRoom({ event }: { event: HistoryEvent }) {
  // Pick up where the reader left off on this device.
  const [saved] = useState(() => getProgress(event.slug));
  const [resumeIndex] = useState(() => (saved?.lastId ? event.messages.findIndex((m) => m.id === saved.lastId) : -1));
  const [mode, setModeState] = useState<Mode>(() => initialMode(saved?.mode));
  const pb = usePlayback(event.messages, mode, resumeIndex);
  const [profile, setProfile] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Message | null>(null);
  const [photo, setPhoto] = useState<Message | null>(null);
  const [info, setInfo] = useState(false);
  // Choosing messages to share: null when not selecting, else the chosen message ids.
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [toast, setToast] = useState("");
  const canHover = useMemo(() => matchMedia("(hover: hover)").matches, []);
  const [modeMenu, setModeMenu] = useState(false);
  // Searching this chat's messages: null when the search bar is closed.
  const [search, setSearch] = useState<string | null>(null);
  // Message to scroll to and flash once it is on screen (after a search or a jump).
  const [focusId, setFocusId] = useState<string | null>(null);
  const [sound, setSound] = useState(soundOn);
  const hasPlain = useMemo(() => event.messages.some((m) => m.plain), [event]);
  const [plain, setPlainState] = useState(plainOn);
  const setPlain = (on: boolean) => { setPlainOn(on); setPlainState(on); };
  const [wall, setWallState] = useState(wallpaperOn);
  const setWall = (on: boolean) => { setWallpaperOn(on); setWallState(on); };

  const members = useMemo(() => new Map(event.members.map((m) => [m.id, m])), [event]);
  const colorOf = useCallback((id: string) => Math.max(0, event.members.findIndex((m) => m.id === id)) % 6, [event]);
  const pov = useMemo(() => new Set(event.pov ?? []), [event]);
  // The reader's own profile: the member they read as, or one built from the viewer if none is linked.
  const youMember = useMemo(() => {
    const v = event.viewer;
    if (!v) return undefined;
    const id = v.member ?? (event.pov?.length === 1 ? event.pov[0] : undefined);
    const linked = id ? event.members.find((m) => m.id === id) : undefined;
    return { ...(linked ?? { id: "you", name: v.name }), name: v.name, role: v.detail, avatar: v.avatar ?? linked?.avatar };
  }, [event]);
  const primary = event.clocks[0];
  const tragic = event.tone === "tragic";

  const flash = (text: string) => { setToast(text); setTimeout(() => setToast(""), 2600); };
  const chosenMessages = (ids: Set<string>) => event.messages.filter((m) => ids.has(m.id));
  const startSelect = (m: Message) => { pb.pause(); setSheet(null); setSelected(new Set([m.id])); };
  // Press and hold a message (touch screens) to start selecting, as in a messaging app.
  const press = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null);
  const pressStart = (e: ReactPointerEvent, m: Message) => {
    if (e.pointerType === "mouse" || selected) return;
    const p = { x: e.clientX, y: e.clientY, fired: false, timer: 0 };
    p.timer = window.setTimeout(() => { p.fired = true; navigator.vibrate?.(15); startSelect(m); }, 450);
    press.current = p;
  };
  const pressMove = (e: ReactPointerEvent) => {
    const p = press.current;
    if (p && !p.fired && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) { clearTimeout(p.timer); press.current = null; }
  };
  const pressEnd = () => { const p = press.current; if (p && !p.fired) { clearTimeout(p.timer); press.current = null; } };
  const toggleSelect = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const shareChosen = async (msgs: Message[]) => {
    if (!msgs.length) return;
    try {
      const how = await shareEvent(event, msgs);
      if (how === "downloaded") flash("Image saved to your downloads");
      setSelected(null);
    } catch {
      flash("Couldn't make the image. Try copying the text instead.");
    }
  };
  const shareMoments = async () => {
    try {
      if ((await shareEvent(event)) === "downloaded") flash("Image of the key moments saved to your downloads");
    } catch {
      flash("Couldn't make the image.");
    }
  };
  const copyChosen = async (msgs: Message[]) => {
    try {
      await navigator.clipboard.writeText(messagesAsText(event, msgs));
      flash(msgs.length === 1 ? "Message copied, with its source" : `${msgs.length} messages copied, with sources`);
      setSelected(null);
    } catch {
      flash("Couldn't copy on this device");
    }
  };

  const setMode = (m: Mode) => {
    if (m !== mode) track(`mode-${m}`);
    setModeState(m);
    setModeMenu(false);
    const url = new URL(location.href);
    url.searchParams.set("mode", m);
    history.replaceState(null, "", url);
  };

  // Messages on screen: everything read so far that belongs to this mode's schedule.
  const readUpTo = pb.shown > 0 ? pb.steps[pb.shown - 1].index : -1;
  const inSchedule = useMemo(() => new Set(pb.steps.map((s) => s.index)), [pb.steps]);
  // Highlights skips messages. Each run of skipped messages is a gap, named by the highlight after it;
  // the reader can open a gap to read what was skipped, in place.
  const hl = mode === "highlights";
  const gapOf = useMemo(() => {
    const out = new Array<number>(event.messages.length).fill(-1);
    let next = -1;
    for (let i = event.messages.length - 1; i >= 0; i--) {
      if (inSchedule.has(i)) next = i;
      else out[i] = next;
    }
    return out;
  }, [event, inSchedule]);
  const [openGaps, setOpenGaps] = useState<Set<number>>(() => new Set());
  const visible = event.messages
    .map((msg, index) => ({ msg, index }))
    .filter(({ index }) => index <= readUpTo && (!hl || inSchedule.has(index) || openGaps.has(gapOf[index])));
  const gapSize = (key: number) => gapOf.reduce((n, g) => n + (g === key ? 1 : 0), 0);
  // Opening or closing a gap changes the list above the reader, not at its end: don't jump or count it as new.
  const toggleGap = (key: number) => {
    const size = gapSize(key);
    stick.current = false;
    prevCount.current += openGaps.has(key) ? -size : size;
    setOpenGaps((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // A soft pop for each new message, like a real chat (never in tragic events, nor once a story turns to killing).
  const lastPopped = useRef(readUpTo);
  useEffect(() => {
    if (readUpTo > lastPopped.current && !tragic) {
      const m = event.messages[readUpTo];
      const quiet = event.quietFrom !== undefined && m.t >= event.quietFrom;
      if (m.from !== NARRATOR && !quiet) pop(pov.has(m.from) ? "out" : "in");
    }
    lastPopped.current = readUpTo;
  }, [readUpTo, event, pov, tragic]);

  // History clock: ticks forward from the last message, never past the next one.
  useEffect(() => {
    saveProgress(event.slug, {
      lastId: pb.readIndex >= 0 ? event.messages[pb.readIndex].id : null,
      read: pb.readIndex + 1,
      finished: pb.done,
      mode,
    });
  }, [pb.readIndex, pb.done, mode, event]);

  // Usage counts: reaching the end of a chat, and opening a message's source.
  const wasDone = useRef(pb.done);
  useEffect(() => {
    if (pb.done && !wasDone.current) track("finish");
    wasDone.current = pb.done;
  }, [pb.done]);
  useEffect(() => {
    if (sheet) track("source");
  }, [sheet]);

  // Where the reader left off, when we resumed part-way through. Cleared when they start over.
  const [resumeAt, setResumeAt] = useState(() => (resumeIndex >= 0 && !saved?.finished ? resumeIndex : -1));
  const restart = () => {
    clearProgress(event.slug);
    setResumeAt(-1);
    pb.restart();
  };
  const resumeNext = resumeAt >= 0 ? event.messages[resumeAt + 1] : undefined;
  const resumeMarker = resumeNext && (
    <div className="resume-row" key="resume">
      <div className="resume-card" role="note">
        <strong>You left off here</strong>
        <span>
          Last time you read {resumeAt + 1} of {event.messages.length} messages. The chat carries on below from{" "}
          {formatTime(resumeNext.t, primary, resumeNext.approx)}, {formatDate(resumeNext.t, primary)}.
        </span>
        <button type="button" onClick={restart}>Start from the beginning</button>
      </div>
    </div>
  );
  const markerInList = resumeAt >= 0 && visible.some((v) => v.index > resumeAt);

  const now = useNow(pb.playing && !pb.done);
  const lastMsg = visible[visible.length - 1]?.msg ?? event.messages[0];
  const nextMsg = pb.steps[pb.shown]?.msg;
  let historyMs = toMs(lastMsg.t);
  if (pb.playing && nextMsg && visible.length) {
    const advanced = (now - pb.lastShownAt) * historyRate(mode) * pb.speed;
    historyMs = Math.min(historyMs + advanced, toMs(nextMsg.t));
  }

  // Stick to the bottom unless the reader scrolled up.
  const listRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastTop = useRef(0);
  const [unseen, setUnseen] = useState(0);
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    // Programmatic scrolls only go down; an upward scroll means the reader is looking back.
    if (el.scrollTop < lastTop.current - 4 && !atBottom) stick.current = false;
    if (atBottom) {
      stick.current = true;
      setUnseen(0);
    }
    lastTop.current = el.scrollTop;
  };
  const scrollToBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
  }, []);
  const prevCount = useRef(0);
  useLayoutEffect(() => {
    const added = visible.length - prevCount.current;
    prevCount.current = visible.length;
    if (stick.current) scrollToBottom();
    else if (added > 0) setUnseen((n) => n + added);
  }, [visible.length, pb.typing, pb.done, scrollToBottom]);

  // Jump to a message: show everything up to it (pausing there) and scroll it into view.
  const goTo = (index: number) => {
    const msg = event.messages[index];
    setSearch(null);
    if (mode === "highlights" && !inSchedule.has(index)) setMode("catchup");
    if (index > readUpTo) pb.jumpTo(index);
    stick.current = false;
    setFocusId(msg.id);
  };
  // Opened from a Historian quote (/e/slug?m=id): go straight to that message.
  useEffect(() => {
    const url = new URL(location.href);
    const id = url.searchParams.get("m");
    if (!id) return;
    url.searchParams.delete("m");
    history.replaceState(null, "", url);
    const index = event.messages.findIndex((m) => m.id === id);
    if (index !== -1) goTo(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // "Ask Historian" prompts under up to five key moments, spread through the story.
  const keyMoments = useMemo(() => {
    const all = event.keyMoments ?? [];
    const n = Math.min(5, all.length);
    return new Set(Array.from({ length: n }, (_, i) => all[n === 1 ? 0 : Math.round((i * (all.length - 1)) / (n - 1))]));
  }, [event]);
  const askAbout = (m: Message) => {
    const q = quoteFrom(event, m.id);
    if (q) { pb.pause(); forwardToHistorian(q); }
  };
  const showAll = () => {
    track("mode-all");
    pb.jumpTo(event.messages.length - 1);
    stick.current = true;
  };
  useEffect(() => {
    if (!focusId) return;
    const list = listRef.current;
    const center = () => list?.querySelector(`[data-mid="${CSS.escape(focusId)}"]`)?.lastElementChild?.scrollIntoView({ block: "center" });
    center();
    // Photos above the message load late and push it down: centre it again as each one arrives.
    list?.addEventListener("load", center, true);
    const t = window.setTimeout(() => setFocusId(null), 2200);
    return () => {
      list?.removeEventListener("load", center, true);
      window.clearTimeout(t);
    };
  }, [focusId, visible.length]);

  const typingMember = pb.typing ? members.get(pb.typing) : undefined;
  const recording = !!pb.typing && nextMsg?.type === "audio";
  // A wait of more than 10 seconds: say when the next message comes and offer to bring it now.
  const waitingLong = !pb.done && pb.playing && (pb.steps[pb.shown]?.waitMs ?? 0) / pb.speed > 10_000 && pb.remainingMs > 1_500;

  let status: React.ReactNode;
  if (typingMember) status = <em>{typingMember.name} is {recording ? "recording audio" : "typing"}…</em>;
  else {
    // Members appear in the header once they have spoken, so people visibly join the group.
    const spoken = new Set(visible.map((v) => v.msg.from));
    const present = event.members.filter((m) => spoken.has(m.id));
    const firsts = present.map((m) => m.short ?? firstName(m.name));
    // Two people with the same first name (Jack Swigert, Jack Lousma) get a last initial.
    const label = (name: string, i: number) =>
      firsts.filter((f) => f === firsts[i]).length > 1 ? `${firsts[i]} ${name.split(" ").at(-1)?.[0] ?? ""}.` : firsts[i];
    status = present.length ? present.map((m, i) => label(m.name, i)).join(", ") : "tap here for group info";
  }

  return (
    <div
      className={`chat tone-${event.tone}${wall && event.wallpaper ? " has-wall" : ""}`}
      style={wall && event.wallpaper ? ({ "--wall-img": `url("${event.wallpaper.src}")` } as CSSProperties) : undefined}
    >
      <header className="chat-head">
        <button type="button" className="icon-btn chat-back" onClick={() => navigate("/")} aria-label="Back to chats">
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" fill="currentColor" /></svg>
        </button>
        <button type="button" className="chat-id" onClick={() => setInfo(true)} aria-label="Group info">
          {event.icon ? <img className="chat-icon" src={event.icon.src} alt="" /> : <span className="chat-icon" />}
          <span className="chat-title">
            <strong>{event.title}</strong>
            <span className="chat-status">{status}</span>
          </span>
        </button>
        <div className="head-actions">
          {!pb.done && (
            <button type="button" className="head-pill" onClick={showAll} title="Show every message at once">
              <SkipIcon />
              Show all
            </button>
          )}
          <button type="button" className="icon-btn" onClick={() => setSearch("")} aria-label="Search this chat" title="Search">
            <SearchIcon />
          </button>
          {!tragic && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => { setSoundOn(!sound); setSound(!sound); }}
              aria-label={sound ? "Mute message sounds" : "Turn on message sounds"}
              title={sound ? "Mute" : "Unmute"}
              aria-pressed={sound}
            >
              <SoundIcon on={sound} />
            </button>
          )}
          <button type="button" className="icon-btn head-share" onClick={shareMoments} aria-label="Share the key moments as an image" title="Share key moments">
            <ShareIcon />
          </button>
          <ThemeToggle />
          <button type="button" className="icon-btn" onClick={() => setInfo(true)} aria-label="Group info and sources" title="Group info">
            <MoreIcon />
          </button>
        </div>
      </header>

      {search !== null && (
        <ChatSearch
          event={event}
          query={search}
          setQuery={setSearch}
          readUpTo={readUpTo}
          clock={primary}
          nameOf={(id) => (id === NARRATOR ? "Narrator" : members.get(id)?.name ?? id)}
          onPick={goTo}
          onClose={() => setSearch(null)}
        />
      )}

      <div className="pinned" aria-label="Time in history">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M16 3l5 5-2 1-3 3 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 3-3z" fill="currentColor" /></svg>
        {event.clocks.map((c) => (
          <span key={c.id} className="clock">
            <span className="clock-label">{c.label}</span>
            <span className="clock-time">{formatOnClock(historyMs, c, true)}</span>
          </span>
        ))}
      </div>

      <div className="chat-body">
        <div className="chat-list" ref={listRef} onScroll={onScroll}>
          <div className="system-row">
            <div className="notice">
              <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
              Every message here comes from the original record. Tap any message to see its source. {canHover ? "Hover over a message and click the arrow to share it." : "Press and hold a message to share it."} Context comes only from the Narrator.
            </div>
          </div>
          {hasPlain && (
            <div className="system-row">
              <div className="plain-notice">
                <p><strong>Plain English</strong> {PLAIN_WHY}</p>
                <button type="button" className="plain-switch" aria-pressed={plain} onClick={() => setPlain(!plain)}>
                  {plain ? "Hide our wording" : "Show our wording"}
                </button>
              </div>
            </div>
          )}
          {event.viewer && (
            <div className="system-row">
              <button type="button" className="viewer-pill" onClick={() => setProfile(YOU)} aria-label={`Your profile: reading as ${event.viewer.name}`}>
                {event.viewer.avatar && <img src={event.viewer.avatar.src} alt="" width={20} height={20} />}
                <span>You're reading as <strong>{event.viewer.name}</strong>. Their messages appear on the right, as sent.</span>
              </button>
            </div>
          )}
          {hl && (
            <div className="system-row">
              <div className="hl-intro">
                <p><strong>★ Highlights</strong> The {event.messages.filter((m) => m.highlight).length} key moments of the story, with the Narrator's context. The marks between them show what we skipped: tap one to read it.</p>
                <button type="button" onClick={() => setMode("catchup")}>Read the whole story instead</button>
              </div>
            </div>
          )}
          {visible.map(({ msg, index }, i) => {
            const prev = visible[i - 1]?.msg;
            // Highlights: a closed gap just before this message, or the start of an opened one.
            const gapKey = hl ? (inSchedule.has(index) ? index : gapOf[index]) : -1;
            const prevGapKey = i > 0 ? (inSchedule.has(visible[i - 1].index) ? -2 : gapOf[visible[i - 1].index]) : -2;
            const closedGap = hl && inSchedule.has(index) && !openGaps.has(index) && index > 0 && gapOf[index - 1] === index;
            const openedGapStart = hl && !inSchedule.has(index) && gapKey !== prevGapKey;
            const prevKept = closedGap ? pb.steps.slice().reverse().find((st) => st.index < index)?.msg : undefined;
            const newDay = !prev || dayKey(prev.t) !== dayKey(msg.t);
            const first = !prev || prev.from !== msg.from || prev.type === "join" || prev.type === "note" || newDay;
            const mine = pov.has(msg.from);
            const read = mine && visible.slice(i + 1).some((v) => !pov.has(v.msg.from) && v.msg.from !== NARRATOR);
            return (
              <div
                key={msg.id}
                data-mid={msg.id}
                className={`msg-wrap${hl && !inSchedule.has(index) ? " is-skipped" : ""}${selected?.has(msg.id) ? " is-selected" : ""}${focusId === msg.id ? " is-found" : ""}`}
                onClickCapture={(e) => {
                  if (press.current?.fired) { e.stopPropagation(); e.preventDefault(); press.current = null; return; }
                  if (selected) { e.stopPropagation(); e.preventDefault(); toggleSelect(msg.id); }
                }}
                onPointerDown={(e) => pressStart(e, msg)}
                onPointerMove={pressMove}
                onPointerUp={pressEnd}
                onPointerCancel={pressEnd}
                onContextMenu={(e) => { if (press.current) e.preventDefault(); }}
              >
                {resumeAt >= 0 && index > resumeAt && (visible[i - 1]?.index ?? -1) <= resumeAt && resumeMarker}
                {closedGap && (
                  <div className="system-row">
                    <button type="button" className="gap-mark" onClick={() => toggleGap(index)} aria-expanded="false">
                      <span>{gapSize(index)} messages skipped{prevKept && toMs(msg.t) - toMs(prevKept.t) >= 60_000 ? ` · ${formatGap(toMs(msg.t) - toMs(prevKept.t))}` : ""}</span>
                      <small>Tap to read them</small>
                    </button>
                  </div>
                )}
                {openedGapStart && (
                  <div className="system-row">
                    <button type="button" className="gap-mark gap-open" onClick={() => toggleGap(gapKey)} aria-expanded="true">
                      <span>{gapSize(gapKey)} skipped messages</span>
                      <small>Hide them</small>
                    </button>
                  </div>
                )}
                {newDay && <div className="system-row"><span className="day-pill">{formatDate(msg.t, primary)}</span></div>}
                <Bubble
                  msg={msg}
                  member={members.get(msg.from)}
                  colorIndex={colorOf(msg.from)}
                  clock={primary}
                  mine={mine}
                  first={first}
                  read={read}
                  showPlain={plain}
                  onOpen={setSheet}
                  onImage={setPhoto}
                  onProfile={setProfile}
                  onForward={selected ? undefined : startSelect}
                />
                {keyMoments.has(msg.id) && !selected && (
                  <div className="system-row">
                    <button type="button" className="h-ask-pill" onClick={() => askAbout(msg)}>
                      <img src="/historian.svg" alt="" width={22} height={22} />
                      Unsure what this means? <strong>Ask Historian</strong>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {!markerInList && visible.length > 0 && resumeMarker}
          {pb.typing && (
            <TypingBubble member={typingMember} colorIndex={colorOf(pb.typing)} mine={pov.has(pb.typing)} recording={recording} />
          )}
          {pb.done && <EndCard event={event} onRestart={restart} />}
        </div>

        {unseen > 0 && !pb.done && (
          <button type="button" className="fab-down" onClick={() => { stick.current = true; setUnseen(0); scrollToBottom(); }} aria-label={`${unseen} new messages`}>
            <span className="fab-badge">{unseen}</span>
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}

        {!selected && <HistorianFab story={event.slug} raised={unseen > 0 && !pb.done} />}

        {waitingLong && nextMsg && (
          <div className="skip-chip" role="status">
            <span>Next message at {formatOnClock(toMs(nextMsg.t), primary)} · in {formatWait(pb.remainingMs)}</span>
            <button type="button" onClick={pb.next}>Show it now</button>
          </div>
        )}
      </div>

      {selected ? (
        <footer className="dock select-bar" aria-label="Share selected messages">
          <button type="button" className="dock-btn" onClick={() => setSelected(null)} aria-label="Cancel selection">
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
          <span className="select-count" aria-live="polite">
            {selected.size ? `${selected.size} selected` : "Tap messages to select"}
          </span>
          <button type="button" className="select-act" disabled={!selected.size} onClick={() => copyChosen(chosenMessages(selected))}>
            Copy text
          </button>
          <button type="button" className="select-act select-share" disabled={!selected.size} onClick={() => shareChosen(chosenMessages(selected))}>
            Share
          </button>
        </footer>
      ) : (
      <footer className="dock">
        <div className="dock-field">
          <button type="button" className="dock-btn" onClick={() => setModeMenu(true)} aria-label={`Playback mode: ${modeLabel(mode)}. Change`} aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 6h16M4 12h10M4 18h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="18" cy="16" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
          <button type="button" className="dock-mode" onClick={() => setModeMenu(true)}>
            <strong>{modeLabel(mode)}</strong>
            <span>{pb.done ? "The end" : `${event.viewer ? `Reading as ${event.viewer.name}` : "Read only"} · ${pb.shown} of ${pb.steps.length}`}</span>
          </button>
          <button
            type="button"
            className="dock-btn dock-speed"
            onClick={() => pb.setSpeed(SPEEDS[(SPEEDS.indexOf(pb.speed) + 1) % SPEEDS.length])}
            aria-label={`Speed ${pb.speed}x`}
          >
            {pb.speed}×
          </button>
          <button type="button" className="dock-btn" onClick={pb.next} disabled={pb.done} aria-label="Next message">
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M5 5.5v13l9-6.5zM16 5.5h2.5v13H16z" fill="currentColor" /></svg>
          </button>
        </div>
        <button
          type="button"
          className="dock-play"
          onClick={pb.done ? restart : pb.playing ? pb.pause : pb.play}
          aria-label={pb.done ? "Read again" : pb.playing ? "Pause" : "Play"}
        >
          {pb.done ? (
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor" /></svg>
          ) : pb.playing ? (
            <svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.1v13.8L19 12z" fill="currentColor" /></svg>
          )}
        </button>
      </footer>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}

      {modeMenu && <ModeSheet mode={mode} onPick={setMode} onShowAll={pb.done ? undefined : () => { setModeMenu(false); showAll(); }} onClose={() => setModeMenu(false)} />}
      {info && <GroupInfo event={event} colorOf={colorOf} plain={hasPlain ? { on: plain, set: setPlain } : undefined} wallpaper={event.wallpaper ? { on: wall, set: setWall } : undefined} onClose={() => setInfo(false)} onProfile={(id) => { setInfo(false); setProfile(id); }} />}
      {profile === YOU && youMember && event.viewer && (
        <ContactInfo
          member={youMember}
          colorIndex={colorOf(youMember.id)}
          messageCount={event.messages.filter((m) => pov.has(m.from)).length}
          sentByViewer
          you={{
            name: event.viewer.name,
            detail: event.viewer.detail,
            povMembers: event.members.filter((m) => pov.has(m.id)),
            onMember: setProfile,
          }}
          onClose={() => setProfile(null)}
        />
      )}
      {profile && profile !== YOU && members.get(profile) && (
        <ContactInfo
          member={members.get(profile)!}
          colorIndex={colorOf(profile)}
          messageCount={event.messages.filter((m) => m.from === profile).length}
          sentByViewer={pov.has(profile)}
          onClose={() => setProfile(null)}
        />
      )}
      {photo && (
        <Lightbox msg={photo} member={members.get(photo.from)} clock={primary} onClose={() => setPhoto(null)} onInfo={() => { setSheet(photo); setPhoto(null); }} />
      )}
      {sheet && (
        <SourceSheet
          msg={sheet}
          member={members.get(sheet.from)}
          clocks={event.clocks}
          onClose={() => setSheet(null)}
          onShare={() => { const m = sheet; setSheet(null); shareChosen([m]); }}
          onSelect={() => startSelect(sheet)}
          onAsk={() => { const m = sheet; setSheet(null); askAbout(m); }}
        />
      )}
    </div>
  );
}

function formatWait(ms: number) {
  const s = Math.ceil(ms / 1000);
  if (s >= 86_400) return `${Math.floor(s / 86_400)} d ${Math.floor((s % 86_400) / 3600)} h`;
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
}
