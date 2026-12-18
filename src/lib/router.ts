import { useEffect, useState } from "react";

export type Route = { name: "library" } | { name: "event"; slug: string };

function parse(path: string): Route {
  const m = path.match(/^\/e\/([a-z0-9-]+)\/?$/);
  return m ? { name: "event", slug: m[1] } : { name: "library" };
}

export function navigate(path: string) {
  if (path === location.pathname) return;
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.pathname));
  useEffect(() => {
    const on = () => setRoute(parse(location.pathname));
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return route;
}
