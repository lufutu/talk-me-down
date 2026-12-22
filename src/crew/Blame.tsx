import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Member } from "./room.ts";
import { THING_SIGNS, JOB_SIGNS } from "../ui/signs.ts";

/** Who worked and who did not, once the flight is over. */
export function Blame({
  code,
  flight,
  people,
}: {
  code: string;
  flight: number;
  /** Everybody on board, also those who only watched. */
  people: Member[];
}) {
  const busy = useQuery(api.crew.blame, { code, flight });
  if (!busy) return null;
  const idle = people.filter(({ name }) =>
    busy.every((one) => one.name !== name),
  );
  const all = [
    ...busy,
    ...idle.map(({ name, job }) => ({ name, job, work: 0, pranks: 0 })),
  ];
  const Bad = THING_SIGNS.goose.icon;
  // On a phone there is no room for a long list and a big plane.
  const many = all.length > 2;
  const word = many ? "max-big:hidden" : "";
  return (
    <ul
      aria-label="Crew"
      className={`grid gap-1 ${many ? "max-big:grid-cols-2" : ""}`}
    >
      {all.slice(0, 5).map(({ name, job, work, pranks }, i) => {
        const Sign = JOB_SIGNS[job];
        return (
          <li
            key={name}
            className={`pop-in flex items-center gap-2 rounded-xl px-2.5 py-1 leading-tight font-bold tabular-nums ${pranks ? "bg-hot/25" : work ? "bg-go/25" : "bg-ink/10"}`}
            style={{ animationDelay: `${0.5 + i * 0.2}s` }}
          >
            <Sign weight="fill" className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {i === 0 && pranks > 0 && (
              <span
                className={`stamp rounded-lg bg-hot px-2 text-sm uppercase ${word}`}
              >
                Saboteur
              </span>
            )}
            {!pranks && !work && (
              <span
                className={`stamp rounded-lg bg-ink px-2 text-sm text-paper uppercase ${word}`}
              >
                Tourist
              </span>
            )}
            <span aria-label={`${work} jobs done`} className={work ? "" : word}>
              {work} ✓
            </span>
            <span
              aria-label={`${pranks} pranks`}
              className={`flex items-center justify-end gap-0.5 big:w-9 ${pranks ? "" : word}`}
            >
              {pranks}
              <Bad weight="fill" className="size-4" />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
