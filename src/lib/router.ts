import { useEffect, useState } from "react";

export type Route = { name: "library" } | { name: "event"; slug: string } | { name: "historian"; story?: string } | { name: "admin" };

function parse(path: string, search = ""): Route {
  if (/^\/admin\/?$/.test(path)) return { name: "admin" };
  if (/^\/historian\/?$/.test(path)) {
    const story = new URLSearchParams(search).get("story");
    return { name: "historian", story: story && /^[a-z0-9-]+$/.test(story) ? story : undefined };
  }
  const m = path.match(/^\/e\/([a-z0-9-]+)\/?$/);
  return m ? { name: "event", slug: m[1] } : { name: "library" };
}

export function navigate(path: string) {
  if (path === location.pathname + location.search) return;
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.pathname, location.search));
  useEffect(() => {
    const on = () => setRoute(parse(location.pathname, location.search));
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return route;
}
