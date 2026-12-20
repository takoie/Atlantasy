export type Period = "live" | "month" | "season";

export function formWindow(period: Period, gw: number, month: number[], season: number[], offset: number) {
  if (period === "live") return [gw];
  if (period === "month") return [...new Set(month)].sort((a, b) => a - b);
  const end = Math.max(6, season.length - offset);
  return season.slice(end - 6, end);
}

export function formScores(
  rounds: number[],
  points: {gw: number; cumNet: number}[],
  weeklyScore?: number,
  breakdown?: {gw: number; average: number}[],
) {
  // Calculate differences before slicing. The first visible round can have a predecessor.
  const scores = new Map(points.map((p, i) => [
    p.gw, Math.round((p.cumNet - (points[i-1]?.cumNet ?? 0)) * 10) / 10
  ]));
  for (const row of breakdown ?? []) scores.set(row.gw, row.average);
  const form = rounds.map(gw => weeklyScore ?? scores.get(gw));
  const values = form.filter((v): v is number => v != null);
  const avg = values.length ? values.reduce((a,b) => a+b,0) / values.length : null;
  return {form, avg};
}
