/// <reference types="vite/client" />
// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { podium } from "./monthlyAwards";

const modules = import.meta.glob("./**/*.ts");

type Stage = "provisional" | "final" | "morning";

/** Fire lag i to rom. August = runde 1–2, september = runde 3–4. */
async function setup(autoSyncGw: number, autoSyncStage: Stage, rounds = 4) {
  const t = convexTest(schema, modules);
  const rooms = await t.run(async (ctx) => {
    const a = await ctx.db.insert("rooms", { roomNumber: 1, name: "Rom A", createdAt: 1 });
    const b = await ctx.db.insert("rooms", { roomNumber: 2, name: "Rom B", createdAt: 1 });
    await ctx.db.insert("league_settings", {
      leagueId: 1, leagueName: "Test", currentGameweek: autoSyncGw, deductTransferHits: true,
      autoSyncEnabled: true, syncIntervalMinutes: 10, lastSyncedAt: 1, adminPin: "x",
      autoSyncGw, autoSyncStage,
    });
    for (const [monthKey, monthName, start, end] of [
      ["2026-08", "August 2026", 1, 2],
      ["2026-09", "September 2026", 3, 4],
    ] as const) {
      await ctx.db.insert("monthly_standings", {
        monthKey, monthName, gameweekStart: start, gameweekEnd: end,
        customGwList: [start, end], isCompleted: false,
      });
    }
    const points: Record<number, number> = { 1: 60, 2: 50, 3: 40, 4: 30 };
    for (const entryId of [1, 2, 3, 4]) {
      await ctx.db.insert("fpl_teams", {
        entryId, teamName: `Lag ${entryId}`, managerName: `Manager ${entryId}`,
        roomId: entryId <= 2 ? a : b, active: true, totalPoints: 0,
        currentGwPoints: 0, currentGwTransfersCost: 0, lastUpdated: 1,
      });
      for (let gw = 1; gw <= rounds; gw++) {
        await ctx.db.insert("gameweek_scores", {
          entryId, gameweek: gw, points: points[entryId], transfersCost: 0,
          netPoints: points[entryId], lastCalculated: 1,
        });
      }
    }
    for (let gw = 1; gw <= rounds; gw++) {
      for (const [roomId, averageTop2] of [[a, 55], [b, 35]] as const) {
        await ctx.db.insert("room_gameweek_scores", {
          roomId, gameweek: gw, averageTop2, top1EntryId: 0, top1Points: 0,
          top2EntryId: 0, top2Points: 0, deductedHits: true, lastCalculated: 1,
        });
      }
    }
    return { a, b };
  });
  const awards = () => t.run((ctx) => ctx.db.query("monthly_awards").collect());
  return { t, rooms, awards };
}

describe("podium", () => {
  it("gir delt plass ved likhet og hopper over neste plass", () => {
    const places = (scores: number[]) => podium(scores.map((score) => ({ score }))).map((r) => r.place);
    expect(places([10, 30, 20, 5])).toEqual([1, 2, 3]);
    expect(places([30, 30, 20, 5])).toEqual([1, 1, 3]);
    expect(places([30, 20, 10, 10, 5])).toEqual([1, 2, 3, 3]);
    expect(places([0, 0])).toEqual([]);
  });
});

describe("månedstrofeer", () => {
  it("deler ut plass 1–3 og romtrofé til alle i rommet når måneden er endelig", async () => {
    const { t, awards } = await setup(2, "morning");
    await t.mutation(internal.monthlyAwards.awardForGameweek, { gw: 2 });
    const rows = await awards();
    const pick = (category: string) =>
      rows.filter((r) => r.category === category).map((r) => [r.entryId, r.place, r.score]);
    expect(pick("individual")).toEqual([[1, 1, 120], [2, 2, 100], [3, 3, 80]]);
    expect(pick("room")).toEqual([[1, 1, 110], [2, 1, 110], [3, 2, 70], [4, 2, 70]]);
    expect(rows.every((r) => r.monthKey === "2026-08")).toBe(true);
  });

  it("deler ikke ut noe mens siste runde fortsatt pågår", async () => {
    for (const stage of ["provisional", "final"] as const) {
      const { t, awards } = await setup(2, stage);
      await t.mutation(internal.monthlyAwards.awardForGameweek, { gw: 2 });
      await t.mutation(internal.monthlyAwards.backfill, {});
      expect(await awards()).toEqual([]);
    }
  });

  it("deler ikke ut den pågående måneden midtveis", async () => {
    const { t, awards } = await setup(3, "morning");
    await t.mutation(internal.monthlyAwards.backfill, {});
    expect(new Set((await awards()).map((r) => r.monthKey))).toEqual(new Set(["2026-08"]));
  });

  it("deler ut hver måned bare én gang", async () => {
    const { t, awards } = await setup(4, "morning");
    await t.mutation(internal.monthlyAwards.backfill, {});
    const first = await awards();
    expect(new Set(first.map((r) => r.monthKey)).size).toBe(2);
    expect(await t.mutation(internal.monthlyAwards.backfill, {})).toEqual([]);
    await t.mutation(internal.monthlyAwards.awardForGameweek, { gw: 4 });
    expect(await awards()).toEqual(first);
  });

  it("venter hvis en runde i måneden mangler poeng", async () => {
    const { t, awards } = await setup(2, "morning", 1);
    await t.mutation(internal.monthlyAwards.awardForGameweek, { gw: 2 });
    expect(await awards()).toEqual([]);
  });

  it("vises i profilen, og romtrofeet følger manageren ved rombytte", async () => {
    const { t, rooms } = await setup(2, "morning");
    await t.mutation(internal.monthlyAwards.awardForGameweek, { gw: 2 });
    await t.run(async (ctx) => {
      for (const team of await ctx.db.query("fpl_teams").collect()) {
        if (team.entryId === 1) await ctx.db.patch("fpl_teams", team._id, { roomId: rooms.b });
      }
    });
    const titles = async (entryId: number) =>
      (await t.query(api.rooms.getTeamProfile, { entryId }))!.monthlyTrophies.map(
        (m) => [m.title, m.place, m.roomName]
      );
    expect(await titles(1)).toEqual([["Månedens manager", 1, undefined], ["Månedens rom", 1, "Rom A"]]);
    expect(await titles(3)).toEqual([
      ["Bronse – Månedens manager", 3, undefined],
      ["Sølv – Månedens rom", 2, "Rom B"],
    ]);
  });
});
