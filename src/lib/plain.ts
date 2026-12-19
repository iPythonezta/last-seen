// Reader preference: show our plain-English rewording under hard old quotes. Off unless the reader turns it on.
const KEY = "lastseen:plain";

export function plainOn(): boolean {
  return localStorage.getItem(KEY) === "on";
}

export function setPlainOn(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
}

/** Why the plain lines exist, shown wherever the reader can switch them on or off. */
export const PLAIN_WHY =
  "These quotes come from Victorian English translations, which can be hard to read today. We've written a plain-English version of each one in our own words. Turn it on to see it under each quote. The original wording always stays as it is.";
