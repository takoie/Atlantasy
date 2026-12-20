export type NoteLine = { kind: "heading" | "item" | "text"; text: string };

const plain = (s: string) => s
  .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
  .replace(/(\*\*|__|`)/g, "")
  .trim();

/** Gjør endringsloggen fra GitHub (enkel markdown) om til linjer vi kan vise uten HTML. */
export function parseReleaseNotes(body?: string | null): NoteLine[] {
  return (body ?? "").split(/\r?\n/).map(l => l.trim())
    // Signaturlinjer, skillelinjer og standardteksten fra byggeskriptet sier ingenting om endringene.
    .filter(l => l && !/^(co-authored-by:|-{3,}$|atlantasy desktop v?[\d.]+$)/i.test(l))
    .map((l): NoteLine => {
      const heading = l.match(/^#{1,6}\s+(.*)/);
      if (heading) return { kind: "heading", text: plain(heading[1]) };
      const item = l.match(/^[-*•]\s+(.*)/);
      return item ? { kind: "item", text: plain(item[1]) } : { kind: "text", text: plain(l) };
    })
    .filter(l => l.text);
}

/** Er `candidate` en nyere versjon enn `current`? Tåler «v» foran. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const parts = (v: string) => v.trim().replace(/^v/i, "").split(/[.+-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
  const a = parts(candidate), b = parts(current);
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}
