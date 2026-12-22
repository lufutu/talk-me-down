import { SITUATIONS, type SituationKey } from "../game/situations.ts";

/** Something happened, and Gary wants to know what to do. */
export function SituationCard({
  now,
  onSay,
}: {
  now: { key: SituationKey; left: number };
  /** Without this the choices are there to be read out loud. */
  onSay?: (text: string) => void;
}) {
  const { title, seconds, choices } = SITUATIONS[now.key];
  const share = Math.max(0, now.left / seconds);
  const look =
    "flex min-h-11 flex-1 items-center justify-center rounded-2xl px-3 py-1.5 text-center leading-tight font-bold text-balance big:min-h-14 big:px-5 big:text-xl";
  return (
    <section
      aria-label="Decision"
      className="pop-in pointer-events-auto w-full max-w-xl rounded-3xl bg-paper p-3 flat:flex flat:w-[calc(100%-16rem)] flat:flex-col flat:self-end flat:p-2 big:p-4"
    >
      {/* A flat screen has no room for it, and Gary just said the same. */}
      <h2 className="text-center text-xl leading-none font-bold flat:sr-only big:text-3xl">
        {title}
      </h2>
      <div className="mt-2 h-2.5 flat:order-last flat:mt-1.5 flat:h-1.5 overflow-clip rounded-full bg-ink/15 big:mt-3">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-200 ease-linear ${share < 0.35 ? "bg-hot" : "bg-go"}`}
          style={{ transform: `scaleX(${share})` }}
        />
      </div>
      <div className="mt-2 flex gap-2 flat:mt-0 big:mt-3">
        {choices.map(({ say }) =>
          onSay ? (
            <button
              key={say}
              type="button"
              onClick={() => onSay(say)}
              className={`${look} press bg-pop`}
            >
              {say}
            </button>
          ) : (
            <p key={say} className={`${look} bg-ink text-paper`}>
              “{say}”
            </p>
          ),
        )}
      </div>
    </section>
  );
}
