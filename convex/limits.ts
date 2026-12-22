import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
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
});
