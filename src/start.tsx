import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { codeHere } from "./crew/room.ts";
import { fail } from "./loading.ts";
import { report } from "./report.ts";

/** Without 3D there is no game, and a white page explains nothing. */
const sorry = (error: unknown) => {
  report("scene", error);
  fail(
    /webgl/i.test(String(error))
      ? "Your browser cannot draw 3D right now. Another browser may work."
      : "Something broke. It was probably Gary.",
  );
};

/** The game, or for a friend with a link the crew's part of it. */
export async function start() {
  const convex = new ConvexReactClient(
    import.meta.env.VITE_CONVEX_URL as string,
  );
  const code = codeHere();
  let page;
  if (code) {
    const { default: Crew } = await import("./crew/Crew.tsx");
    page = <Crew code={code} />;
  } else {
    const { default: App } = await import("./App.tsx");
    page = <App />;
  }
  createRoot(document.getElementById("root")!, {
    onUncaughtError: sorry,
  }).render(
    <StrictMode>
      <ConvexProvider client={convex}>{page}</ConvexProvider>
    </StrictMode>,
  );
}
