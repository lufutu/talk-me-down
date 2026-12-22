/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as crew from "../crew.js";
import type * as crons from "../crons.js";
import type * as gary from "../gary.js";
import type * as landings from "../landings.js";
import type * as limits from "../limits.js";
import type * as lobby from "../lobby.js";
import type * as motion from "../motion.js";
import type * as presence from "../presence.js";
import type * as reactions from "../reactions.js";
import type * as rooms from "../rooms.js";
import type * as voice from "../voice.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  crew: typeof crew;
  crons: typeof crons;
  gary: typeof gary;
  landings: typeof landings;
  limits: typeof limits;
  lobby: typeof lobby;
  motion: typeof motion;
  presence: typeof presence;
  reactions: typeof reactions;
  rooms: typeof rooms;
  voice: typeof voice;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
  batchedReplay: import("@convex-dev/batched-replay/_generated/component.js").ComponentApi<"batchedReplay">;
};
