/// <reference types="vite/client" />
// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";
import { LOCKS, defaultDesign, designProblem } from "./roomDesign";
import { cupPlace, earnedBadges, longestRun, missionFor, openRound, rivalOf, type Facts, type RoomRound } from "./roomStats";

const modules = import.meta.glob("./**/*.ts");
const HOUR = 3600_000;

const round = (roomId: string, gameweek: number, averageTop2: number): RoomRound =>
  ({ roomId, gameweek, averageTop2, top1EntryId: 1, top2EntryId: 2 });

/** Rom a mot b og c i fire runder: august er runde 1–2 og september runde 3–4. */
function facts(change: Partial<Facts> = {}): Facts {
  const score = (entryId: number, gameweek: number) =>
    ({ entryId, gameweek, points: 50, transfersCost: 0, benchPoints: 5, captainPoints: 6 });
  return {
    roomId: "a", entryIds: [1, 2],
    scores: [1, 2, 3, 4].flatMap((gw) => [score(1, gw), score(2, gw)]),
    rounds: [1, 2, 3, 4].flatMap((gw) => [round("a", gw, 60), round("b", gw, 61), round("c", gw, 40)]),
    months: [
      { monthKey: "2026-08", monthName: "August 2026", gws: [1, 2], final: true },
      { monthKey: "2026-09", monthName: "September 2026", gws: [3, 4], final: true },
    ],
    awards: [], cups: [], matches: [], finest: [], ...change,
  };
}
const keys = (f: Facts) => earnedBadges(f).map((b) => b.key);

describe("merkene", () => {
  it("gir månedsmerke og cupmerke bare for seier", () => {
    const got = keys(facts({
      awards: [
        { monthKey: "2026-08", monthName: "August 2026", place: 1, score: 120 },
        { monthKey: "2026-09", monthName: "September 2026", place: 2, score: 110 },
      ],
      cups: [{ place: 2, cupName: "Cup", season: "2026/2027", date: 0 }],
    }));
    expect(got).toContain("aug");
    expect(got).not.toContain("sep");
    expect(got).not.toContain("cup");
  });

  it("krever tre seire på rad uten hull til Hat trick", () => {
    const wins = (gws: number[]) => facts({ rounds: gws.flatMap((gw) => [round("a", gw, 70), round("b", gw, 50)]) });
    expect(keys(wins([1, 2, 3]))).toContain("rad");
    expect(keys(wins([1, 2, 4]))).not.toContain("rad");
    expect(longestRun([{ gw: 1 }, { gw: 2 }, { gw: 4 }], () => true)).toEqual({ length: 2, endGw: 2 });
  });

  it("gir Iskalde bare når alle runder er registrert og ingen tok minus", () => {
    expect(keys(facts())).toContain("null");
    const hit = facts();
    hit.scores = hit.scores.map((s) => ({ ...s, transfersCost: s.entryId === 1 ? 4 : 0 }));
    expect(keys(hit)).not.toContain("null");
    const hole = facts();
    hole.scores = hole.scores.filter((s) => !(s.entryId === 1 && (s.gameweek === 1 || s.gameweek === 3)));
    expect(keys(hole)).not.toContain("null");
  });

  it("gir Kapteinsklubben bare når alle kapteinene er kjent", () => {
    const captains = (first: number | undefined) => {
      const f = facts();
      f.scores = f.scores.map((s) => ({ ...s, captainPoints: s.entryId === 1 ? first : 12 }));
      return keys(f);
    };
    expect(captains(10)).toContain("kap");
    expect(captains(9)).not.toContain("kap");
    expect(captains(undefined)).not.toContain("kap");
  });

  it("gir Benkesliterne over 40 poeng til sammen", () => {
    const bench = (n: number) => facts({ scores: facts().scores.map((s) => ({ ...s, benchPoints: n })) });
    expect(keys(bench(20))).not.toContain("benk");
    expect(keys(bench(21))).toContain("benk");
  });

  it("gir Opp fra kjelleren og Rød lykt", () => {
    const rooms = ["b", "c", "d", "e"];
    const rounds = [1, 2, 3, 4].flatMap((gw) => [
      round("a", gw, gw < 3 ? 30 : 80), ...rooms.map((r, i) => round(r, gw, 50 + i)),
    ]);
    expect(keys(facts({ rounds }))).toEqual(expect.arrayContaining(["come", "lykt"]));
    expect(keys(facts({ rounds, months: facts().months.map((m) => ({ ...m, final: false })) }))).not.toContain("lykt");
  });

  it("gir Målfoto bare for knappe seire", () => {
    const cup = (room1Score: number, winnerRoomId: string) =>
      keys(facts({ matches: [{ status: "completed", winnerRoomId, room1Score, room2Score: 50 }] }));
    expect(cup(50.5, "a")).toContain("foto");
    expect(cup(51, "a")).not.toContain("foto");
    expect(cup(50.5, "b")).not.toContain("foto");
  });
});

it("regner oppdraget som glippet så snart noen tar minuspoeng", () => {
  const month = { monthKey: "2026-12", monthName: "Desember 2026", gws: [1, 2, 3], final: false };
  const f = facts();
  expect(missionFor(month, f)).toMatchObject({ key: "minus", state: "apent", played: 3, rounds: 3 });
  expect(missionFor({ ...month, final: true }, f).state).toBe("klart");
  f.scores[0].transfersCost = 4;
  expect(missionFor(month, f).state).toBe("glapp");
});

it("finner rivalen som oftest ligger tett på", () => {
  expect(rivalOf("a", facts().rounds)).toMatchObject({ roomId: "b", close: 4, wins: 0, losses: 4 });
  expect(rivalOf("a", facts().rounds.filter((r) => r.gameweek < 3))).toBeNull();
});

it("leser cupplassen, også fra eldre cuper", () => {
  expect(cupPlace("a", { winnerRoomId: "a" }, [])).toBe(1);
  expect(cupPlace("a", { winnerRoomId: "b" }, [
    { bracketType: "grand_final", roundTitle: "Finale", status: "completed", winnerRoomId: "b", loserRoomId: "a" },
  ])).toBe(2);
  expect(cupPlace("a", {}, [])).toBeNull();
});

it("finner første runde som ikke har startet", () => {
  expect(openRound({ currentGameweek: 16 })).toBe(17);
  expect(openRound({ currentGameweek: 16, nextGw: 17, nextDeadlineAt: 100 }, 99)).toBe(17);
  expect(openRound({ currentGameweek: 16, nextGw: 17, nextDeadlineAt: 100 }, 100)).toBe(18);
  expect(openRound({ currentGameweek: 17, nextGw: 17, nextDeadlineAt: 100 }, 50)).toBe(18);
});

it("låser det som må vinnes, men lar det som alt står, stå", () => {
  const saved = defaultDesign(1);
  const won = new Set(["des"]);
  for (const key of Object.keys(LOCKS)) {
    const [field, value] = key.split(".");
    const next = { ...saved, [field]: value };
    expect(designProblem(next, saved, new Set())).toMatch(/må vinnes/);
    expect(designProblem(next, next, new Set())).toBeNull();
  }
  expect(designProblem({ ...saved, symbol: "krone" }, saved, won)).toBeNull();
  expect(designProblem({ ...saved, badges: ["cup"] }, saved, won)).toMatch(/ikke fått/);
  expect(designProblem({ ...saved, badges: ["des", "des"] }, saved, won)).not.toBeNull();
  expect(designProblem({ ...saved, stats: ["snitt", "topp", "benk", "minus"] }, saved, won)).not.toBeNull();
  expect(designProblem({ ...saved, motto: "x".repeat(35) }, saved, won)).not.toBeNull();
});

/** To rom med ett lag og én bruker hver, pluss en bruker uten lag. Runde 2 er den neste. */
async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async ({ db }) => {
    const now = Date.now();
    await db.insert("league_settings", {
      leagueId: 1, leagueName: "Test", currentGameweek: 1, deductTransferHits: true, autoSyncEnabled: true,
      syncIntervalMinutes: 10, lastSyncedAt: now, adminPin: "x", autoSyncGw: 1, autoSyncStage: "morning",
      nextGw: 2, nextDeadlineAt: now + HOUR,
    });
    await db.insert("monthly_standings", {
      monthKey: "2026-08", monthName: "August 2026", gameweekStart: 1, gameweekEnd: 2, customGwList: [1, 2], isCompleted: false,
    });
    const make = async (n: number, name: string) => {
      const room = await db.insert("rooms", { roomNumber: n, name, createdAt: 1 });
      const user = await db.insert("users", { username: `bruker${n}`, role: "user", fplEntryId: n, roomId: room, createdAt: now });
      await db.insert("fpl_teams", {
        entryId: n, teamName: `Lag ${n}`, managerName: `Leder ${n}`, roomId: room, active: true, totalPoints: 0,
        currentGwPoints: 0, currentGwTransfersCost: 0, lastUpdated: 1,
      });
      return { room, user };
    };
    const a = await make(1, "Nord");
    const b = await make(2, "Sør");
    const c = await make(3, "Vest");
    const guest = await db.insert("users", { username: "gjest", role: "user", createdAt: now });
    return { a, b, c, guest };
  });
  const profile = (roomId: Id<"rooms">, userId?: Id<"users">) => t.query(api.roomProfile.getRoomProfile, { roomId, userId });
  const finish = (gw: number, scores: Array<[Id<"rooms">, number]>) =>
    t.run(async ({ db }) => {
      const s = (await db.query("league_settings").first())!;
      await db.patch("league_settings", s._id, { currentGameweek: gw, autoSyncGw: gw, nextGw: gw + 1 });
      for (const [roomId, averageTop2] of scores)
        await db.insert("room_gameweek_scores", {
          roomId, gameweek: gw, averageTop2, top1EntryId: 1, top1Points: 0, top2EntryId: 0, top2Points: 0, deductedHits: true, lastCalculated: 1,
        });
    });
  return { t, ...ids, profile, finish };
}

it("lar bare rommets egne innrede, og husker hvem som gjorde det", async () => {
  const { t, a, b, guest, profile } = await setup();
  const design = { ...defaultDesign(1), motto: "  Alltid klare  ", pet: "katt" as const };
  for (const userId of [b.user, guest])
    await expect(t.mutation(api.roomProfile.saveDesign, { userId, roomId: a.room, design })).rejects.toThrow(/lag i/);
  await expect(t.mutation(api.roomProfile.saveDesign, { userId: a.user, roomId: a.room, design: { ...design, pet: "papegoye" } }))
    .rejects.toThrow(/vinn cupen/);
  await t.mutation(api.roomProfile.saveDesign, { userId: a.user, roomId: a.room, design });
  expect(await profile(a.room)).toMatchObject({ design: { motto: "Alltid klare", pet: "katt" }, changed: { by: "bruker1" } });
  await t.run(({ db }) => db.patch("users", guest, { role: "admin" }));
  await t.mutation(api.roomProfile.saveDesign, { userId: guest, roomId: a.room, design: { ...design, pet: "hund" } });
  expect(await t.run(({ db }) => db.query("room_designs").collect())).toHaveLength(1);
});

it("har én hilsen per besøkende, og ingen fra eget rom", async () => {
  const { t, a, b, profile } = await setup();
  const greet = (userId: Id<"users">, kind: "respekt" | "flaks") => t.mutation(api.roomProfile.greet, { userId, roomId: a.room, kind });
  await expect(greet(a.user, "respekt")).rejects.toThrow(/besøk/);
  await greet(b.user, "respekt");
  await greet(b.user, "flaks");
  expect((await profile(a.room, b.user))?.greetings).toMatchObject([{ kind: "flaks", from: "bruker2", room: "Sør", mine: true }]);
});

it("kårer månedens fineste rom når måneden er over", async () => {
  const { t, a, b, c, profile, finish } = await setup();
  const vote = (userId: Id<"users">, roomId: Id<"rooms">) => t.mutation(api.roomProfile.vote, { userId, roomId });
  await expect(vote(a.user, a.room)).rejects.toThrow(/eget/);
  await vote(b.user, c.room);
  await vote(b.user, a.room);
  expect((await profile(a.room, b.user))?.vote).toMatchObject({ count: 1, mine: a.room });
  await vote(c.user, a.room);
  expect((await profile(a.room))?.badges.map((x) => x.key)).not.toContain("fin");
  await finish(2, [[a.room, 50], [b.room, 50], [c.room, 50]]);
  expect((await profile(a.room))?.badges.map((x) => x.key)).toContain("fin");
  await expect(vote(b.user, a.room)).rejects.toThrow(/ingen avstemning/);
});

it("gjør opp en duell, og henger opp taperens vimpel til neste runde er ferdig", async () => {
  const { t, a, b, c, guest, profile, finish } = await setup();
  const challenge = (userId: Id<"users">, opponentRoomId: Id<"rooms">) => t.mutation(api.roomProfile.challenge, { userId, opponentRoomId });
  const duels = () => t.run(({ db }) => db.query("room_duels").collect());
  await expect(challenge(a.user, a.room)).rejects.toThrow(/selv/);
  await expect(challenge(guest, a.room)).rejects.toThrow(/lag i et rom/);
  await challenge(a.user, b.room);
  await expect(challenge(a.user, c.room)).rejects.toThrow(/venter på svar/);
  await expect(challenge(b.user, a.room)).rejects.toThrow(/Svar på/);
  expect(await t.query(api.roomProfile.countChallenges, { roomId: b.room })).toBe(1);

  const [duel] = await duels();
  const answer = (userId: Id<"users">, kind: "accept" | "decline" | "withdraw") =>
    t.mutation(api.roomProfile.answerChallenge, { userId, duelId: duel._id, answer: kind });
  await expect(answer(a.user, "accept")).rejects.toThrow(/ikke ditt rom/);
  await expect(answer(b.user, "withdraw")).rejects.toThrow(/ikke ditt rom/);
  await answer(b.user, "accept");
  await expect(answer(b.user, "decline")).rejects.toThrow(/ikke åpen/);
  await expect(challenge(c.user, b.room)).rejects.toThrow(/alt en duell/);
  expect((await profile(a.room))?.pennant).toBeNull();

  await finish(2, [[a.room, 61], [b.room, 60.5], [c.room, 40]]);
  expect((await profile(a.room))).toMatchObject({ pennant: { name: "Sør" }, duels: [{ result: "vant", ours: 61, theirs: 60.5 }] });
  expect((await profile(b.room))).toMatchObject({ pennant: null, duels: [{ result: "tapte" }] });
  await finish(3, [[a.room, 50], [b.room, 50], [c.room, 40]]);
  expect((await profile(a.room))?.pennant).toBeNull();
});

it("slipper ikke inn utfordringer eller svar etter fristen", async () => {
  const { t, a, b } = await setup();
  await t.mutation(api.roomProfile.challenge, { userId: a.user, opponentRoomId: b.room });
  await t.run(async ({ db }) => db.patch("league_settings", (await db.query("league_settings").first())!._id, { nextDeadlineAt: Date.now() - 1 }));
  const [duel] = await t.run(({ db }) => db.query("room_duels").collect());
  expect(duel.gameweek).toBe(2);
  await expect(t.mutation(api.roomProfile.answerChallenge, { userId: b.user, duelId: duel._id, answer: "accept" })).rejects.toThrow(/for sent/);
  await t.mutation(api.roomProfile.challenge, { userId: a.user, opponentRoomId: b.room });
  expect((await t.run(({ db }) => db.query("room_duels").collect())).map((d) => d.gameweek)).toEqual([2, 3]);
});

it("rydder opp når et rom slettes", async () => {
  const { t, a, b, guest, profile } = await setup();
  await t.run(({ db }) => db.patch("users", guest, { role: "admin" }));
  await t.mutation(api.roomProfile.saveDesign, { userId: a.user, roomId: a.room, design: defaultDesign(1) });
  await t.mutation(api.roomProfile.greet, { userId: b.user, roomId: a.room, kind: "fint" });
  await t.mutation(api.roomProfile.vote, { userId: b.user, roomId: a.room });
  await t.mutation(api.roomProfile.challenge, { userId: b.user, opponentRoomId: a.room });
  await t.mutation(api.rooms.deleteRoom, { adminUserId: guest, roomId: a.room });
  for (const table of ["room_designs", "room_greetings", "room_votes", "room_duels"] as const)
    expect(await t.run(({ db }) => db.query(table).collect())).toEqual([]);
  expect(await profile(a.room)).toBeNull();
});
