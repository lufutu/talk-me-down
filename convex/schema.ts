import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const actionValidator = v.union(
  v.literal("left"),
  v.literal("right"),
  v.literal("up"),
  v.literal("down"),
  v.literal("faster"),
  v.literal("slower"),
  v.literal("level"),
  v.literal("straight"),
  v.literal("stop"),
  v.literal("pull_out"),
  v.literal("put_back"),
  v.literal("let_go"),
  v.literal("hold"),
  v.literal("calm_down"),
  v.literal("comfort"),
  v.literal("gear"),
  v.literal("look_left"),
  v.literal("look_right"),
  v.literal("look_out"),
  v.literal("wake"),
  v.literal("slap"),
  v.literal("dodge"),
  // Any answer to the repair manual
  v.literal("fix"),
  // Any choice in a situation
  v.literal("pick"),
);

export const outcomeValidator = v.union(
  v.literal("runway"),
  v.literal("grass"),
  v.literal("water"),
  v.literal("fuel"),
  v.literal("missed"),
  v.literal("mountain"),
  // Things in the way
  v.literal("jet"),
  v.literal("flock"),
  v.literal("peak"),
  v.literal("balloon"),
  v.literal("blimp"),
  v.literal("whale"),
  // Who comes when the plane is too low or too high
  v.literal("shark"),
  v.literal("kraken"),
  v.literal("space"),
  v.literal("cloud"),
);

export const modeValidator = v.union(
  v.literal("normal"),
  v.literal("broken"),
  v.literal("opposite"),
  v.literal("helium"),
  v.literal("chaos"),
);

export const weatherValidator = v.union(
  v.literal("clear"),
  v.literal("storm"),
  v.literal("fog"),
  v.literal("wind"),
  v.literal("snow"),
  v.literal("night"),
  v.literal("fish"),
  v.literal("rainbow"),
);

export const twistValidator = v.union(
  v.literal("coffee"),
  v.literal("socks"),
  v.literal("light"),
  v.literal("vip"),
  v.literal("butter"),
  v.literal("hiccups"),
  v.literal("heavy"),
);

export const situationValidator = v.union(
  v.literal("goose"),
  v.literal("meal"),
  v.literal("phone"),
  v.literal("button"),
  v.literal("sneeze"),
  v.literal("ufo"),
  v.literal("baby"),
  v.literal("lamp"),
  v.literal("cow"),
);

export const jobValidator = v.union(
  v.literal("engine"),
  v.literal("cabin"),
  v.literal("radar"),
  v.literal("gary"),
);

export const thingValidator = v.union(
  v.literal("goose"),
  v.literal("soap"),
  v.literal("magnet"),
  v.literal("cheese"),
  v.literal("pepper"),
  v.literal("disco"),
  v.literal("icecream"),
  v.literal("robot"),
  v.literal("balloon"),
  v.literal("bees"),
  v.literal("cake"),
  v.literal("egg"),
  v.literal("suitcase"),
  v.literal("coffee"),
);

export const placeValidator = v.union(
  v.literal("engine"),
  v.literal("yoke"),
  v.literal("radar"),
  v.literal("gary"),
  v.literal("captain"),
  v.literal("wing"),
  v.literal("cabin"),
  v.literal("toilet"),
  v.literal("tires"),
);

const oneOf = <T extends string>(...names: T[]) =>
  v.union(...names.map((name) => v.literal(name)));

/** What a friend looks like. The colors and shapes are in the game. */
export const lookValidator = v.object({
  skin: oneOf("peach", "tan", "brown", "pink", "green", "blue"),
  hair: oneOf(
    "none",
    "short",
    "curls",
    "bob",
    "bun",
    "tails",
    "mohawk",
    "spikes",
  ),
  dye: oneOf("black", "brown", "blond", "orange", "pink", "mint"),
  hat: oneOf(
    "none",
    "party",
    "chef",
    "propeller",
    "crown",
    "cone",
    "duck",
    "pot",
  ),
  face: oneOf(
    "none",
    "glasses",
    "stars",
    "moustache",
    "clown",
    "patch",
    "mask",
  ),
  top: oneOf("red", "orange", "yellow", "green", "blue", "purple"),
});

/** What a friend can do while everybody waits. */
export const emoteValidator = oneOf(
  "wave",
  "dance",
  "jump",
  "spin",
  "laugh",
  "faint",
);

const colorValidator = v.union(
  v.literal("red"),
  v.literal("blue"),
  v.literal("yellow"),
  v.literal("green"),
);
const buttonValidator = v.union(
  v.literal("star"),
  v.literal("moon"),
  v.literal("duck"),
  v.literal("banana"),
  v.literal("cactus"),
  v.literal("crown"),
);

/** What a friend does during the flight. It is all from fixed lists. */
export const doingValidator = v.union(
  v.object({ do: v.literal("work"), good: v.boolean() }),
  v.object({
    do: v.literal("fix"),
    part: v.union(v.literal("hit"), colorValidator, buttonValidator),
  }),
  v.object({
    do: v.literal("prank"),
    thing: thingValidator,
    place: placeValidator,
  }),
);

/** One moment of the plane, for the radar of the crew. */
export const motionValidator = v.object({
  x: v.number(),
  z: v.number(),
  altitude: v.number(),
  speed: v.number(),
  heading: v.number(),
  roll: v.number(),
  pitch: v.number(),
  panic: v.number(),
});

/** What is in the way or after the plane, for the radar of the crew. */
const hazardValidator = v.union(
  v.literal("jet"),
  v.literal("flock"),
  v.literal("peak"),
  v.literal("balloon"),
  v.literal("blimp"),
  v.literal("whale"),
);
const chaserValidator = v.union(
  v.literal("shark"),
  v.literal("kraken"),
  v.literal("space"),
  v.literal("cloud"),
);
/** What the crew sees of a flight, next to the plane itself. */
export const boardValidator = v.object({
  flight: v.number(),
  phase: v.union(v.literal("flying"), v.literal("over")),
  mode: modeValidator,
  skies: v.array(weatherValidator),
  twist: twistValidator,
  /** Name of the recording of what Gary says, which stands for the text. */
  clip: v.string(),
  seconds: v.number(),
  points: v.number(),
  /** Too close to the ground for pranks. */
  closed: v.boolean(),
  united: v.boolean(),
  /** How full the bar of each job is, for the jobs that somebody has. */
  care: v.array(v.object({ job: jobValidator, value: v.number() })),
  situation: v.union(
    v.null(),
    v.object({ key: situationValidator, round: v.string(), left: v.number() }),
  ),
  repair: v.union(
    v.null(),
    v.object({
      kind: v.literal("wires"),
      left: v.number(),
      wires: v.array(colorValidator),
      cut: v.array(colorValidator),
      /** Number of the rule in the manual. */
      rule: v.number(),
    }),
    v.object({
      kind: v.literal("buttons"),
      left: v.number(),
      panel: v.array(buttonValidator),
      order: v.array(buttonValidator),
      done: v.number(),
    }),
    v.object({
      kind: v.literal("gauge"),
      left: v.number(),
      green: v.number(),
      hits: v.number(),
    }),
  ),
  finds: v.array(
    v.object({
      kind: v.union(
        v.literal("star"),
        v.literal("clover"),
        v.literal("fuel"),
        v.literal("gift"),
      ),
      x: v.number(),
      z: v.number(),
    }),
  ),
  cells: v.array(
    v.object({
      x: v.number(),
      z: v.number(),
      radius: v.number(),
      drift: v.number(),
    }),
  ),
  /** What is in the way. Older games do not send it. */
  hazards: v.optional(
    v.array(
      v.object({
        kind: hazardValidator,
        x: v.number(),
        z: v.number(),
        low: v.number(),
        high: v.number(),
        drift: v.number(),
      }),
    ),
  ),
  /** Who is after the plane, and how near, from 0 to 1. */
  chaser: v.optional(
    v.union(v.null(), v.object({ key: chaserValidator, near: v.number() })),
  ),
  ending: v.union(
    v.null(),
    v.object({
      outcome: outcomeValidator,
      grade: v.string(),
      thing: v.union(v.null(), thingValidator),
      place: v.union(v.null(), placeValidator),
      together: v.number(),
      /** The last scene and the result, the same for everybody. */
      show: v.optional(
        v.object({
          title: v.string(),
          note: v.string(),
          /** Which of the endings it is, for what stands around the plane. */
          ending: v.optional(v.string()),
          /** The stickers of this flight. Everybody on board gets them. */
          stickers: v.optional(v.array(v.string())),
          trust: v.number(),
          x: v.number(),
          z: v.number(),
          heading: v.number(),
          roll: v.number(),
          gearDown: v.boolean(),
          cow: v.boolean(),
          combo: v.number(),
          slaps: v.number(),
          fixed: v.number(),
          broken: v.number(),
          tally: v.object({
            line: v.number(),
            finds: v.number(),
            trouble: v.number(),
            repairs: v.number(),
            style: v.number(),
            crew: v.number(),
            landing: v.number(),
          }),
        }),
      ),
    }),
  ),
});

export default defineSchema({
  // One row per spoken order: how long the plane took to react after the word
  // ended. No transcript is kept.
  reactions: defineTable({
    action: actionValidator,
    latencyMs: v.number(),
    // True when the order was caught before the sentence was finished.
    early: v.boolean(),
  }),
  // One row per finished flight. Nothing about who played.
  landings: defineTable({
    outcome: outcomeValidator,
    score: v.number(),
    trust: v.number(),
    seconds: v.number(),
    orders: v.number(),
    voice: v.boolean(),
    // Flights from before there were modes do not have these.
    mode: v.optional(modeValidator),
    // From when a flight had only one weather
    weather: v.optional(weatherValidator),
    /** All the weather of the flight. */
    skies: v.optional(v.array(weatherValidator)),
    twist: v.optional(twistValidator),
    points: v.optional(v.number()),
    slaps: v.optional(v.number()),
    fixed: v.optional(v.number()),
  }),
  // Totals of all flights ever, one row per name.
  totals: defineTable({ name: v.literal("slaps"), value: v.number() }).index(
    "by_name",
    ["name"],
  ),

  // A flight that friends can board. Only the player knows the host key.
  rooms: defineTable({ code: v.string(), hostKey: v.string() }).index(
    "by_code",
    ["code"],
  ),
  // One row per room, apart from the room because it changes all the time.
  boards: defineTable({ roomId: v.id("rooms"), now: boardValidator }).index(
    "by_room",
    ["roomId"],
  ),
  // A friend who came along. The key stays in their browser.
  crew: defineTable({
    roomId: v.id("rooms"),
    key: v.string(),
    name: v.string(),
    job: jobValidator,
    /** Crews from before there was a wardrobe do not have these. */
    look: v.optional(lookValidator),
    seat: v.optional(v.number()),
  })
    .index("by_room_and_key", ["roomId", "key"])
    .index("by_room_and_name", ["roomId", "name"]),
  acts: defineTable({
    roomId: v.id("rooms"),
    flight: v.number(),
    crewId: v.id("crew"),
    job: jobValidator,
    doing: doingValidator,
    /** "worked" is honest work, "landed" is a prank. */
    state: v.union(
      v.literal("sent"),
      v.literal("worked"),
      v.literal("landed"),
      v.literal("missed"),
    ),
  }).index("by_room_and_flight_and_state", ["roomId", "flight", "state"]),
  votes: defineTable({
    roomId: v.id("rooms"),
    /** One decision of one flight. */
    round: v.string(),
    crewId: v.id("crew"),
    pick: v.string(),
  }).index("by_room_and_round_and_crew", ["roomId", "round", "crewId"]),
  // What people say and do while they wait. Without a crewId it is the player.
  chats: defineTable({
    roomId: v.id("rooms"),
    crewId: v.optional(v.id("crew")),
    text: v.optional(v.string()),
    emote: v.optional(emoteValidator),
  }).index("by_room", ["roomId"]),
  // Who has the microphone on. The voices go from browser to browser.
  calls: defineTable({
    roomId: v.id("rooms"),
    crewId: v.optional(v.id("crew")),
    /** One for each time that somebody turns the microphone on. */
    session: v.string(),
    muted: v.boolean(),
  }).index("by_room_and_crew", ["roomId", "crewId"]),
  // How two browsers find each other for a call
  signals: defineTable({
    roomId: v.id("rooms"),
    from: v.string(),
    to: v.string(),
    kind: v.union(v.literal("offer"), v.literal("answer")),
    sdp: v.string(),
  }).index("by_room_and_to", ["roomId", "to"]),
});
