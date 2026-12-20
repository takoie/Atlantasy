/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as articles from "../articles.js";
import type * as auth from "../auth.js";
import type * as autoSync from "../autoSync.js";
import type * as autoSyncLogic from "../autoSyncLogic.js";
import type * as avatarArt from "../avatarArt.js";
import type * as avatars from "../avatars.js";
import type * as changedFields from "../changedFields.js";
import type * as chat from "../chat.js";
import type * as crons from "../crons.js";
import type * as cupEngine from "../cupEngine.js";
import type * as cupScoring from "../cupScoring.js";
import type * as cups from "../cups.js";
import type * as fpl from "../fpl.js";
import type * as fplCalendar from "../fplCalendar.js";
import type * as http from "../http.js";
import type * as monthlyAwards from "../monthlyAwards.js";
import type * as playerMath from "../playerMath.js";
import type * as players from "../players.js";
import type * as roomColors from "../roomColors.js";
import type * as roomDesign from "../roomDesign.js";
import type * as roomProfile from "../roomProfile.js";
import type * as roomStats from "../roomStats.js";
import type * as rooms from "../rooms.js";
import type * as season from "../season.js";
import type * as security from "../security.js";
import type * as squadMath from "../squadMath.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  articles: typeof articles;
  auth: typeof auth;
  autoSync: typeof autoSync;
  autoSyncLogic: typeof autoSyncLogic;
  avatarArt: typeof avatarArt;
  avatars: typeof avatars;
  changedFields: typeof changedFields;
  chat: typeof chat;
  crons: typeof crons;
  cupEngine: typeof cupEngine;
  cupScoring: typeof cupScoring;
  cups: typeof cups;
  fpl: typeof fpl;
  fplCalendar: typeof fplCalendar;
  http: typeof http;
  monthlyAwards: typeof monthlyAwards;
  playerMath: typeof playerMath;
  players: typeof players;
  roomColors: typeof roomColors;
  roomDesign: typeof roomDesign;
  roomProfile: typeof roomProfile;
  roomStats: typeof roomStats;
  rooms: typeof rooms;
  season: typeof season;
  security: typeof security;
  squadMath: typeof squadMath;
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

export declare const components: {};
