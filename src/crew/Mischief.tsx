import { MaskHappyIcon, XIcon } from "@phosphor-icons/react";
import { useState, type Ref } from "react";
import {
  ALL_PLACES,
  ALL_THINGS,
  PLACES,
  prankText,
  THINGS,
  type Place,
  type Thing,
} from "../game/crew.ts";
import { PLACE_SIGNS, THING_SIGNS } from "../ui/signs.ts";

const TILE =
  "press flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-xs leading-none font-bold";

/** Pick a thing, pick a place, and act as if nothing happened. */
export function Mischief({
  ref,
  onThrow,
}: {
  ref: Ref<HTMLDialogElement>;
  onThrow: (thing: Thing, place: Place) => void;
}) {
  const [thing, setThing] = useState<Thing | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const ready = thing && place;
  return (
    <dialog
      ref={ref}
      aria-label="Mischief"
      onClick={(event) =>
        event.target === event.currentTarget && event.currentTarget.close()
      }
      onClose={() => {
        setThing(null);
        setPlace(null);
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-md overflow-visible rounded-t-[2rem] bg-paper text-ink backdrop:bg-ink/60"
    >
      <div className="grid gap-3 p-3 pb-4">
        <fieldset>
          <legend className="sr-only">What</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {ALL_THINGS.map((key) => {
              const { icon: Sign, color } = THING_SIGNS[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === thing}
                  onClick={() => setThing(key)}
                  className={`${TILE} ${key === thing ? "bg-ink text-paper outline-4 outline-hot" : "bg-ink/85 text-paper"}`}
                >
                  <Sign weight="fill" color={color} className="size-7" />
                  {THINGS[key].the.replace("the ", "").replace(" ball", "")}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset disabled={!thing} className="disabled:opacity-40">
          <legend className="sr-only">Where</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {ALL_PLACES.map((key) => {
              const Sign = PLACE_SIGNS[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === place}
                  onClick={() => setPlace(key)}
                  className={`${TILE} ${key === place ? "bg-pop outline-4 outline-hot" : "bg-ink/10"}`}
                >
                  <Sign weight="fill" className="size-7" />
                  {PLACES[key].name}
                </button>
              );
            })}
          </div>
        </fieldset>
        <button
          type="button"
          disabled={!ready}
          onClick={(event) => {
            if (!ready) return;
            onThrow(thing, place);
            event.currentTarget.closest("dialog")?.close();
          }}
          className="button press flex w-full items-center justify-center gap-2 bg-hot disabled:opacity-40"
        >
          <MaskHappyIcon weight="fill" className="size-7 shrink-0" />
          {ready ? `${prankText(thing, place)}!` : "Pick a thing and a place"}
        </button>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={(event) => event.currentTarget.closest("dialog")?.close()}
        className="press absolute -top-5 right-3 grid size-11 place-items-center rounded-full bg-pop"
      >
        <XIcon weight="bold" className="size-6" />
      </button>
    </dialog>
  );
}
