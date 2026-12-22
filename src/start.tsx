import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import App from "./App.tsx";
import { fail } from "./loading.ts";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);
/** Without 3D there is no game, and a white page explains nothing. */
const sorry = (error: unknown) => {
  console.error(error);
  fail(
    /webgl/i.test(String(error))
      ? "Your browser cannot draw 3D right now. Another browser may work."
      : "Something broke. It was probably Gary.",
  );
};
createRoot(document.getElementById("root")!, {
  onUncaughtError: sorry,
}).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <App />
    </ConvexProvider>
  </StrictMode>,
);
