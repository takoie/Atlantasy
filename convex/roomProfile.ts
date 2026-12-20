import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { requireUser } from "./security";
import { isStoredRoundFinal } from "./autoSyncLogic";
import { effectiveCupName, effectiveSeason, seasonFor } from "./season";
import { defaultDesign, designProblem, designValidator, greetingValidator, type RoomDesign } from "./roomDesign";
import {
  carried, cupPlace, earnedBadges, missionFor, openRound, rivalOf, roomNumbers, storyOf,
  type CupMatch, type CupPlace, type Facts, type Month, type RoomAward,
} from "./roomStats";

type Ctx = QueryCtx | MutationCtx;

/** Rommet til brukeren: der laget deres spiller, ellers det de ble registrert i. */
async function roomOf(ctx: Ctx, user: Doc<"users">): Promise<Id<"rooms"> | null> {
  if (user.fplEntryId) {
    const team = await ctx.db
      .query("fpl_teams")
      .withIndex("by_entryId", (q) => q.eq("entryId", user.fplEntryId!))
      .first();
    if (team) return team.roomId ?? null;
  }
  return user.roomId ?? null;
}

/** Brukeren og rommet de kan handle på vegne av (krever et lag i rommet). */
async function requireMember(ctx: Ctx, userId: Id<"users">) {
  const user = await requireUser(ctx, userId);
  const roomId = user.fplEntryId ? await roomOf(ctx, user) : null;
  if (!roomId) throw new Error("Du må ha et lag i et rom for å gjøre dette.");
  return { user, roomId };
}

/** Stemmer som avgjør en måned. Én stemme alene er ikke en kåring. */
const MIN_VOTES = 2;

/** Rommene med flest stemmer i en måned (flere ved likhet). */
function mostVoted(votes: Doc<"room_votes">[]): Array<Id<"rooms">> {
  const count = new Map<Id<"rooms">, number>();
  for (const x of votes) count.set(x.roomId, (count.get(x.roomId) ?? 0) + 1);
  const top = Math.max(0, ...count.values());
  return top < MIN_VOTES ? [] : [...count].filter(([, n]) => n === top).map(([id]) => id);
}

/** Alt merkene, tallene og historien til et rom regnes ut fra. Bare endelige runder er med. */
async function loadFacts(ctx: Ctx, roomId: Id<"rooms">) {
  const settings = await ctx.db.query("league_settings").first();
  const currentGw = settings?.currentGameweek ?? 1;
  const isFinal = (gw: number) => (settings && isStoredRoundFinal(gw, settings)) ?? gw < currentGw;

  const teams = await ctx.db.query("fpl_teams").withIndex("by_roomId", (q) => q.eq("roomId", roomId)).take(50);
  const scores = (
    await Promise.all(
      teams.map((t) =>
        ctx.db.query("gameweek_scores").withIndex("by_entryId_and_gw", (q) => q.eq("entryId", t.entryId)).take(60)
      )
    )
  ).flat().filter((s) => isFinal(s.gameweek));
  const rounds = (await ctx.db.query("room_gameweek_scores").withIndex("by_gameweek").take(2000))
    .filter((r) => isFinal(r.gameweek));

  const months: Month[] = (await ctx.db.query("monthly_standings").withIndex("by_monthKey").take(50)).map((m) => ({
    monthKey: m.monthKey,
    monthName: m.monthName,
    gws: m.customGwList ?? Array.from({ length: m.gameweekEnd - m.gameweekStart + 1 }, (_, i) => m.gameweekStart + i),
    final: isFinal(m.gameweekEnd),
  }));
  // Romtrofeene er lagret på hvert medlem, så samme måned kan stå flere ganger.
  const awards = new Map<string, RoomAward>();
  for (const a of await ctx.db.query("monthly_awards").withIndex("by_roomId", (q) => q.eq("roomId", roomId)).take(500))
    awards.set(a.monthKey, { monthKey: a.monthKey, monthName: a.monthName, place: a.place, score: a.score });

  const cups: CupPlace[] = [];
  const matches: CupMatch[] = [];
  for (const cup of await ctx.db.query("cups").take(30)) {
    const played = await ctx.db.query("cup_matches").withIndex("by_cupId", (q) => q.eq("cupId", cup._id)).take(300);
    const place = cupPlace(roomId, cup, played);
    if (place) cups.push({ place, cupName: effectiveCupName(cup), season: effectiveSeason(cup), date: cup.updatedAt });
    matches.push(...played.filter((m) => m.room1Id === roomId || m.room2Id === roomId));
  }

  const finest: string[] = [];
  for (const m of months.filter((x) => x.final)) {
    const votes = await ctx.db.query("room_votes").withIndex("by_monthKey", (q) => q.eq("monthKey", m.monthKey)).take(500);
    if (mostVoted(votes).includes(roomId)) finest.push(m.monthKey);
  }

  const facts: Facts = {
    roomId, entryIds: teams.map((t) => t.entryId), scores, rounds, months, awards: [...awards.values()], cups, matches, finest,
  };
  return { facts, teams, settings, currentGw, isFinal };
}

async function savedDesign(ctx: Ctx, room: Doc<"rooms">) {
  const row = await ctx.db.query("room_designs").withIndex("by_roomId", (q) => q.eq("roomId", room._id)).first();
  return { row, design: row?.design ?? defaultDesign(room.roomNumber) };
}

/** Alt romprofilen viser. `userId` er den som ser på, og trengs bare for deres egen stemme. */
export const getRoomProfile = query({
  args: { roomId: v.id("rooms"), userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const room = await ctx.db.get("rooms", args.roomId);
    if (!room) return null;
    const { facts, teams, settings, currentGw, isFinal } = await loadFacts(ctx, args.roomId);
    const { row, design } = await savedDesign(ctx, room);
    const badges = earnedBadges(facts);
    const earned = new Set<string>(badges.map((b) => b.key));

    const rooms = new Map((await ctx.db.query("rooms").take(100)).map((r) => [r._id as string, r]));
    const users = await ctx.db.query("users").withIndex("by_roomId", (q) => q.eq("roomId", args.roomId)).take(50);
    const share = carried(args.roomId, facts.entryIds, facts.rounds);
    const members = teams
      .map((t) => {
        const user = users.find((u) => u._id === t.userId || u.fplEntryId === t.entryId);
        return {
          entryId: t.entryId,
          teamName: t.teamName,
          managerName: t.managerName,
          avatar: user?.avatar ?? null,
          totalPoints: t.totalPoints,
          carried: share.get(t.entryId) ?? 0,
        };
      })
      .sort((a, b) => b.carried - a.carried || b.totalPoints - a.totalPoints);

    const month = facts.months.find((m) => !m.final) ?? null;
    const rival = rivalOf(args.roomId, facts.rounds);

    const greetings = [];
    for (const g of await ctx.db.query("room_greetings").withIndex("by_toRoomId", (q) => q.eq("toRoomId", args.roomId)).order("desc").take(12)) {
      const from = await ctx.db.get("users", g.userId);
      if (!from) continue;
      const fromRoom = await roomOf(ctx, from);
      greetings.push({
        _id: g._id,
        kind: g.kind,
        from: from.username,
        room: (fromRoom && rooms.get(fromRoom)?.name) ?? null,
        mine: g.userId === args.userId,
        createdAt: g.createdAt,
      });
    }

    // Romsnittene lagres per runde uten sesong, så bare årets dueller kan gjøres opp.
    const season = settings ? seasonFor(settings.lastSyncedAt) : null;
    const open = openRound(settings ?? { currentGameweek: currentGw });
    const scoreOf = (roomId: string, gw: number) =>
      facts.rounds.find((r) => r.roomId === roomId && r.gameweek === gw)?.averageTop2 ?? null;
    const duels = [
      ...(await ctx.db.query("room_duels").withIndex("by_challengerRoomId", (q) => q.eq("challengerRoomId", args.roomId)).order("desc").take(40)),
      ...(await ctx.db.query("room_duels").withIndex("by_opponentRoomId", (q) => q.eq("opponentRoomId", args.roomId)).order("desc").take(40)),
    ]
      .filter((d) => seasonFor(d.createdAt) === season)
      .sort((a, b) => b.gameweek - a.gameweek || b.createdAt - a.createdAt)
      .map((d) => {
        const challenged = d.challengerRoomId === args.roomId;
        const opponentId = challenged ? d.opponentRoomId : d.challengerRoomId;
        const done = d.status === "accepted" && isFinal(d.gameweek);
        const ours = done ? scoreOf(args.roomId, d.gameweek) : null;
        const theirs = done ? scoreOf(opponentId, d.gameweek) : null;
        const result =
          ours === null || theirs === null ? null : ours > theirs ? ("vant" as const) : ours < theirs ? ("tapte" as const) : ("uavgjort" as const);
        return {
          _id: d._id,
          gameweek: d.gameweek,
          challenged,
          opponentId,
          opponentName: rooms.get(opponentId)?.name ?? "Slettet rom",
          status: d.status === "pending" && d.gameweek < open ? ("expired" as const) : d.status,
          ours,
          theirs,
          result,
        };
      });

    // Taperens vimpel henger til neste runde er ferdigspilt.
    const lastFinal = Math.max(0, ...facts.rounds.map((r) => r.gameweek));
    const won = duels.find((d) => d.gameweek === lastFinal && d.result === "vant");
    const loser = won && rooms.get(won.opponentId);
    const pennant = loser ? await savedDesign(ctx, loser).then(({ design: d }) => ({ name: loser.name, color: d.color, symbol: d.symbol })) : null;

    const votes = month
      ? await ctx.db.query("room_votes").withIndex("by_monthKey", (q) => q.eq("monthKey", month.monthKey)).take(500)
      : [];

    return {
      room: { _id: room._id, name: room.name, roomNumber: room.roomNumber, tag: room.tag ?? null },
      // Merker som ikke lenger er opptjent (ny sesong) henger ikke på veggen.
      design: { ...design, badges: design.badges.filter((b) => earned.has(b)) } satisfies RoomDesign,
      changed: row ? { by: (await ctx.db.get("users", row.updatedBy))?.username ?? null, at: row.updatedAt } : null,
      members,
      numbers: roomNumbers(facts),
      badges,
      trophies: [
        ...facts.cups.map((c) => ({ shape: "cup" as const, place: c.place, date: c.date, title: "Cupen", line: c.cupName.replace(c.season, "").trim(), detail: c.season })),
        ...facts.awards.map((a) => {
          const [year, m] = a.monthKey.split("-").map(Number);
          return { shape: "room" as const, place: a.place, date: Date.UTC(year, m, 0, 12), title: "Månedens rom", line: a.monthName, detail: `${a.score.toLocaleString("nb-NO")} p` };
        }),
      ].sort((a, b) => a.place - b.place || b.date - a.date),
      mission: month && { monthName: month.monthName, ...missionFor(month, facts) },
      rival: rival && { ...rival, name: rooms.get(rival.roomId)?.name ?? "Slettet rom" },
      story: storyOf(facts, users.map((u) => ({ name: u.username, joinedAt: u.createdAt }))).slice(0, 60),
      greetings,
      duels,
      pennant,
      openGw: open <= 38 ? open : null,
      vote: month && {
        monthName: month.monthName,
        count: votes.filter((x) => x.roomId === args.roomId).length,
        mine: votes.find((x) => x.userId === args.userId)?.roomId ?? null,
      },
    };
  },
});

/** Antall utfordringer rommet ikke har svart på. Vises i sidemenyen. */
export const countChallenges = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, args) => {
    const settings = await ctx.db.query("league_settings").first();
    const open = openRound(settings ?? { currentGameweek: 1 });
    const rows = await ctx.db.query("room_duels").withIndex("by_opponentRoomId", (q) => q.eq("opponentRoomId", args.roomId)).order("desc").take(40);
    const season = settings ? seasonFor(settings.lastSyncedAt) : null;
    return rows.filter((d) => d.status === "pending" && d.gameweek >= open && seasonFor(d.createdAt) === season).length;
  },
});

/** Lagrer innredningen. Alle med lag i rommet kan innrede det; administrator kan innrede alle. */
export const saveDesign = mutation({
  args: { userId: v.id("users"), roomId: v.id("rooms"), design: designValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.userId);
    if (user.role !== "admin" && (await requireMember(ctx, args.userId)).roomId !== args.roomId)
      throw new Error("Bare de som har lag i rommet kan innrede det.");
    const room = await ctx.db.get("rooms", args.roomId);
    if (!room) throw new Error("Rommet finnes ikke.");

    const { row, design: saved } = await savedDesign(ctx, room);
    const { facts } = await loadFacts(ctx, args.roomId);
    const earned = new Set<string>(earnedBadges(facts).map((b) => b.key));
    const problem = designProblem(args.design, saved, earned);
    if (problem) throw new Error(problem);

    const next = { design: { ...args.design, motto: args.design.motto.trim() }, updatedBy: user._id, updatedAt: Date.now() };
    if (row) await ctx.db.patch("room_designs", row._id, next);
    else await ctx.db.insert("room_designs", { roomId: args.roomId, ...next });
    return null;
  },
});

/** Legger igjen en ferdig hilsen i gjesteboka. Hver bruker har én hilsen per rom; en ny erstatter den gamle. */
export const greet = mutation({
  args: { userId: v.id("users"), roomId: v.id("rooms"), kind: greetingValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.userId);
    if (!(await ctx.db.get("rooms", args.roomId))) throw new Error("Rommet finnes ikke.");
    if ((await roomOf(ctx, user)) === args.roomId) throw new Error("Gjesteboka er for dem som er på besøk.");
    const old = await ctx.db
      .query("room_greetings")
      .withIndex("by_userId_and_toRoomId", (q) => q.eq("userId", user._id).eq("toRoomId", args.roomId))
      .first();
    if (old?.kind === args.kind) return null;
    if (old) await ctx.db.delete("room_greetings", old._id);
    await ctx.db.insert("room_greetings", { toRoomId: args.roomId, userId: user._id, kind: args.kind, createdAt: Date.now() });
    return null;
  },
});

/** Dueller der rommet alt er opptatt i en runde. */
async function accepted(ctx: Ctx, roomId: Id<"rooms">, gameweek: number, since: string) {
  const rows = [
    ...(await ctx.db.query("room_duels").withIndex("by_challengerRoomId", (q) => q.eq("challengerRoomId", roomId)).order("desc").take(80)),
    ...(await ctx.db.query("room_duels").withIndex("by_opponentRoomId", (q) => q.eq("opponentRoomId", roomId)).order("desc").take(80)),
  ];
  return rows.filter((d) => d.gameweek === gameweek && seasonFor(d.createdAt) === since);
}

/** Utfordrer et rom til den første runden som ikke har startet. */
export const challenge = mutation({
  args: { userId: v.id("users"), opponentRoomId: v.id("rooms") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, roomId } = await requireMember(ctx, args.userId);
    if (roomId === args.opponentRoomId) throw new Error("Dere kan ikke utfordre dere selv.");
    if (!(await ctx.db.get("rooms", args.opponentRoomId))) throw new Error("Rommet finnes ikke.");
    const settings = await ctx.db.query("league_settings").first();
    if (!settings) throw new Error("Sesongen har ikke startet.");
    const now = Date.now();
    const gameweek = openRound(settings, now);
    if (gameweek > 38) throw new Error("Det er ingen flere runder å utfordre til.");

    const season = seasonFor(now);
    const ours = await accepted(ctx, roomId, gameweek, season);
    if (ours.some((d) => d.status === "accepted")) throw new Error(`Dere har alt en duell i runde ${gameweek}.`);
    if (ours.some((d) => d.status === "pending" && (d.challengerRoomId === args.opponentRoomId)))
      throw new Error("De har alt utfordret dere. Svar på utfordringen i stedet.");
    if (ours.some((d) => d.status === "pending" && d.challengerRoomId === roomId))
      throw new Error("Dere har alt en utfordring som venter på svar.");
    if (ours.some((d) => d.status === "declined" && d.opponentRoomId === args.opponentRoomId))
      throw new Error("De har takket nei til denne runden.");
    if ((await accepted(ctx, args.opponentRoomId, gameweek, season)).some((d) => d.status === "accepted"))
      throw new Error(`De har alt en duell i runde ${gameweek}.`);
    await ctx.db.insert("room_duels", {
      challengerRoomId: roomId, opponentRoomId: args.opponentRoomId, gameweek, status: "pending", createdBy: user._id, createdAt: now,
    });
    return null;
  },
});

/** Svarer på en utfordring (det utfordrede rommet) eller trekker den (det som utfordret). */
export const answerChallenge = mutation({
  args: { userId: v.id("users"), duelId: v.id("room_duels"), answer: v.union(v.literal("accept"), v.literal("decline"), v.literal("withdraw")) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { roomId } = await requireMember(ctx, args.userId);
    const duel = await ctx.db.get("room_duels", args.duelId);
    if (!duel || duel.status !== "pending") throw new Error("Utfordringen er ikke åpen lenger.");
    if (roomId !== (args.answer === "withdraw" ? duel.challengerRoomId : duel.opponentRoomId))
      throw new Error("Det er ikke ditt rom som skal svare på denne.");
    if (args.answer === "withdraw") {
      await ctx.db.delete("room_duels", duel._id);
      return null;
    }
    if (args.answer === "accept") {
      const now = Date.now();
      const settings = await ctx.db.query("league_settings").first();
      if (!settings || duel.gameweek < openRound(settings, now)) throw new Error("Runden har startet, så det er for sent å svare.");
      const season = seasonFor(now);
      for (const id of [duel.challengerRoomId, duel.opponentRoomId])
        if ((await accepted(ctx, id, duel.gameweek, season)).some((d) => d.status === "accepted"))
          throw new Error(`${id === roomId ? "Dere" : "De"} har alt en duell i runde ${duel.gameweek}.`);
    }
    await ctx.db.patch("room_duels", duel._id, { status: args.answer === "accept" ? "accepted" : "declined" });
    return null;
  },
});

/** Stemmer på månedens fineste rom. Én stemme per bruker, og den kan flyttes til måneden er over. */
export const vote = mutation({
  args: { userId: v.id("users"), roomId: v.id("rooms") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.userId);
    if (!(await ctx.db.get("rooms", args.roomId))) throw new Error("Rommet finnes ikke.");
    if ((await roomOf(ctx, user)) === args.roomId) throw new Error("Du kan ikke stemme på ditt eget rom.");
    const settings = await ctx.db.query("league_settings").first();
    if (!settings) throw new Error("Sesongen har ikke startet.");
    const months = await ctx.db.query("monthly_standings").withIndex("by_monthKey").take(50);
    const month = months.find((m) => !(isStoredRoundFinal(m.gameweekEnd, settings) ?? m.gameweekEnd < settings.currentGameweek));
    if (!month) throw new Error("Det er ingen avstemning nå.");
    const old = await ctx.db
      .query("room_votes")
      .withIndex("by_monthKey_and_userId", (q) => q.eq("monthKey", month.monthKey).eq("userId", user._id))
      .first();
    if (old) await ctx.db.patch("room_votes", old._id, { roomId: args.roomId });
    else await ctx.db.insert("room_votes", { monthKey: month.monthKey, userId: user._id, roomId: args.roomId });
    return null;
  },
});

/** Fjerner alt som hører til romprofilen. Brukes når et rom slettes, eller når alt nullstilles. */
export async function deleteRoomProfiles(ctx: MutationCtx, roomId?: Id<"rooms">) {
  const hits = (id: Id<"rooms">) => roomId === undefined || id === roomId;
  for (const d of await ctx.db.query("room_designs").collect()) if (hits(d.roomId)) await ctx.db.delete("room_designs", d._id);
  for (const g of await ctx.db.query("room_greetings").collect()) if (hits(g.toRoomId)) await ctx.db.delete("room_greetings", g._id);
  for (const x of await ctx.db.query("room_votes").collect()) if (hits(x.roomId)) await ctx.db.delete("room_votes", x._id);
  for (const d of await ctx.db.query("room_duels").collect())
    if (hits(d.challengerRoomId) || hits(d.opponentRoomId)) await ctx.db.delete("room_duels", d._id);
}
