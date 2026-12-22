import {
  CheckIcon,
  CopyIcon,
  ShareNetworkIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useMemo, useState, type Ref } from "react";
import { renderSVG } from "uqr";
import { JOB_SIGNS } from "../ui/signs.ts";
import { linkFor, type Member, type Room } from "./room.ts";

/** A code for their cameras, a link for everybody else, and who is here. */
export function Invite({
  ref,
  room,
  crew,
}: {
  ref: Ref<HTMLDialogElement>;
  room: Room;
  crew: Member[];
}) {
  const [copied, setCopied] = useState(false);
  const link = linkFor(room);
  const picture = useMemo(
    () =>
      `data:image/svg+xml,${encodeURIComponent(
        renderSVG(link, { border: 1, blackColor: "#23298c" }),
      )}`,
    [link],
  );
  const share = async () => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        return await navigator.share({
          title: "Talk Me Down",
          text: "Help me land this plane. Or do not.",
          url: link,
        });
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // They changed their mind
    }
  };
  const Send = copied
    ? CheckIcon
    : matchMedia("(pointer: coarse)").matches
      ? ShareNetworkIcon
      : CopyIcon;
  return (
    <dialog
      ref={ref}
      aria-label="Bring friends"
      onClick={(event) =>
        event.target === event.currentTarget && event.currentTarget.close()
      }
      className="m-auto w-[calc(100%-1.5rem)] max-w-sm overflow-visible rounded-[2rem] bg-paper text-ink backdrop:bg-ink/60 open:pop-in flat:max-w-2xl"
    >
      <div className="flex flex-col items-center gap-3 p-4 flat:flex-row">
        <img
          src={picture}
          alt="QR code of the link"
          className="w-52 shrink-0 rounded-2xl big:w-60"
        />
        <div className="grid w-full min-w-0 grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => void share()}
            className="button press flex w-full items-center justify-center gap-2.5 bg-pop"
          >
            <span className="truncate">{link.replace(/^https?:\/\//, "")}</span>
            <Send
              weight="bold"
              aria-label={copied ? "Copied" : "Send the link"}
              className="size-6 shrink-0"
            />
          </button>
          {crew.length ? (
            <ul aria-label="On board" className="flex flex-wrap gap-1.5">
              {crew.map(({ name, job }) => {
                const Sign = JOB_SIGNS[job];
                return (
                  <li
                    key={name}
                    className="pop-in flex items-center gap-1.5 rounded-xl bg-ink px-2.5 py-1 font-bold text-paper"
                  >
                    <Sign weight="fill" className="size-5" />
                    {name}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-center leading-tight font-medium text-balance">
              Friends help on their phones. One of them might not.
            </p>
          )}
        </div>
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
