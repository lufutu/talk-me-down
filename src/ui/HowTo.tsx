import { TireIcon, XIcon } from "@phosphor-icons/react";
import type { ReactNode, Ref } from "react";

function Step({ picture, children }: { picture: ReactNode; children: string }) {
  return (
    <li className="flex flex-1 items-center gap-3 rounded-3xl bg-ink p-3 text-paper big:flex-col big:p-4">
      <div className="grid h-20 w-28 shrink-0 place-items-center big:h-28 big:w-full">
        {picture}
      </div>
      <p className="text-lg leading-tight font-bold text-balance big:text-center">
        {children}
      </p>
    </li>
  );
}
const said = (words: string) => (
  <span className="rounded-2xl rounded-bl-none bg-paper px-3 py-1.5 leading-tight font-bold text-ink">
    {words}
  </span>
);

/** How to play, in 4 pictures. */
export function HowTo({ ref }: { ref: Ref<HTMLDialogElement> }) {
  return (
    <dialog
      ref={ref}
      aria-label="How to play"
      // A click next to it closes it
      onClick={(event) =>
        event.target === event.currentTarget && event.currentTarget.close()
      }
      className="m-auto w-[calc(100%-1.5rem)] max-w-4xl overflow-visible rounded-[2rem] bg-paper text-ink backdrop:bg-ink/60 open:pop-in"
    >
      <div className="p-3 big:p-5">
        <ol className="flex flex-col gap-2 big:flex-row flat:flex-row big:gap-3">
          <Step picture={said("“Turn left!”")}>Gary does what you say</Step>
          <Step
            picture={
              <svg viewBox="0 0 100 90" className="h-full" aria-hidden>
                <path d="M44 4h12v24H44Z" fill="var(--color-paper)" />
                <path
                  d="M50 34V88"
                  stroke="var(--color-paper)"
                  strokeOpacity="0.6"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                />
                <path
                  d="M50 50l12 25-12-6-12 6Z"
                  fill="var(--color-hot)"
                  stroke="var(--color-ink)"
                  strokeWidth="3"
                />
              </svg>
            }
          >
            Keep the arrow on the line
          </Step>
          <Step picture={said("“Dodge!”")}>Stay out of trouble</Step>
          <Step
            picture={
              <span className="flex flex-col items-center gap-1">
                {said("“Wheels down!”")}
                <TireIcon weight="fill" className="size-9 big:size-12" />
              </span>
            }
          >
            Then land
          </Step>
        </ol>
        <p className="mt-3 text-center text-sm leading-tight font-medium text-balance">
          Talk to Gary in English. Your voice goes to AssemblyAI to be turned
          into text.
        </p>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={(event) => event.currentTarget.closest("dialog")?.close()}
        className="press absolute -top-3 -right-2 grid size-12 place-items-center rounded-full bg-pop"
      >
        <XIcon weight="bold" className="size-6" />
      </button>
    </dialog>
  );
}
