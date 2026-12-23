import {
  CaretLeftIcon,
  CaretRightIcon,
  FilmSlateIcon,
  IdentificationCardIcon,
  QuestionMarkIcon,
  StampIcon,
  StickerIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";
import { ALL_ENDINGS } from "../game/endings.ts";
import { STICKERS, type StickerKey } from "../game/stickers.ts";
import type { Sound } from "../sound/sound.ts";
import { PassportIcon } from "./icons.tsx";
import {
  Best,
  Cover,
  Endings,
  Free,
  Identity,
  Slip,
  Stamps,
} from "./PassportPages.tsx";
import {
  cleanName,
  keep,
  looseOnes,
  readRecords,
  type Entry,
  type Records,
  type Stuck,
} from "./records.ts";
import { pictureOf } from "./signs.ts";
import { StuckSticker } from "./Stickers.tsx";

/** Opens the passport. Shows how much is in it. */
export function PassportButton({
  records,
  onOpen,
}: {
  records: Records;
  onOpen: () => void;
}) {
  const { stickers, endings } = records;
  const all = Object.keys(STICKERS).length;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Passport: ${stickers.length} of ${all} stickers, ${endings.length} of ${ALL_ENDINGS.length} endings`}
      className="press relative flex h-11 w-max items-center gap-2.5 justify-self-start rounded-2xl bg-ink pr-3 pl-12 font-bold text-paper tabular-nums big:h-13 big:pl-14 big:text-xl"
    >
      <PassportIcon className="absolute -top-1 left-1 h-13 -rotate-8 big:h-16" />
      <span className="flex items-center gap-1">
        <StickerIcon weight="fill" color="#ff8fbd" className="size-5" />
        {stickers.length}/{all}
      </span>
      <span className="flex items-center gap-1">
        <FilmSlateIcon weight="fill" color="#ffd23f" className="size-5" />
        {endings.length}/{ALL_ENDINGS.length}
      </span>
    </button>
  );
}

const PER_PAGE = 6;
type Chapter = "cover" | "id" | "stamps" | "endings" | "free";
type Page = { id: string; chapter: Chapter; part: number };
const CHAPTERS: Record<Chapter, { icon: Icon | null; name: string }> = {
  cover: { icon: null, name: "Cover" },
  id: { icon: IdentificationCardIcon, name: "You and your records" },
  stamps: { icon: StampIcon, name: "Your flights" },
  endings: { icon: FilmSlateIcon, name: "Endings" },
  free: { icon: StickerIcon, name: "Pages for stickers" },
};

/** The cover, and then always two pages that lie next to each other. */
function pagesOf({ log, stamps }: Records): Page[] {
  const first = Math.floor((log[0]?.no ?? 0) / PER_PAGE);
  const last = Math.floor(Math.max(0, stamps - 1) / PER_PAGE);
  // An even number, so that nothing after it changes sides
  const many = Math.ceil((last - first + 1) / 2) * 2;
  const page = (chapter: Chapter, part: number, id = `${chapter}-${part}`) => ({
    ...{ chapter, part, id },
  });
  return [
    page("cover", 0),
    page("id", 0),
    page("id", 1),
    ...Array.from({ length: many }, (_, i) => page("stamps", first + i)),
    page("endings", 0),
    page("endings", 1),
    page("free", 0),
    page("free", 1),
  ];
}

const WIDE = "(min-width: 40rem)";
const useWide = () =>
  useSyncExternalStore(
    (change) => {
      const media = matchMedia(WIDE);
      media.addEventListener("change", change);
      return () => media.removeEventListener("change", change);
    },
    () => matchMedia(WIDE).matches,
  );

/** A sticker in the hand, at a place on the screen. */
type Held = {
  key: StickerKey;
  id: number | null;
  x: number;
  y: number;
  turn: number;
  /** Pixels. */
  wide: number;
};
const crooked = () => Math.round((Math.random() - 0.5) * 30);
const inside = (value: number) => Math.min(94, Math.max(6, value));

/** What is left of all flights: records, stamps, endings and stickers. */
export function Passport({
  sound,
  stamped = false,
  onClose,
}: {
  sound: Sound;
  /** Opens at the newest stamp and puts it there now. */
  stamped?: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const [records, setRecords] = useState(() => {
    const now = readRecords();
    return now.name ? now : keep({ name: cleanName("") });
  });
  const pages = pagesOf(records);
  const lastStamps = pages.findLastIndex(
    ({ chapter, part }) =>
      chapter === "stamps" &&
      part <= Math.floor(Math.max(0, records.stamps - 1) / PER_PAGE),
  );
  const [at, setAt] = useState(stamped ? lastStamps : wide ? 1 : 0);
  const [way, setWay] = useState(1);
  const [held, setHeld] = useState<Held | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [slip, setSlip] = useState<Entry | null>(null);
  const [asked, setAsked] = useState<StickerKey | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
    if (!stamped) return;
    const thump = setTimeout(() => sound.sample("clunk"), 620);
    return () => clearTimeout(thump);
  }, [stamped, sound]);

  /** The first page that shows, on the left if there are two. */
  const left = wide && at > 0 ? at - ((at + 1) % 2) : at;
  const shown = pages.slice(left, wide && left > 0 ? left + 2 : left + 1);
  const next = left + shown.length;
  const go = (to: number) => {
    if (to < 0 || to >= pages.length || to === left) return;
    setWay(to > left ? 1 : -1);
    setAt(to);
    setPicked(null);
    setSlip(null);
    sound.sample("slip", 0, 1.7);
  };

  // A page that fell out of the passport gives its stickers back
  const here = new Set(pages.map(({ id }) => id));
  const stuck = records.stuck.filter(({ page }) => here.has(page));
  const loose = looseOnes({ ...records, stuck });
  const missing = (Object.keys(STICKERS) as StickerKey[]).filter(
    (key) => !records.stickers.includes(key),
  );
  const change = (all: Stuck[]) => setRecords(keep({ stuck: all }));
  const alter = (id: number, news: Partial<Stuck>) =>
    change(
      stuck.map((one) =>
        one.id === id
          ? {
              ...{ ...one, ...news },
              x: inside(news.x ?? one.x),
              y: inside(news.y ?? one.y),
            }
          : one,
      ),
    );
  const stick = (key: StickerKey, page: string, x: number, y: number) => {
    const id = Math.max(0, ...stuck.map((one) => one.id)) + 1;
    const place = { page, x, y, turn: crooked(), size: 1 };
    change([...stuck, { id, key, ...place }]);
    setPicked(id);
    sound.sample("slap", 0, 1.35);
  };
  const peel = (id: number) => {
    change(stuck.filter((one) => one.id !== id));
    setPicked(null);
    sound.sample("pop");
  };

  /** Finds the page under a place on the screen. */
  const spotAt = (x: number, y: number) => {
    for (const page of book.current?.querySelectorAll<HTMLElement>(
      "[data-page]",
    ) ?? []) {
      const { left, top, width, height } = page.getBoundingClientRect();
      const spot = {
        page: page.dataset.page!,
        x: ((x - left) / width) * 100,
        y: ((y - top) / height) * 100,
      };
      if (spot.x > 0 && spot.x < 100 && spot.y > 0 && spot.y < 100)
        return { ...spot, x: inside(spot.x), y: inside(spot.y) };
    }
    return null;
  };
  const lift = (
    event: PointerEvent<HTMLElement>,
    thing: Pick<Held, "key" | "id" | "turn">,
  ) => {
    if (event.button) return;
    const from = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    const { left, top, width, height } = from.getBoundingClientRect();
    const page = book.current?.querySelector("[data-page]");
    const full = (page?.clientWidth ?? 300) / 3;
    const one = stuck.find(({ id }) => id === thing.id);
    // A sticker keeps its place under the finger
    const grip = one
      ? [left + width / 2 - clientX, top + height / 2 - clientY]
      : [0, 0];
    let last: Held | null = null;
    const move = (now: globalThis.PointerEvent) => {
      const far = Math.hypot(now.clientX - clientX, now.clientY - clientY);
      if (!last && far < 7) return;
      if (!last) {
        setPicked(null);
        sound.sample("pop", 0, 1.5);
      }
      last = {
        ...thing,
        x: now.clientX + grip[0],
        y: now.clientY + grip[1],
        wide: full * (one?.size ?? 1),
      };
      setHeld(last);
    };
    const stop = (now: globalThis.PointerEvent) => {
      from.removeEventListener("pointermove", move);
      from.removeEventListener("pointerup", stop);
      from.removeEventListener("pointercancel", stop);
      setHeld(null);
      if (!last || now.type === "pointercancel") return;
      // The browser also calls this a click, but it was not one
      const deaf = (click: Event) => click.stopPropagation();
      from.addEventListener("click", deaf, { capture: true });
      setTimeout(() => from.removeEventListener("click", deaf, true));
      const spot = spotAt(last.x, last.y);
      if (!spot) {
        if (one) peel(one.id);
        return;
      }
      if (!one) return stick(thing.key, spot.page, spot.x, spot.y);
      // The last one that was touched lies on top
      change([...stuck.filter(({ id }) => id !== one.id), { ...one, ...spot }]);
      setPicked(one.id);
      sound.sample("slap", 0, 1.35);
    };
    from.setPointerCapture(pointerId);
    from.addEventListener("pointermove", move);
    from.addEventListener("pointerup", stop);
    from.addEventListener("pointercancel", stop);
  };

  /** A swipe over the paper turns the page. */
  const swipe = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as Element).closest("button, input, [data-sticker]"))
      return;
    setPicked(null);
    setAsked(null);
    const { clientX, clientY } = event;
    addEventListener(
      "pointerup",
      (now) => {
        const [x, y] = [now.clientX - clientX, now.clientY - clientY];
        if (Math.abs(x) < 45 || Math.abs(x) < Math.abs(y) * 1.4) return;
        go(x < 0 ? next : left - 1);
      },
      { once: true },
    );
  };

  const paper = ({ chapter, part }: Page) => {
    if (chapter === "cover") return <Cover name={records.name} />;
    if (chapter === "id")
      return part ? (
        <Best records={records} />
      ) : (
        <Identity
          records={records}
          onName={(name) => setRecords(keep({ name: cleanName(name) }))}
        />
      );
    if (chapter === "stamps")
      return (
        <Stamps
          entries={records.log.filter(
            ({ no }) => Math.floor(no / PER_PAGE) === part,
          )}
          first={part * PER_PAGE}
          next={records.stamps}
          fresh={stamped ? records.stamps - 1 : -1}
          onPick={setSlip}
        />
      );
    if (chapter === "endings")
      return <Endings part={part} seen={records.endings} />;
    return <Free part={part} />;
  };
  const chapter = shown[0].chapter;
  const arrow =
    "press grid h-11 min-w-9 flex-1 place-items-center rounded-2xl bg-ink flat:max-w-11 big:max-w-11 text-paper disabled:opacity-30";
  return (
    <dialog
      ref={dialog}
      aria-label="Passport"
      onClose={onClose}
      onKeyDown={(event) => {
        if ((event.target as Element).closest("input, [data-sticker]")) return;
        if (event.key === "ArrowRight") go(next);
        if (event.key === "ArrowLeft") go(left - 1);
      }}
      className="passport fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none touch-none overflow-hidden bg-transparent text-ink select-none backdrop:bg-[#3a1f9e]/80 open:grid"
    >
      <nav
        aria-label="Pages"
        className="flex items-center gap-1 [grid-area:tabs] flat:justify-center flat:gap-1.5 big:justify-center big:gap-2 big:pl-14"
      >
        <button
          type="button"
          aria-label="Page before"
          disabled={left === 0}
          onClick={() => go(left - 1)}
          className={arrow}
        >
          <CaretLeftIcon weight="bold" className="size-6" />
        </button>
        {(Object.keys(CHAPTERS) as Chapter[]).map((key) => {
          const { icon: Sign, name } = CHAPTERS[key];
          return (
            <button
              key={key}
              type="button"
              aria-label={name}
              title={name}
              aria-current={key === chapter ? "page" : undefined}
              onClick={() =>
                go(
                  key === "stamps"
                    ? lastStamps
                    : pages.findIndex((page) => page.chapter === key),
                )
              }
              className={`press grid h-11 min-w-9 flex-1 place-items-center rounded-2xl flat:max-w-11 big:max-w-14 ${key === chapter ? "bg-pop" : "bg-paper"}`}
            >
              {Sign ? (
                <Sign weight="fill" className="size-6 big:size-7" />
              ) : (
                <PassportIcon className="h-8" />
              )}
            </button>
          );
        })}
        <button
          type="button"
          aria-label="Next page"
          disabled={next >= pages.length}
          onClick={() => go(next)}
          className={arrow}
        >
          <CaretRightIcon weight="bold" className="size-6" />
        </button>
      </nav>
      <button
        type="button"
        aria-label="Close"
        onClick={() => dialog.current?.close()}
        className="press z-20 grid size-11 place-items-center justify-self-end rounded-full bg-pop [grid-area:close]"
      >
        <XIcon weight="bold" className="size-6" />
      </button>

      <div
        ref={book}
        onPointerDown={swipe}
        className="relative m-auto [grid-area:book]"
      >
        <div
          className={`flex rounded-[1.4rem] ${chapter === "cover" ? "" : "bg-[#5b2fd0] p-1.5 shadow-[0_0.6rem_0_#3a1f9e] big:p-2"}`}
        >
          {shown.map((page, i) => (
            <section
              key={page.id}
              data-page={page.id}
              aria-label={CHAPTERS[page.chapter].name}
              className={`leaf ${shown.length > 1 ? (i ? "leaf-right" : "leaf-left") : ""} ${way > 0 ? "leaf-on" : "leaf-back"}`}
            >
              {paper(page)}
              {stuck
                .filter((one) => one.page === page.id)
                .map((one) => (
                  <StuckSticker
                    key={one.id}
                    one={one}
                    picked={picked === one.id}
                    held={held?.id === one.id}
                    onPick={() => setPicked(one.id)}
                    onLift={(event) => lift(event, one)}
                    onPeel={() => peel(one.id)}
                    onChange={(news) => alter(one.id, news)}
                  />
                ))}
            </section>
          ))}
        </div>
        {slip && <Slip entry={slip} onClose={() => setSlip(null)} />}
      </div>

      <div className="relative min-w-0 [grid-area:tray]">
        {asked && (
          <p
            key={asked}
            role="status"
            className="pop-in absolute bottom-full left-1/2 z-10 mb-1 w-max max-w-[90vw] -translate-x-1/2 rounded-2xl bg-paper px-4 py-2 text-center text-lg leading-tight font-bold flat:right-full flat:bottom-auto flat:left-auto flat:translate-x-0"
          >
            {STICKERS[asked].about}
          </p>
        )}
        <ul
          aria-label="Your stickers"
          className="tray flex h-full gap-2 rounded-3xl bg-ink/60 p-2 flat:flex-col"
        >
          {loose.map(({ key, left: many }) => (
            <li key={key} className="relative shrink-0">
              <button
                type="button"
                aria-label={`Stick ${STICKERS[key].name}`}
                title={STICKERS[key].name}
                onPointerDown={(event) =>
                  lift(event, { key, id: null, turn: 0 })
                }
                onClick={() => {
                  setAsked(null);
                  stick(
                    key,
                    shown[Math.floor(Math.random() * shown.length)].id,
                    22 + Math.random() * 56,
                    22 + Math.random() * 56,
                  );
                }}
                className="tray-item size-18 rounded-2xl big:size-24"
              >
                <img
                  src={pictureOf(key)}
                  alt=""
                  draggable={false}
                  className={`pointer-events-none size-full ${held?.key === key && held.id === null && many === 1 ? "opacity-20" : ""}`}
                />
              </button>
              {many > 1 && (
                <span className="pointer-events-none absolute top-0 right-0 rounded-lg bg-pop px-1.5 text-sm font-bold">
                  ×{many}
                </span>
              )}
            </li>
          ))}
          {missing.map((key) => (
            <li key={key} className="relative shrink-0">
              <button
                type="button"
                aria-label={`Not found yet: ${STICKERS[key].about}`}
                onClick={() => setAsked(key === asked ? null : key)}
                className="tray-item size-18 rounded-2xl big:size-24"
              >
                <img
                  src={pictureOf(key)}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="pointer-events-none size-full opacity-45 brightness-0"
                />
                <QuestionMarkIcon
                  weight="bold"
                  className="absolute inset-0 m-auto size-8 text-paper"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {held && (
        <img
          src={pictureOf(held.key)}
          alt=""
          className="sticker pointer-events-none fixed z-30 max-w-none"
          style={{
            left: held.x,
            top: held.y,
            width: held.wide,
            transform: `translate(-50%, -56%) rotate(${held.turn}deg) scale(1.15)`,
          }}
        />
      )}
    </dialog>
  );
}
