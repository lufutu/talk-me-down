import {
  CheckIcon,
  MicrophoneIcon,
  PhoneCallIcon,
  PhoneSlashIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { CallStep } from "../voice/listen.ts";

function Stop({
  state,
  children,
}: {
  state: "done" | "now" | "later";
  children: ReactNode;
}) {
  const looks = {
    done: "bg-go text-paper",
    now: "bg-pop ringing",
    later: "bg-ink/10",
  };
  return (
    <span
      className={`grid size-16 shrink-0 place-items-center rounded-full big:size-20 ${looks[state]}`}
    >
      {state === "done" ? (
        <CheckIcon weight="bold" className="pop-in size-9 big:size-11" />
      ) : (
        <span className={state === "now" ? "ringing-phone" : ""}>
          {children}
        </span>
      )}
    </span>
  );
}

function Wire({ live }: { live: boolean }) {
  return (
    <span className="flex flex-1 justify-evenly" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`size-2 rounded-full bg-ink big:size-2.5 ${live ? "wire" : "opacity-20"}`}
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}

/** While the phone rings: the microphone first, then the line to Gary. */
export function Calling({
  step,
  onCancel,
}: {
  step: CallStep;
  onCancel: () => void;
}) {
  const asking = step === "microphone";
  return (
    <div className="pop-in flex w-full max-w-sm flex-col gap-3 rounded-[1.75rem] bg-paper p-4 text-center">
      <div className="flex items-center">
        <Stop state={asking ? "now" : "done"}>
          <MicrophoneIcon weight="fill" className="size-9 big:size-11" />
        </Stop>
        <Wire live={asking} />
        <Stop state={asking ? "later" : "now"}>
          <PhoneCallIcon weight="fill" className="size-9 big:size-11" />
        </Stop>
        <Wire live={!asking} />
        <img
          src="/icon.svg"
          alt=""
          className="size-16 shrink-0 rounded-full big:size-20"
        />
      </div>
      <p
        role="status"
        className="text-xl leading-tight font-bold text-balance big:text-2xl"
      >
        {asking ? "Allow the microphone" : "Calling Gary…"}
      </p>
      <button
        type="button"
        onClick={onCancel}
        className="button press flex items-center justify-center gap-2 bg-ink text-paper"
      >
        <PhoneSlashIcon weight="fill" className="size-7" />
        Hang up
      </button>
    </div>
  );
}
