import { useRoute } from "./lib/router";
import { Library } from "./screens/Library";
import { Chat } from "./screens/Chat";

export function App() {
  const route = useRoute();
  return route.name === "event" ? <Chat key={route.slug} slug={route.slug} /> : <Library />;
}
