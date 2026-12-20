import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { isStoredRoundFinal } from "./autoSyncLogic";

type Place = 1 | 2 | 3;

/** Plass 1–3. Lik poengsum gir delt plass, og neste plass hoppes over (1, 1, 3). */
export function podium<T extends { score: number }>(rows: T[]): Array<T & { place: Place }> {
  return rows
    .filter((r) => r.score > 0)
    .map((r) => ({ ...r, place: 1 + rows.filter((o) => o.score > r.score).length }))
    .filter((r): r is T & { place: Place } => r.place <= 3)
    .sort((a, b) => a.place - b.place);
}

/**
 * Deler ut trofeene for én måned med samme regnestykke som månedstabellene (rooms.ts).
 * Gjør ingenting hvis måneden alt er delt ut, ikke er endelig, eller mangler runder.
 */
async function awardMonth(
  ctx: MutationCtx,
  month: Doc<"monthly_standings">,
  settings: Doc<"league_settings">
): Promise<number> {
  if (isStoredRoundFinal(month.gameweekEnd, settings) !== true) return 0;
  const existing = await ctx.db
    .query("monthly_awards")
    .withIndex("by_monthKey", (q) => q.eq("monthKey", month.monthKey))
    .first();
  if (existing) return 0;

  const teams = await ctx.db.query("fpl_teams").collect();
  const individual = new Map<number, number>(teams.map((t) => [t.entryId, 0]));
  const rooms = new Map<Id<"rooms">, number>();

  for (let gw = month.gameweekStart; gw <= month.gameweekEnd; gw++) {
    if (month.customGwList && !month.customGwList.includes(gw)) continue;
    const scores = await ctx.db
      .query("gameweek_scores")
      .withIndex("by_gameweek", (q) => q.eq("gameweek", gw))
      .collect();
    if (scores.length === 0) {
      console.warn(`Månedstrofeer for ${month.monthName} er ikke delt ut: runde ${gw} mangler.`);
      return 0;
    }
    for (const s of scores) {
      const sum = individual.get(s.entryId);
      if (sum !== undefined) individual.set(s.entryId, sum + s.netPoints);
    }
    const roomScores = await ctx.db
      .query("room_gameweek_scores")
      .withIndex("by_gameweek", (q) => q.eq("gameweek", gw))
      .collect();
    for (const s of roomScores) rooms.set(s.roomId, (rooms.get(s.roomId) ?? 0) + s.averageTop2);
  }

  const shared = { monthKey: month.monthKey, monthName: month.monthName, awardedAt: Date.now() };
  let count = 0;
  for (const p of podium([...individual].map(([entryId, score]) => ({ entryId, score })))) {
    await ctx.db.insert("monthly_awards", { ...shared, category: "individual", ...p });
    count++;
  }
  // Avrundes før sammenligning, ellers kan desimalfeil skille rom som står likt.
  const roomTotals = [...rooms].map(([roomId, sum]) => ({
    roomId,
    score: Math.round(sum * 10) / 10,
  }));
  for (const p of podium(roomTotals)) {
    for (const member of teams.filter((t) => t.roomId === p.roomId)) {
      await ctx.db.insert("monthly_awards", {
        ...shared,
        category: "room",
        ...p,
        entryId: member.entryId,
      });
      count++;
    }
  }
  return count;
}

/**
 * Kalles av auto-synken når runde `gw` er endelig. Ser bare på den siste måneden som er over,
 * så det koster nesten ingenting de rundene som ikke avslutter en måned. Glapp utdelingen
 * ved månedsslutt, tas den igjen etter neste runde.
 */
export const awardForGameweek = internalMutation({
  args: { gw: v.number() },
  handler: async (ctx, args) => {
    const settings = await ctx.db.query("league_settings").first();
    if (!settings) return 0;
    const months = await ctx.db.query("monthly_standings").withIndex("by_monthKey").order("desc").take(50);
    const month = months.find((m) => m.gameweekEnd <= args.gw);
    return month ? await awardMonth(ctx, month, settings) : 0;
  },
});

/**
 * Engangsjobb: deler ut trofeer for alle måneder som alt er over. Kjøres for hånd med
 * `npx convex run monthlyAwards:backfill`, aldri av synken. Trygg å kjøre flere ganger.
 */
export const backfill = internalMutation({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db.query("league_settings").first();
    if (!settings) return [];
    const months = await ctx.db.query("monthly_standings").withIndex("by_monthKey").take(50);
    const result: Array<{ month: string; awards: number }> = [];
    for (const month of months) {
      const awards = await awardMonth(ctx, month, settings);
      if (awards > 0) result.push({ month: month.monthName, awards });
    }
    return result;
  },
});
