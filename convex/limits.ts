import { HOUR, MINUTE, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";

const DAY = 24 * HOUR;

// A 200 second session costs about $0.025, so 100 a day is $2.50 at most.
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  sessionsEveryone: { kind: "fixed window", rate: 100, period: DAY },
  // The browser id comes from the client, so this one only keeps honest
  // players fair. The limit above is what protects the credit.
  sessionsPerBrowser: { kind: "fixed window", rate: 30, period: DAY },
  landings: { kind: "token bucket", rate: 60, period: MINUTE },
  reactions: { kind: "token bucket", rate: 300, period: MINUTE },
  // Flights with friends. All but the first count for each room on its own,
  // and the ones that end in "Each" for each friend.
  rooms: { kind: "token bucket", rate: 30, period: MINUTE },
  joins: { kind: "token bucket", rate: 60, period: MINUTE },
  motion: { kind: "token bucket", rate: 2, period: SECOND, capacity: 8 },
  pranks: { kind: "token bucket", rate: 40, period: MINUTE, capacity: 8 },
  pranksEach: { kind: "token bucket", rate: 1, period: 9 * SECOND },
  works: { kind: "token bucket", rate: 240, period: MINUTE, capacity: 30 },
  worksEach: { kind: "token bucket", rate: 1, period: SECOND, capacity: 4 },
  chats: { kind: "token bucket", rate: 5, period: SECOND, capacity: 20 },
  chatsEach: { kind: "token bucket", rate: 1, period: SECOND, capacity: 5 },
  signals: { kind: "token bucket", rate: 120, period: MINUTE, capacity: 60 },
});
