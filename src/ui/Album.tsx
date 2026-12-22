import { FilmSlateIcon, QuestionMarkIcon, XIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { ALL_ENDINGS, ENDINGS, type EndingKey } from "../game/endings.ts";
import { ENDING_SIGNS } from "./signs.ts";

/** All the ways a flight can end. The ones to find only give a hint. */
export function Album({ seen }: { seen: readonly EndingKey[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<EndingKey>(
    seen.at(-1) ?? ALL_ENDINGS[0],
  );
  const found = new Set(seen);
  const { title, note, hint } = ENDINGS[picked];
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`${seen.length} of ${ALL_ENDINGS.length} endings`}
        className="press flex h-11 items-center gap-1.5 rounded-2xl bg-pop px-3 font-bold text-ink tabular-nums big:text-xl"
      >
        <FilmSlateIcon weight="fill" className="size-5 big:size-6" />
        {seen.length}/{ALL_ENDINGS.length}
      </button>
      <dialog
        ref={dialog}
        aria-label="Endings"
        // A click next to it closes it
        onClick={(event) =>
          event.target === event.currentTarget && event.currentTarget.close()
        }
        className="m-auto w-[calc(100%-1.5rem)] max-w-2xl overflow-visible rounded-[2rem] bg-paper text-ink backdrop:bg-ink/60 open:pop-in"
      >
        <div className="p-3 big:p-5">
          <ul className="grid max-h-[55dvh] grid-cols-[repeat(auto-fill,minmax(2.9rem,1fr))] gap-1.5 overflow-y-auto p-1">
            {ALL_ENDINGS.map((key) => {
              const has = found.has(key);
              const { icon: Sign, color } = ENDING_SIGNS[ENDINGS[key].of];
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => setPicked(key)}
                    aria-pressed={key === picked}
                    aria-label={has ? ENDINGS[key].title : ENDINGS[key].hint}
                    className={`press grid aspect-square w-full place-items-center rounded-2xl ${has ? "bg-ink" : "bg-ink/10 text-ink/35"} ${key === picked ? "outline-3 outline-hot" : ""}`}
                  >
                    {has ? (
                      <Sign weight="fill" color={color} className="size-7" />
                    ) : (
                      <QuestionMarkIcon weight="bold" className="size-5" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <p
            key={picked}
            aria-live="polite"
            className="pop-in mt-3 grid min-h-14 content-center text-center leading-tight"
          >
            {found.has(picked) ? (
              <>
                <span className="text-xl font-bold big:text-2xl">{title}</span>
                <span className="font-medium text-balance">{note}</span>
              </>
            ) : (
              <span className="text-lg font-bold text-balance">{hint}</span>
            )}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          className="press absolute -top-3 -right-2 grid size-12 place-items-center rounded-full bg-pop"
        >
          <XIcon weight="bold" className="size-6" />
        </button>
      </dialog>
    </>
  );
}
