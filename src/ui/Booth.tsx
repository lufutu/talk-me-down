/** The stage draws the tower wherever the page has this. */
export const BOOTH = "booth";

/** Room for the tower. He stands behind whatever is under it. */
export function Booth({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`${BOOTH} pointer-events-none absolute ${className}`}
    />
  );
}
