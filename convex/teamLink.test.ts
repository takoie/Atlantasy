/// <reference types="vite/client" />
// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const credentials = { username: "Nora", password: "1234" };

async function setup() {
  const t = convexTest(schema, modules);
  const roomId = await t.run(async ({ db }) => {
    const id = await db.insert("rooms", { roomNumber: 7, name: "Nord", tag: "N", createdAt: 1 });
    await db.insert("invite_codes", {
      code: "TEST", role: "user", targetRoomId: id, expiresAt: Date.now() + 60000,
      maxUses: 3, usedCount: 0, createdAt: 1,
    });
    await db.insert("fpl_teams", {
      entryId: 42, teamName: "United", managerName: "Nora Nord", roomId: id,
      active: true, totalPoints: 313, currentGwPoints: 46, currentGwTransfersCost: 4, lastUpdated: 1,
    });
    return id;
  });
  const register = { ...credentials, inviteCode: "TEST", customRoomNickname: "A7 - Nytt" };
  const check = async () => {
    expect(await t.run(({ db }) => db.get(roomId))).toMatchObject({ name: "Nord", tag: "N" });
    expect(await t.query(api.rooms.getAllFplTeams)).toMatchObject([
      { roomId, teamName: "United", managerName: "Nora Nord", totalPoints: 313 },
    ]);
  };
  return { t, register, check, roomId };
}

it("keeps admin names on registration, PIN login and another member joining", async () => {
  const { t, register, check } = await setup();
  const { userId } = await t.mutation(api.auth.loginOrRegister, {
    ...register, fplEntryId: 42, fplTeamName: "Old", fplManagerName: "Old manager",
  });
  await check();
  expect(await t.query(api.auth.getUser, { userId })).toMatchObject({
    fplTeamName: "United", fplManagerName: "Nora Nord",
  });
  expect(await t.mutation(api.auth.loginOrRegister, credentials)).toMatchObject({ userId, isNew: false });
  await t.mutation(api.auth.loginOrRegister, { ...register, username: "Per" });
  await check();
});

it("links once after PIN login and rejects a second owner", async () => {
  const { t, register, check } = await setup();
  await t.mutation(api.auth.loginOrRegister, register);
  const { userId } = await t.mutation(api.auth.loginOrRegister, credentials);
  await t.mutation(api.auth.claimMyFplTeam, { userId, fplEntryId: 42 });
  const other = await t.mutation(api.auth.loginOrRegister, { ...register, username: "Per" });
  await expect(t.mutation(api.auth.claimMyFplTeam, { userId: other.userId, fplEntryId: 42 })).rejects.toThrow(/allerede/);
  await check();
});

it("keeps winner history and respects admin permissions", async () => {
  const { t, register, roomId, check } = await setup();
  const { userId } = await t.mutation(api.auth.loginOrRegister, register);
  const award = {
    adminUserId: userId, roomId, winnerName: "Nord", winnerType: "room",
    monthKey: "2026-09", monthName: "September", message: "Gratulerer!", score: 120, authorName: "Nora",
  };
  await expect(t.mutation(api.admin.declareMonthWinner, award)).rejects.toThrow();
  await t.run(({ db }) => db.patch("users", userId, { role: "admin" }));
  await t.mutation(api.admin.declareMonthWinner, award);
  await t.mutation(api.admin.declareMonthWinner, { ...award, monthKey: "2026-10", monthName: "Oktober" });
  const winners = await t.query(api.admin.getMonthWinners);
  expect(winners.roomWinner).toMatchObject({ winningRoomId: roomId, monthName: "Oktober", winningScore: 120 });
  expect(winners.history).toContainEqual(expect.objectContaining({ monthName: "September", isPinned: false }));
  await check();
});

it("uses the selected month for both rankings and league facts", async () => {
  const { t } = await setup();
  await t.run(async ({ db }) => {
    await db.insert("league_settings", {
      leagueId: 1, leagueName: "Test", currentGameweek: 2, deductTransferHits: true,
      autoSyncEnabled: false, syncIntervalMinutes: 60, lastSyncedAt: 1, adminPin: "test",
    });
    for (const gw of [1, 2]) {
      const monthKey = "2026-0" + (7 + gw);
      await db.insert("monthly_standings", {
        monthKey, monthName: gw === 1 ? "August" : "September",
        gameweekStart: gw, gameweekEnd: gw, isCompleted: false,
      });
      await db.insert("gameweek_scores", {
        entryId: 42, gameweek: gw, monthKey, points: gw * 10, transfersCost: 0,
        netPoints: gw * 10, benchPoints: gw * 3, lastCalculated: 1,
      });
    }
  });
  const args = { sortBy: "month", monthKey: "2026-08" };
  const rooms = await t.query(api.rooms.getLeaderboard, args);
  const players = await t.query(api.rooms.getIndividualLeaderboard, args);
  const stats = await t.query(api.rooms.getLeagueFunStats, { timeframe: "month", monthKey: args.monthKey });
  expect(rooms[0].monthKey).toBe(args.monthKey);
  expect(players[0].effectivePoints).toBe(10);
  expect(stats.benchNightmares[0].benchPoints).toBe(3);
  expect(stats.gameweeksInWindow).toEqual([1]);
});

it("remembers preferences per user and changes only the given ones", async () => {
  const { t, register } = await setup();
  const { userId } = await t.mutation(api.auth.loginOrRegister, register);
  const per = await t.mutation(api.auth.loginOrRegister, { ...register, username: "Per" });
  const get = async (id: typeof userId) =>
    (await t.query(api.auth.listUsers)).find((u) => u._id === id);

  await t.mutation(api.auth.savePreferences, { userId, theme: "light" });
  await t.mutation(api.auth.savePreferences, { userId, favoriteEntryId: 42 });
  await t.mutation(api.auth.savePreferences, { userId, compactMenu: true });
  await t.mutation(api.auth.loginOrRegister, credentials);
  expect(await get(userId)).toMatchObject({ theme: "light", favoriteEntryId: 42, compactMenu: true });

  await t.mutation(api.auth.savePreferences, { userId, favoriteEntryId: null });
  expect(await get(userId)).toMatchObject({ theme: "light", compactMenu: true });
  expect((await get(userId))?.favoriteEntryId).toBeUndefined();
  expect((await get(per.userId))?.theme).toBeUndefined();
});
