/**
 * Tells me when the game breaks for somebody, with Sentry. Only the error, the
 * place in the code, the browser and the version go out. The voice, the
 * messages, the names, the link of a flight and the IP address are
 * not saved. Sentry can see which country it was.
 */

/** Where errors go. This address is public, it can only receive. */
const HOME =
  "https://503caec11387c60aa8665ebb72a140ff@o1117262.ingest.us.sentry.io/4512645364514816";
const SITE = "talkmedown.lufutu.com";
const dsn =
  (import.meta.env.VITE_SENTRY_DSN as string | undefined) ??
  // Somebody else's copy of the game should not write to me
  (location.hostname === SITE ? HOME : "");
/** A browser without a screen, run by a script. Often it has no 3D at all. */
const robot = /headless/i.test(navigator.userAgent);

type Part = "start" | "scene" | "voice" | "crew" | "call";

const line =
  dsn &&
  !robot &&
  // On its own, so the game does not wait for it
  import("./sentry.ts").then(({ open }) => open(dsn));

/** For an error that the game catches, so that nobody would hear of it. */
export function report(part: Part, error: unknown) {
  console.warn(error);
  if (!line) return;
  void line
    .then((send) =>
      error instanceof Error
        ? send(error, { tags: { part } })
        : // All of these come from the same line, so sort them by their text
          send(new Error(String(error)), {
            tags: { part },
            fingerprint: [part, String(error)],
          }),
    )
    // Blocked by the browser, and that is fine
    .catch(() => {});
}
