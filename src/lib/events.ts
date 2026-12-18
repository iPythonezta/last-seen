import type { EventSummary, HistoryEvent } from "../engine/types";
import index from "../../data/events/index.json";

const loaders = import.meta.glob<HistoryEvent>(["../../data/events/*.json", "!../../data/events/index.json"], {
  import: "default",
});

export const library = index as EventSummary[];

export async function loadEvent(slug: string): Promise<HistoryEvent | null> {
  const load = loaders[`../../data/events/${slug}.json`];
  return load ? load() : null;
}
