import { useSyncExternalStore } from "react";

// Desktop gets the two-pane layout (chat list beside the open chat).
const query = "(min-width: 900px)";

export function useWide(): boolean {
  return useSyncExternalStore(
    (l) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", l);
      return () => mq.removeEventListener("change", l);
    },
    () => window.matchMedia(query).matches,
  );
}
