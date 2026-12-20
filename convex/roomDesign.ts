/**
 * Alt et klubbrom kan innredes med. Delt av serveren (validering) og appen (valgene i
 * innredningen), så de to aldri kommer i utakt.
 */
import { v, type Infer, type Validator } from "convex/values";

export const COLORS = {
  bla: ["Blå", "#3f8fcf"],
  rod: ["Rød", "#cf5352"],
  gronn: ["Grønn", "#43a077"],
  lilla: ["Lilla", "#866acb"],
  gul: ["Gul", "#e0a234"],
  gra: ["Grå", "#788497"],
} as const;
export const WALLS = { malt: "Malt", stripe: "Striper", mur: "Murstein", panel: "Trepanel" } as const;
export const FLOORS = { parkett: "Parkett", gress: "Kunstgress", rute: "Ruter" } as const;
export const VIEWS = { stadion: "Stadion", fjord: "Fjord", nordlys: "Nordlys" } as const;
export const SHAPES = { skjold: "Skjold", rund: "Rund", vimpel: "Vimpel" } as const;
export const SYMBOLS = { ball: "Ball", lyn: "Lyn", rev: "Rev", anker: "Anker", krone: "Krone" } as const;
export const FURNITURE = { sofa: "Sofa", fotballspill: "Fotballspill", tavle: "Taktikktavle", arkade: "Spillemaskin" } as const;
export const PETS = { ingen: "Ingen", katt: "Katt", hund: "Hund", papegoye: "Papegøye" } as const;
export const EXTRAS = { ingen: "Ingen", vimpler: "Vimpelrekke", neon: "Neonlys", konfetti: "Gullregn" } as const;
export const STATS = {
  snitt: "Snitt per runde",
  topp: "Beste runde",
  seire: "Rundeseire",
  plass: "Plass i sesongen",
  rekke: "Flest runder på pallen på rad",
  kaptein: "Kapteinspoeng",
  minus: "Minuspoeng for bytter",
  benk: "Poeng glemt på benken",
} as const;

/** Månedsmerkene. Plassen i lista er måneden i sesongen, `month` er kalendermåneden. */
export const MONTH_BADGES = {
  aug: 8, sep: 9, okt: 10, nov: 11, des: 12, jan: 1, feb: 2, mar: 3, apr: 4, mai: 5,
} as const;
export const ACHIEVEMENTS = ["cup", "rad", "null", "kap", "come", "foto", "fin", "oppdrag", "benk", "lykt"] as const;
export type BadgeKey = keyof typeof MONTH_BADGES | (typeof ACHIEVEMENTS)[number];
export const BADGE_KEYS = [...Object.keys(MONTH_BADGES), ...ACHIEVEMENTS] as BadgeKey[];

/** Ting som må vinnes: valget -> merket som låser det opp. */
export const LOCKS: Record<string, { badge: BadgeKey; how: string }> = {
  "view.nordlys": { badge: "jan", how: "Vinn januar" },
  "furniture.arkade": { badge: "rad", how: "Vinn tre runder på rad" },
  "pet.papegoye": { badge: "cup", how: "Vinn cupen" },
  "extra.neon": { badge: "okt", how: "Vinn oktober" },
  "extra.konfetti": { badge: "cup", how: "Vinn cupen" },
  "symbol.krone": { badge: "des", how: "Vinn desember" },
};

export const MOTTO_MAX = 34;
export const MAX_BADGES = 4;
export const MAX_STATS = 3;

const keyOf = <K extends string>(options: Readonly<Record<K, unknown>>) =>
  v.union(...Object.keys(options).map((k) => v.literal(k))) as unknown as Validator<K, "required", never>;
const badge = v.union(...BADGE_KEYS.map((k) => v.literal(k))) as unknown as Validator<BadgeKey, "required", never>;

export const designFields = {
  color: keyOf(COLORS),
  wall: keyOf(WALLS),
  floor: keyOf(FLOORS),
  view: keyOf(VIEWS),
  shape: keyOf(SHAPES),
  symbol: keyOf(SYMBOLS),
  furniture: keyOf(FURNITURE),
  pet: keyOf(PETS),
  extra: keyOf(EXTRAS),
  motto: v.string(),
  badges: v.array(badge), // høyst fire
  stats: v.array(keyOf(STATS)), // høyst tre
};
export const designValidator = v.object(designFields);
export type RoomDesign = Infer<typeof designValidator>;

/** Gjesteboka har bare ferdige hilsener, så ingen trenger å passe på hva som skrives. */
export const GREETINGS = {
  respekt: "Respekt.",
  flaks: "Flaks.",
  cupen: "Vi sees i cupen.",
  fint: "Fint har dere det.",
  naboer: "Hilsen naboen.",
} as const;
export type Greeting = keyof typeof GREETINGS;
export const greetingValidator = keyOf(GREETINGS);

/** Rommet slik det ser ut før noen har innredet det. Fargen følger romnummeret. */
export function defaultDesign(roomNumber: number): RoomDesign {
  const pick = <K extends string>(options: Readonly<Record<K, unknown>>, n: number) => {
    const keys = Object.keys(options) as K[];
    return keys[Math.abs(n) % keys.length];
  };
  return {
    color: pick(COLORS, roomNumber - 1),
    wall: pick(WALLS, roomNumber - 1),
    floor: pick(FLOORS, Math.floor((roomNumber - 1) / 2)),
    view: roomNumber % 2 ? "stadion" : "fjord",
    shape: pick(SHAPES, roomNumber - 1),
    symbol: (["ball", "lyn", "rev", "anker"] as const)[Math.abs(roomNumber - 1) % 4],
    furniture: (["sofa", "fotballspill", "tavle"] as const)[Math.abs(roomNumber - 1) % 3],
    pet: "ingen",
    extra: "ingen",
    motto: "",
    badges: [],
    stats: ["snitt", "plass", "topp"],
  };
}

const LOCKABLE = ["view", "furniture", "pet", "extra", "symbol"] as const;

/**
 * Hva som er galt med en innredning, eller null. Det som alt står i rommet får stå,
 * så et rom ikke låser seg når en ny sesong nullstiller merkene.
 */
export function designProblem(next: RoomDesign, saved: RoomDesign, earned: ReadonlySet<string>): string | null {
  if (next.motto.trim().length > MOTTO_MAX) return `Mottoet kan ha høyst ${MOTTO_MAX} tegn.`;
  if (next.badges.length > MAX_BADGES || new Set(next.badges).size !== next.badges.length)
    return `Det er plass til ${MAX_BADGES} ulike merker på veggen.`;
  if (next.stats.length > MAX_STATS || new Set(next.stats).size !== next.stats.length)
    return `Dere kan vise frem ${MAX_STATS} ulike tall.`;
  if (next.badges.some((b) => !earned.has(b))) return "Rommet har ikke fått det merket ennå.";
  for (const field of LOCKABLE) {
    const lock = LOCKS[`${field}.${next[field]}`];
    if (lock && next[field] !== saved[field] && !earned.has(lock.badge)) return `Dette må vinnes: ${lock.how.toLowerCase()}.`;
  }
  return null;
}
