declare const process: { env: Record<string, string | undefined> };

/** Egne figurer, tegnet i avatarArt.ts og servert av http.ts. */
export const avatarUrl = (site: string, id: string) => `${site}/profilfigurer/${id}.svg`;

const DEFAULT_IDS = ["love", "geit", "ulv", "hai", "okse", "orn", "rev", "drage", "troll", "ugla"];

/** Maskot for brukere som ikke har valgt bilde selv. Samme navn gir alltid samme maskot. */
export function defaultAvatar(name: string, site: string = process.env.CONVEX_SITE_URL ?? ""): string {
  let hash = 0;
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return avatarUrl(site, DEFAULT_IDS[hash % DEFAULT_IDS.length]);
}
