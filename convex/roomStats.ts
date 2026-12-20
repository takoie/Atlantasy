/**
 * Rene beregninger for romprofilen: tall, merker, oppdrag, rival og historie.
 * Ingen I/O. `scores` og `rounds` skal bare inneholde runder med endelige poeng.
 */
import { MONTH_BADGES, type BadgeKey } from "./roomDesign";

/** Poengene til ett lag i én runde (gameweek_scores). */
export type TeamRound = {
  entryId: number;
  gameweek: number;
  points: number;
  transfersCost: number;
  benchPoints?: number;
  captainPoints?: number;
};
/** Romsnittet i én runde (room_gameweek_scores), for alle rom. */
export type RoomRound = {
  roomId: string;
  gameweek: number;
  averageTop2: number;
  top1EntryId: number;
  top2EntryId: number;
};
/** `final` = alle månedens runder er endelige. */
export type Month = { monthKey: string; monthName: string; gws: number[]; final: boolean };
export type RoomAward = { monthKey: string; monthName: string; place: 1 | 2 | 3; score: number };
export type CupPlace = { place: 1 | 2 | 3; cupName: string; season: string; date: number };
export type CupMatch = { winnerRoomId?: string; room1Score?: number; room2Score?: number; status: string; isBye?: boolean };

export type Facts = {
  roomId: string;
  entryIds: number[];
  scores: TeamRound[];
  rounds: RoomRound[];
  months: Month[];
  awards: RoomAward[];
  cups: CupPlace[];
  matches: CupMatch[];
  /** Månedene der rommet ble kåret til ligaens fineste. */
  finest: string[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const monthNumber = (monthKey: string) => Number(monthKey.split("-")[1]);

/** Plassen til rommet i hver runde. Lik score gir delt plass. */
export function roundPlaces(roomId: string, rounds: RoomRound[]): Array<{ gw: number; score: number; place: number }> {
  return rounds
    .filter((r) => r.roomId === roomId)
    .map((r) => ({
      gw: r.gameweek,
      score: r.averageTop2,
      place: 1 + rounds.filter((o) => o.gameweek === r.gameweek && o.averageTop2 > r.averageTop2).length,
    }))
    .sort((a, b) => a.gw - b.gw);
}

/** Lengste rekke av påfølgende runder der `ok` holder. Et hull i rundene bryter rekken. */
export function longestRun<T extends { gw: number }>(rows: T[], ok: (row: T) => boolean): { length: number; endGw: number | null } {
  let best = { length: 0, endGw: null as number | null };
  let run = 0;
  let previous: number | null = null;
  for (const row of rows) {
    if (previous !== null && row.gw !== previous + 1) run = 0;
    run = ok(row) ? run + 1 : 0;
    if (run > best.length) best = { length: run, endGw: row.gw };
    previous = row.gw;
  }
  return best;
}

/** Romtabellen for en gitt mengde runder: poengsum og plass per rom. */
function table(rounds: RoomRound[], include: (gw: number) => boolean) {
  const totals = new Map<string, number>();
  for (const r of rounds) if (include(r.gameweek)) totals.set(r.roomId, (totals.get(r.roomId) ?? 0) + r.averageTop2);
  const rows = [...totals].map(([roomId, total]) => ({ roomId, total: round1(total) }));
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((o) => o.total > r.total).length }));
}

export function roomNumbers({ roomId, entryIds, scores, rounds }: Pick<Facts, "roomId" | "entryIds" | "scores" | "rounds">) {
  const mine = roundPlaces(roomId, rounds);
  const own = scores.filter((s) => entryIds.includes(s.entryId));
  const season = table(rounds, () => true);
  const best = mine.reduce<(typeof mine)[number] | null>((top, r) => (!top || r.score > top.score ? r : top), null);
  return {
    played: mine.length,
    snitt: mine.length ? round1(sum(mine.map((r) => r.score)) / mine.length) : null,
    topp: best && { score: best.score, gw: best.gw },
    seire: mine.filter((r) => r.place === 1).length,
    plass: season.find((r) => r.roomId === roomId)?.place ?? null,
    rooms: season.length,
    rekke: longestRun(mine, (r) => r.place <= 3).length,
    kaptein: sum(own.map((s) => s.captainPoints ?? 0)),
    minus: sum(own.map((s) => s.transfersCost)),
    benk: sum(own.map((s) => s.benchPoints ?? 0)),
  };
}

/* ---------- Månedens oppdrag ---------- */

export type Mission = {
  key: "minus" | "snitt" | "kaptein" | "benk";
  value: number;
  target: number;
  /** Runder som er spilt, og hvor mange måneden har. */
  played: number;
  rounds: number;
  state: "apent" | "klart" | "glapp";
};

const MISSIONS = [
  { key: "minus", target: 0, atMost: true },
  { key: "snitt", target: 60, atMost: false },
  { key: "kaptein", target: 7, atMost: false },
  { key: "benk", target: 8, atMost: true },
] as const;

/** Alle rom har samme oppdrag. Hvilket det er, følger kalendermåneden. */
export function missionFor(month: Month, facts: Pick<Facts, "roomId" | "entryIds" | "scores" | "rounds">): Mission {
  const { key, target, atMost } = MISSIONS[monthNumber(month.monthKey) % MISSIONS.length];
  const own = facts.scores.filter((s) => facts.entryIds.includes(s.entryId) && month.gws.includes(s.gameweek));
  const average = (list: number[]) => (list.length ? round1(sum(list) / list.length) : 0);
  const room = facts.rounds.filter((r) => r.roomId === facts.roomId && month.gws.includes(r.gameweek));
  const value =
    key === "minus" ? sum(own.map((s) => s.transfersCost))
    : key === "snitt" ? average(room.map((r) => r.averageTop2))
    : key === "kaptein" ? average(own.flatMap((s) => s.captainPoints ?? []))
    : average(own.flatMap((s) => s.benchPoints ?? []));
  const played = new Set(own.map((s) => s.gameweek)).size;
  const reached = played > 0 && (atMost ? value <= target : value >= target);
  // Et minuspoeng kan ikke tas tilbake, så det oppdraget kan glippe før måneden er over.
  const state = key === "minus" && value > 0 ? "glapp" : !month.final ? "apent" : reached ? "klart" : "glapp";
  return { key, value, target, played, rounds: month.gws.length, state };
}

/* ---------- Merker ---------- */

export type Earned = { key: BadgeKey; when: string; count: number };

/** Merkene rommet har fått, med når det skjedde sist og hvor mange ganger. */
export function earnedBadges(facts: Facts): Earned[] {
  const { roomId, entryIds, scores, rounds, months, awards, cups, matches, finest } = facts;
  const found = new Map<BadgeKey, Earned>();
  const give = (key: BadgeKey, when: string) => {
    const before = found.get(key);
    found.set(key, { key, when, count: (before?.count ?? 0) + 1 });
  };
  const nameOf = (monthKey: string) => months.find((m) => m.monthKey === monthKey)?.monthName ?? monthKey;

  for (const a of [...awards].sort((x, y) => x.monthKey.localeCompare(y.monthKey))) {
    const key = (Object.keys(MONTH_BADGES) as Array<keyof typeof MONTH_BADGES>)
      .find((k) => MONTH_BADGES[k] === monthNumber(a.monthKey));
    if (a.place === 1 && key) give(key, a.monthName);
  }
  for (const c of cups) if (c.place === 1) give("cup", c.cupName);

  const places = roundPlaces(roomId, rounds);
  const streak = longestRun(places, (r) => r.place === 1);
  if (streak.length >= 3 && streak.endGw) give("rad", `Runde ${streak.endGw - streak.length + 1}–${streak.endGw}`);

  for (const { gw } of places) {
    const week = scores.filter((s) => s.gameweek === gw && entryIds.includes(s.entryId));
    // Kapteinspoeng mangler i runder som er hentet i etterkant; da teller ikke runden.
    if (week.length >= 2 && week.length === entryIds.length && week.every((s) => (s.captainPoints ?? 0) >= 10))
      give("kap", `Runde ${gw}`);
    if (sum(week.map((s) => s.benchPoints ?? 0)) > 40) give("benk", `Runde ${gw}`);
  }

  const done = months.filter((m) => m.final).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  let before: { place: number; size: number } | null = null;
  for (const month of done) {
    const rows = table(rounds, (gw) => month.gws.includes(gw));
    const mine = rows.find((r) => r.roomId === roomId);
    const own = scores.filter((s) => month.gws.includes(s.gameweek) && entryIds.includes(s.entryId));
    const complete = own.length > 0 && own.length === month.gws.length * entryIds.length;
    if (complete && own.every((s) => s.transfersCost === 0)) give("null", month.monthName);
    if (complete && missionFor(month, facts).state === "klart") give("oppdrag", month.monthName);
    if (mine && rows.length > 1) {
      if (before && before.place > before.size / 2 && mine.place <= 3 && mine.place <= rows.length / 2) give("come", month.monthName);
      if (rows.every((r) => r.roomId === roomId || r.total > mine.total)) give("lykt", month.monthName);
    }
    before = mine ? { place: mine.place, size: rows.length } : null;
  }

  for (const m of matches) {
    if (m.status !== "completed" || m.isBye || m.winnerRoomId !== roomId) continue;
    if (m.room1Score === undefined || m.room2Score === undefined) continue;
    if (Math.abs(m.room1Score - m.room2Score) < 1) give("foto", "Cupen");
  }
  for (const monthKey of finest) give("fin", nameOf(monthKey));
  return [...found.values()];
}

/* ---------- Rival og hvem som bærer rommet ---------- */

/** En runde er jevn når det skiller høyst så mange poeng. */
export const CLOSE = 3;

/** Rommet som oftest har ligget tett på, og hvem som leder de innbyrdes oppgjørene. */
export function rivalOf(roomId: string, rounds: RoomRound[]) {
  const mine = new Map(rounds.filter((r) => r.roomId === roomId).map((r) => [r.gameweek, r.averageTop2]));
  const others = new Map<string, { close: number; wins: number; losses: number; draws: number; gap: number; met: number }>();
  for (const r of rounds) {
    const own = mine.get(r.gameweek);
    if (r.roomId === roomId || own === undefined) continue;
    const o = others.get(r.roomId) ?? { close: 0, wins: 0, losses: 0, draws: 0, gap: 0, met: 0 };
    const diff = own - r.averageTop2;
    o.met++;
    o.gap += Math.abs(diff);
    if (Math.abs(diff) <= CLOSE) o.close++;
    if (diff > 0) o.wins++;
    else if (diff < 0) o.losses++;
    else o.draws++;
    others.set(r.roomId, o);
  }
  const [best] = [...others].sort(([, a], [, b]) => b.close - a.close || a.gap / a.met - b.gap / b.met);
  if (!best || best[1].met < 3) return null;
  const { close, wins, losses, draws, met } = best[1];
  return { roomId: best[0], close, wins, losses, draws, met };
}

/** Hvor mange runder hvert medlem har vært blant de to som teller i romsnittet. */
export function carried(roomId: string, entryIds: number[], rounds: RoomRound[]): Map<number, number> {
  const own = rounds.filter((r) => r.roomId === roomId);
  return new Map(
    entryIds.map((id) => [id, own.filter((r) => r.top1EntryId === id || r.top2EntryId === id).length])
  );
}

/* ---------- Historien ---------- */

export type Story = { monthKey: string; order: number; kind: "pokal" | "merke" | "rekord" | "medlem"; text: string };

const PLACES = ["Vant", "Andreplass", "Tredjeplass"] as const;

export function storyOf(facts: Facts, members: Array<{ name: string; joinedAt: number }>): Story[] {
  const { roomId, rounds, months, awards, cups } = facts;
  const monthOfGw = (gw: number) => months.find((m) => m.gws.includes(gw))?.monthKey;
  const monthOfDate = (at: number) => new Date(at).toISOString().slice(0, 7);
  const list: Story[] = [];
  for (const a of awards) {
    const name = a.monthName.split(" ")[0].toLowerCase();
    list.push({
      monthKey: a.monthKey, order: 100, kind: "pokal",
      text: a.place === 1 ? `Vant ${name}` : `${PLACES[a.place - 1]} i ${name}`,
    });
  }
  for (const c of cups)
    list.push({
      monthKey: monthOfDate(c.date), order: 101, kind: "pokal",
      text: c.place === 1 ? `Vant ${c.cupName}` : `${PLACES[c.place - 1]} i ${c.cupName}`,
    });
  // Hver gang rommet slo sin egen rekord, unntatt den aller første runden.
  let record = -Infinity;
  for (const r of roundPlaces(roomId, rounds)) {
    const monthKey = monthOfGw(r.gw);
    if (r.score > record && record > -Infinity && monthKey)
      list.push({
        monthKey, order: r.gw, kind: "rekord",
        text: `Ny romrekord i runde ${r.gw}: ${r.score.toLocaleString("nb-NO")} poeng`,
      });
    record = Math.max(record, r.score);
  }
  const places = roundPlaces(roomId, rounds);
  const streak = longestRun(places, (r) => r.place === 1);
  const streakMonth = streak.endGw && monthOfGw(streak.endGw);
  if (streak.length >= 3 && streak.endGw && streakMonth)
    list.push({ monthKey: streakMonth, order: streak.endGw + 0.5, kind: "merke", text: `Best av alle rom ${streak.length} runder på rad` });
  for (const m of members)
    list.push({ monthKey: monthOfDate(m.joinedAt), order: 0, kind: "medlem", text: `${m.name} ble med i appen` });
  return list.sort((a, b) => b.monthKey.localeCompare(a.monthKey) || b.order - a.order);
}

/* ---------- Cupen ---------- */

type CupDoc = { winnerRoomId?: string; runnerUpRoomId?: string; thirdPlaceRoomId?: string };
type CupMatchDoc = { bracketType: string; roundTitle: string; status: string; winnerRoomId?: string; loserRoomId?: string };

/** Plassen til rommet i en cup. Eldre cuper mangler 2. og 3. plass og leses fra kampene. */
export function cupPlace(roomId: string, cup: CupDoc, matches: CupMatchDoc[]): 1 | 2 | 3 | null {
  if (cup.winnerRoomId === roomId) return 1;
  if (cup.runnerUpRoomId === roomId) return 2;
  if (cup.thirdPlaceRoomId === roomId) return 3;
  if (!cup.winnerRoomId) return null;
  const lost = (m?: CupMatchDoc) => m?.status === "completed" && m.loserRoomId === roomId;
  if (!cup.runnerUpRoomId && lost(matches.find((m) => m.bracketType === "grand_final"))) return 2;
  if (!cup.thirdPlaceRoomId && lost(matches.find((m) => m.bracketType === "losers" && m.roundTitle.toLowerCase().includes("taperfinale")))) return 3;
  return null;
}

/* ---------- Dueller ---------- */

/**
 * Første runde man kan utfordre til: den som ikke har startet. `nextGw`/`nextDeadlineAt`
 * skrives av synken. Er fristen passert uten at synken har rukket å oppdatere, er det runden etter.
 */
export function openRound(
  s: { currentGameweek: number; nextGw?: number; nextDeadlineAt?: number },
  now?: number
): number {
  if (s.nextGw === undefined || s.nextGw <= s.currentGameweek) return s.currentGameweek + 1;
  return now !== undefined && s.nextDeadlineAt !== undefined && now >= s.nextDeadlineAt ? s.nextGw + 1 : s.nextGw;
}
