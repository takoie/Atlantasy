import { avatarUrl } from "../../convex/avatars";
import { AVATARS, type AvatarGroup } from "../../convex/avatarArt";
import { CONVEX_SITE_URL } from "./siteUrl";

type Preset = { name: string; url: string; preview?: string };
export type PresetGroup = { name: string; items: Preset[] };

// Merkene ligger under klubbens faste kode, så et valgt merke virker også etter opp- og nedrykk.
const badge = (name: string, code: number): Preset => ({
  name,
  url: `https://resources.premierleague.com/premierleague/badges/70/t${code}.png`,
});
// Klubber som mangler hos Premier League, fordi de aldri har spilt der.
const crest = (name: string, id: number): Preset => ({
  name,
  url: `https://crests.football-data.org/${id}.png`,
});

/** Sesongen 2026/2027. Flytt klubbene mellom listene ved opp- og nedrykk. */
export const CLUB_GROUPS: PresetGroup[] = [
  {
    name: "Premier League",
    items: [
      badge("Arsenal", 3), badge("Aston Villa", 7), badge("Bournemouth", 91), badge("Brentford", 94),
      badge("Brighton & Hove Albion", 36), badge("Chelsea", 8), badge("Coventry City", 9),
      badge("Crystal Palace", 31), badge("Everton", 11), badge("Fulham", 54), badge("Hull City", 88),
      badge("Ipswich Town", 40), badge("Leeds United", 2), badge("Liverpool", 14),
      badge("Manchester City", 43), badge("Manchester United", 1), badge("Newcastle United", 4),
      badge("Nottingham Forest", 17), badge("Sunderland", 56), badge("Tottenham Hotspur", 6),
    ],
  },
  {
    name: "Championship",
    items: [
      badge("Birmingham City", 41), badge("Blackburn Rovers", 5), badge("Bolton Wanderers", 30),
      badge("Bristol City", 113), badge("Burnley", 90), badge("Cardiff City", 97),
      badge("Charlton Athletic", 33), badge("Derby County", 24), crest("Lincoln City", 1126),
      badge("Middlesbrough", 25), crest("Millwall", 384), badge("Norwich City", 45),
      badge("Portsmouth", 47), crest("Preston North End", 1081), badge("Queens Park Rangers", 52),
      badge("Sheffield United", 49), badge("Southampton", 20), badge("Stoke City", 110),
      badge("Swansea City", 80), badge("Watford", 57), badge("West Bromwich Albion", 35),
      badge("West Ham United", 21), badge("Wolverhampton Wanderers", 39), badge("Wrexham", 109),
    ],
  },
];

const FIGURE_GROUPS: AvatarGroup[] = ["Fotball", "Skole", "Rivalisering", "Maskoter"];

/** Egne figurer. Velgeren tegner dem lokalt; adressen er det som lagres på brukeren. */
export const ICON_GROUPS: PresetGroup[] = FIGURE_GROUPS.map((name) => ({
  name,
  items: AVATARS.filter((a) => a.group === name).map((a) => ({
    name: a.name,
    url: avatarUrl(CONVEX_SITE_URL, a.id),
    preview: `data:image/svg+xml,${encodeURIComponent(a.svg)}`,
  })),
}));
